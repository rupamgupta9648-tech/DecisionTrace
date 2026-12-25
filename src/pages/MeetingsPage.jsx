import React, { useMemo, useState, useEffect, useRef } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import {
  Plus,
  Upload,
  FileText,
  Calendar,
  Users,
  ArrowLeft,
  Sparkles,
  AlertCircle,
  BookOpen,
  Quote,
  User,
  CheckSquare,
  GitBranch,
  RotateCcw,
} from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Button } from '../components/ui/Button';
import { SearchBar } from '../components/ui/SearchBar';
import { StatusBadge } from '../components/ui/StatusBadge';
import { EmptyState } from '../components/ui/EmptyState';
import { Skeleton } from '../components/ui/Skeleton';
import { formatDate } from '../utils/formatters';

const ANALYZE_ENDPOINT = `${(import.meta.env.VITE_API_URL || '').replace(/\/$/, '')}/api/analyze-meeting`;

function isValidDateInput(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

function AnalysisSteps({ current }) {
  const steps = ['Details', 'Transcript', 'Analyze', 'Review', 'Save'];

  return (
    <ol aria-label="Meeting analysis steps" className="flex flex-wrap gap-x-4 gap-y-2 border-y border-line py-3">
      {steps.map((step, index) => {
        const number = index + 1;
        const active = number === current;
        const complete = number < current;
        return (
          <li
            key={step}
            aria-current={active ? 'step' : undefined}
            className={`inline-flex items-center gap-1.5 text-xs ${
              active ? 'font-medium text-accent' : complete ? 'text-ink-secondary' : 'text-ink-muted'
            }`}
          >
            <span
              className={`flex h-5 w-5 items-center justify-center rounded-full border text-[10px] ${
                active
                  ? 'border-accent bg-accent text-accent-ink'
                  : complete
                  ? 'border-success bg-success-soft text-success'
                  : 'border-line text-ink-muted'
              }`}
            >
              {number}
            </span>
            {step}
          </li>
        );
      })}
    </ol>
  );
}

export function MeetingsPage() {
  const { meetings, decisions, addMeetingWithAnalysis } = useWorkspace();
  const { session, user } = useAuth();
  const { toast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const [query, setQuery] = useState('');
  const [dateFilter, setDateFilter] = useState('all');
  const [mode, setMode] = useState('list'); // list | new | analyzing | results | detail
  const [selectedMeetingId, setSelectedMeetingId] = useState(null);

  // New meeting form
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [transcript, setTranscript] = useState('');
  const [fileName, setFileName] = useState('');
  const [formError, setFormError] = useState('');
  const [errorKind, setErrorKind] = useState('validation'); // validation | api | gemini
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveKey, setSaveKey] = useState('');
  const fileInputRef = useRef(null);

  // Structured Gemini analysis response
  const [analysisResult, setAnalysisResult] = useState(null);

  useEffect(() => {
    if (searchParams.get('new') === '1') {
      setMode('new');
      setFormError('');
    } else if (searchParams.get('meeting')) {
      setSelectedMeetingId(searchParams.get('meeting'));
      setMode('detail');
    }
  }, [searchParams]);

  const clearParams = () => {
    const next = new URLSearchParams(searchParams);
    next.delete('new');
    next.delete('meeting');
    setSearchParams(next, { replace: true });
  };

  const filteredMeetings = useMemo(() => {
    const q = query.trim().toLowerCase();
    const now = new Date();

    return meetings.filter((m) => {
      const matchesQuery =
        !q ||
        m.title.toLowerCase().includes(q) ||
        m.summary.toLowerCase().includes(q) ||
        m.participants.some((p) => p.toLowerCase().includes(q));

      if (!matchesQuery) return false;
      if (dateFilter === 'all') return true;

      const d = new Date(`${m.date}T00:00:00`);
      const diffDays = (now - d) / (1000 * 60 * 60 * 24);
      if (dateFilter === '7d') return diffDays <= 7;
      if (dateFilter === '30d') return diffDays <= 30;
      return true;
    });
  }, [meetings, query, dateFilter]);

  const selectedMeeting = useMemo(
    () => meetings.find((m) => m.id === selectedMeetingId) || null,
    [meetings, selectedMeetingId]
  );

  const relatedDecisions = useMemo(
    () => (selectedMeeting ? decisions.filter((d) => d.meetingId === selectedMeeting.id) : []),
    [decisions, selectedMeeting]
  );

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.txt') && file.type !== 'text/plain') {
      setErrorKind('validation');
      setFormError('Please upload a plain-text (.txt) transcript file.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setTranscript(String(reader.result || ''));
      setFileName(file.name);
      setFormError('');
      toast({
        title: 'Transcript loaded',
        description: `Imported text from ${file.name}.`,
        variant: 'info',
      });
    };
    reader.readAsText(file);
  };

  const handleAnalyze = async (e) => {
    e.preventDefault();
    if (isAnalyzing) return; // Guard against duplicate submissions

    setFormError('');

    if (!title.trim()) {
      setErrorKind('validation');
      setFormError('Please enter a meeting title before analyzing.');
      return;
    }
    if (!isValidDateInput(date)) {
      setErrorKind('validation');
      setFormError('Please select a valid meeting date.');
      return;
    }
    if (!transcript.trim()) {
      setErrorKind('validation');
      setFormError('Please paste a meeting transcript (or upload a .txt file).');
      return;
    }
    if (!session?.access_token || user?.isDemo) {
      setErrorKind('api');
      setFormError('Sign in with a DecisionTrace account to analyze a meeting transcript.');
      return;
    }

    setIsAnalyzing(true);
    setMode('analyzing');

    try {
      const response = await fetch(ANALYZE_ENDPOINT, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          meeting_title: title.trim(),
          meeting_date: date,
          transcript,
        }),
      });

      const payload = await response.json().catch(() => null);

      if (!response.ok) {
        const isGeminiIssue = response.status === 502 || response.status === 503 || response.status === 429;
        setErrorKind(isGeminiIssue ? 'gemini' : 'api');
        throw new Error(
          payload?.error || `The server returned an unexpected error (HTTP ${response.status}).`
        );
      }

      if (!payload || typeof payload.meeting_summary !== 'string' || !Array.isArray(payload.decisions)) {
        setErrorKind('gemini');
        throw new Error('The AI response format was incomplete. Please try analyzing again.');
      }

      setAnalysisResult(payload);
      setSaveKey(crypto.randomUUID());
      setMode('results');

      toast({
        title: 'Analysis complete',
        description:
          payload.decisions.length > 0
            ? `Found ${payload.decisions.length} ${payload.decisions.length === 1 ? 'decision' : 'decisions'}.`
            : 'No finalized decisions were found in this transcript.',
      });
    } catch (err) {
      let message = err?.message || 'Unable to analyze meeting transcript.';
      if (err?.name === 'TypeError') {
        setErrorKind('api');
        message = 'Could not connect to the DecisionTrace API. Check the backend configuration and try again.';
      }
      setFormError(message);
      setMode('new');
      toast({
        title: 'Analysis failed',
        description: message,
        variant: 'error',
        duration: 5200,
      });
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleSaveToWorkspace = async () => {
    if (!analysisResult) return;

    const mappedDecisions = analysisResult.decisions.map((d) => ({
      title: d.title,
      summary: d.reasoning || d.title,
      reasoning: d.reasoning || '',
      alternatives: d.rejected_alternative ? [d.rejected_alternative] : [],
      source_quote: d.source_quote || null,
      source_speaker: null,
      source_timestamp: null,
      owner: d.owner || 'Unassigned',
      deadline: d.deadline || null,
      status: d.status === 'Active' ? 'Approved' : d.status === 'Superseded' ? 'Superseded' : 'Proposed',
      confidence: d.source_quote ? 'High' : 'Medium',
      source_type: d.source_quote ? 'explicit' : 'inferred',
      action_items: (d.action_items || []).map((item) => ({
        title: item.task,
        owner: item.owner || 'Unassigned',
        due_date: item.due_date || null,
        status:
          item.status === 'Completed'
            ? 'Completed'
            : item.status === 'In Progress'
            ? 'In progress'
            : 'To do',
      })),
    }));

    const participants = Array.from(
      new Set(
        analysisResult.decisions.flatMap((d) => [
          d.owner,
          ...(d.action_items || []).map((a) => a.owner),
        ])
      )
    ).filter(Boolean);

    setIsSaving(true);
    try {
      const saved = await addMeetingWithAnalysis({
        title,
        date,
        participants,
        transcript,
        summary: analysisResult.meeting_summary,
        decisions: mappedDecisions,
        idempotencyKey: saveKey || crypto.randomUUID(),
      });

      toast({
        title: 'Meeting saved',
        description: `Stored "${saved.meeting.title}" with ${mappedDecisions.length} decision(s).`,
      });

      setTitle('');
      setTranscript('');
      setFileName('');
      setAnalysisResult(null);
      setSaveKey('');
      setSelectedMeetingId(saved.meeting.id);
      setMode('detail');
      clearParams();
    } catch (error) {
      toast({ title: 'Meeting could not be saved', description: error.message, variant: 'error' });
    } finally {
      setIsSaving(false);
    }
  };

  // --- LOADING STATE ---
  if (mode === 'analyzing') {
    return (
      <div className="mx-auto max-w-3xl space-y-5 py-4" aria-live="polite" aria-busy="true">
        <div>
          <p className="text-xs font-medium text-accent">Analyzing with Gemini...</p>
          <h2 className="mt-1 text-xl font-semibold text-ink">Finding decisions and actions</h2>
        </div>
        <AnalysisSteps current={3} />
        <div className="space-y-4 border border-line bg-surface p-5">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-5/6" />
          <div className="border-t border-line pt-4">
            <Skeleton className="h-5 w-1/2" />
            <Skeleton className="mt-3 h-16 w-full" />
            <Skeleton className="mt-3 h-10 w-2/3" />
          </div>
        </div>
      </div>
    );
  }

  // --- SUCCESSFUL ANALYSIS RESULTS STATE ---
  if (mode === 'results' && analysisResult) {
    const decisionList = analysisResult.decisions || [];

    return (
      <div className="mx-auto max-w-4xl space-y-5">
        <AnalysisSteps current={4} />
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <button
              type="button"
              onClick={() => setMode('new')}
              className="mb-2 inline-flex items-center gap-1.5 text-xs font-medium text-ink-secondary hover:text-ink"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to transcript
            </button>
            <h2 className="text-2xl font-semibold tracking-[-0.025em] text-ink">
              {title}
            </h2>
            <p className="mt-1 text-xs text-ink-muted">
              {formatDate(date)} · Gemini analysis
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button variant="secondary" size="sm" onClick={() => setMode('new')}>
              <RotateCcw className="h-3.5 w-3.5" />
              Edit & re-analyze
            </Button>
            <Button size="sm" onClick={handleSaveToWorkspace} loading={isSaving}>
              Save meeting
            </Button>
          </div>
        </div>

        {/* Meeting Summary */}
        <section className="border border-line bg-surface p-4 sm:p-5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-ink-muted">
            Meeting Summary
          </p>
          <p className="mt-2 text-[15px] leading-relaxed text-ink">
            {analysisResult.meeting_summary}
          </p>
        </section>

        {/* Extracted Decisions */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-ink">
              Extracted Decisions ({decisionList.length})
            </h3>
            <span className="text-xs text-ink-muted">Review before saving</span>
          </div>

          {decisionList.length === 0 ? (
            <EmptyState
              icon={BookOpen}
              title="No finalized decisions found"
              description="The transcript did not contain clear agreements or finalized decisions. Suggestions and open discussions are intentionally excluded."
              action={
                <Button variant="secondary" size="sm" onClick={() => setMode('new')}>
                  Try another transcript
                </Button>
              }
            />
          ) : (
            <div className="space-y-4">
              {decisionList.map((decision, index) => (
                <article
                  key={`${decision.title}-${index}`}
                  className="space-y-4 border border-line bg-surface p-4 sm:p-5"
                >
                  {/* Title & Status */}
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <h4 className="text-base font-semibold tracking-[-0.015em] text-ink">
                      {decision.title}
                    </h4>
                    <StatusBadge status={decision.status} />
                  </div>

                  {/* Reasoning */}
                  <div className="space-y-1">
                    <p className="text-xs font-medium text-ink-muted">Reasoning</p>
                    <p className="text-sm leading-relaxed text-ink-secondary">
                      {decision.reasoning || (
                        <span className="italic text-ink-muted">Not specified in transcript.</span>
                      )}
                    </p>
                  </div>

                  {/* Rejected alternative */}
                  {decision.rejected_alternative && (
                    <div className="space-y-1 rounded-lg border border-line bg-surface-subtle/50 px-3.5 py-2.5">
                      <p className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-secondary">
                        <GitBranch className="h-3.5 w-3.5 text-accent" />
                        Rejected alternative
                      </p>
                      <p className="text-sm text-ink">{decision.rejected_alternative}</p>
                    </div>
                  )}

                  {/* Exact Source Quotation */}
                  <div className="space-y-1.5">
                    <p className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted">
                      <Quote className="h-3.5 w-3.5 text-accent" />
                      Transcript quote
                    </p>
                    {decision.source_quote ? (
                      <blockquote className="border border-line border-l-2 border-l-accent bg-surface-subtle/60 px-3 py-2.5 text-sm leading-relaxed text-ink">
                        “{decision.source_quote}”
                      </blockquote>
                    ) : (
                      <p className="text-xs italic text-ink-muted">
                        No exact verbatim quote available.
                      </p>
                    )}
                  </div>

                  {/* Owner & Deadline metadata */}
                  <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-line pt-3.5 text-xs">
                    <span className="inline-flex items-center gap-1.5 text-ink-secondary">
                      <User className="h-3.5 w-3.5 text-ink-muted" />
                      <span className="text-ink-muted">Owner:</span>
                      <span className={decision.owner ? 'font-medium text-ink' : 'italic text-ink-muted'}>
                        {decision.owner || 'Not specified'}
                      </span>
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-ink-secondary">
                      <Calendar className="h-3.5 w-3.5 text-ink-muted" />
                      <span className="text-ink-muted">Deadline:</span>
                      <span
                        className={
                          decision.deadline
                            ? 'tabular-nums font-medium text-ink'
                            : 'italic text-ink-muted'
                        }
                      >
                        {decision.deadline ? formatDate(decision.deadline) : 'Not specified'}
                      </span>
                    </span>
                  </div>

                  {/* Action Items */}
                  <div className="border-t border-line pt-3.5">
                    <p className="mb-2 inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted">
                      <CheckSquare className="h-3.5 w-3.5 text-accent" />
                      Action items ({decision.action_items?.length || 0})
                    </p>
                    {!decision.action_items || decision.action_items.length === 0 ? (
                      <p className="text-xs italic text-ink-muted">
                        No action items recorded for this decision.
                      </p>
                    ) : (
                      <div className="divide-y divide-line overflow-hidden border border-line">
                        {decision.action_items.map((item, idx) => (
                          <div
                            key={`${item.task}-${idx}`}
                            className="flex flex-col gap-2 bg-canvas/40 px-3.5 py-2.5 sm:flex-row sm:items-center sm:justify-between"
                          >
                            <div className="min-w-0">
                              <p className="text-sm font-medium text-ink">{item.task}</p>
                              <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-ink-muted">
                                <span>Owner: {item.owner || 'Not specified'}</span>
                                <span>·</span>
                                <span className="tabular-nums">
                                  Due: {item.due_date ? formatDate(item.due_date) : 'Not specified'}
                                </span>
                              </div>
                            </div>
                            <StatusBadge status={item.status || 'Pending'} className="self-start sm:self-center" />
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    );
  }

  // --- NEW MEETING FORM (Empty / Validation / API / Gemini Error States) ---
  if (mode === 'new') {
    const errorLabel =
      errorKind === 'validation'
        ? 'Check your input'
        : errorKind === 'gemini'
        ? 'AI analysis unavailable'
        : 'Connection error';

    return (
      <div className="mx-auto max-w-3xl space-y-6">
        <div>
          <button
            type="button"
            onClick={() => {
              setMode('list');
              clearParams();
            }}
            className="mb-2 inline-flex items-center gap-1.5 text-xs font-medium text-ink-secondary hover:text-ink"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to meetings
          </button>
          <h2 className="text-2xl font-semibold tracking-[-0.035em] text-ink">
            New meeting
          </h2>
          <p className="mt-1 text-sm text-ink-secondary">Add meeting details and a transcript.</p>
        </div>

        <AnalysisSteps current={2} />
        <form
          onSubmit={handleAnalyze}
          noValidate
          className="space-y-5 border border-line bg-surface p-4 sm:p-6"
        >
          {formError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-lg border border-danger/25 bg-danger-soft px-3.5 py-3 text-xs leading-relaxed text-danger"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <div>
                <p className="font-semibold">{errorLabel}</p>
                <p className="mt-0.5">{formError}</p>
              </div>
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label htmlFor="mtg-title" className="mb-1.5 block text-xs font-medium text-ink">
                Meeting title
              </label>
              <input
                id="mtg-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                disabled={isAnalyzing}
                placeholder="e.g., Product Planning Meeting"
                className="h-10 w-full rounded-md border border-line bg-canvas/50 px-3 text-sm text-ink placeholder:text-ink-muted focus:border-accent focus:bg-surface focus:outline-none disabled:opacity-60"
              />
            </div>

            <div>
              <label htmlFor="mtg-date" className="mb-1.5 block text-xs font-medium text-ink">
                Meeting date
              </label>
              <input
                id="mtg-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                disabled={isAnalyzing}
                className="h-10 w-full rounded-md border border-line bg-canvas/50 px-3 text-sm text-ink focus:border-accent focus:bg-surface focus:outline-none disabled:opacity-60"
              />
            </div>
          </div>

          <div>
            <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
              <label htmlFor="mtg-transcript" className="text-xs font-medium text-ink">
                Transcript
              </label>
              <div className="flex items-center gap-2">
                {fileName && <span className="text-xs text-success">{fileName}</span>}
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".txt,text/plain"
                  onChange={handleFileUpload}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={isAnalyzing}
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-md border border-line bg-surface-subtle px-2.5 py-1 text-xs font-medium text-ink-secondary transition-colors hover:text-ink disabled:opacity-50"
                >
                  <Upload className="h-3.5 w-3.5" />
                  Upload TXT
                </button>
              </div>
            </div>
            <textarea
              id="mtg-transcript"
              rows={10}
              value={transcript}
              onChange={(e) => setTranscript(e.target.value)}
              disabled={isAnalyzing}
              placeholder={`Paste your meeting transcript here...\n\nExample:\nRitika: Let's prioritize the website redesign first because the current experience needs improvement.\nArjun: Agreed, I'll handle the analytics migration later.`}
              className="min-h-64 w-full resize-y rounded-md border border-line bg-canvas/50 p-3.5 font-mono text-sm leading-relaxed text-ink placeholder:text-ink-muted focus:border-accent focus:bg-surface focus:outline-none disabled:opacity-60"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <p className="text-xs text-ink-muted">Transcript sent to the configured backend for analysis.</p>
            <div className="flex items-center gap-2.5">
              <Button
                variant="secondary"
                disabled={isAnalyzing}
                onClick={() => {
                  setMode('list');
                  clearParams();
                }}
              >
                Cancel
              </Button>
              <Button type="submit" loading={isAnalyzing} disabled={isAnalyzing}>
                <Sparkles className="h-4 w-4" />
                {isAnalyzing ? 'Analyzing...' : 'Analyze transcript'}
              </Button>
            </div>
          </div>
        </form>
      </div>
    );
  }

  // --- MEETING DETAIL VIEW ---
  if (mode === 'detail' && selectedMeeting) {
    return (
      <div className="space-y-6">
        <div>
          <button
            type="button"
            onClick={() => {
              setMode('list');
              clearParams();
            }}
            className="mb-2 inline-flex items-center gap-1.5 text-xs font-medium text-ink-secondary hover:text-ink"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            All meetings
          </button>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-2xl font-semibold tracking-[-0.025em] text-ink">
                {selectedMeeting.title}
              </h2>
              <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-secondary">
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5 text-ink-muted" />
                  {formatDate(selectedMeeting.date)}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Users className="h-3.5 w-3.5 text-ink-muted" />
                  {selectedMeeting.participants.join(', ') || 'No participants listed'}
                </span>
              </div>
            </div>
            <StatusBadge status={selectedMeeting.status} />
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-7">
            <h3 className="text-sm font-semibold text-ink">Transcript</h3>
            <div className="border border-line bg-surface p-4 sm:p-5">
              <pre className="whitespace-pre-wrap break-words font-sans text-sm leading-relaxed text-ink-secondary">
                {selectedMeeting.transcript}
              </pre>
            </div>
          </div>

          <div className="space-y-4 lg:col-span-5">
            <h3 className="text-sm font-semibold text-ink">
              Linked decisions ({relatedDecisions.length})
            </h3>
            {relatedDecisions.length === 0 ? (
              <EmptyState
                icon={BookOpen}
                title="No decisions linked"
                description="No decisions from this meeting have been saved yet."
              />
            ) : (
              <div className="divide-y divide-line overflow-hidden border-y border-line bg-surface">
                {relatedDecisions.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => navigate(`/app/decisions/${d.id}`)}
                    className="block w-full p-4 text-left transition-colors hover:bg-surface-hover/70"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-medium text-ink">{d.title}</p>
                      <StatusBadge status={d.status} />
                    </div>
                    <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-ink-secondary">
                      {d.summary}
                    </p>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // --- DEFAULT MEETINGS LIST ---
  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-2xl font-semibold tracking-[-0.025em] text-ink">Meetings</h2>
          <p className="mt-1 text-sm text-ink-secondary">Search meeting notes and transcripts.</p>
        </div>
        <Button onClick={() => setMode('new')}>
          <Plus className="h-4 w-4" />
          Add meeting
        </Button>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <SearchBar
          value={query}
          onChange={setQuery}
          placeholder="Search meetings or people"
          className="flex-1"
        />
        <select
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value)}
          aria-label="Filter meetings by date"
          className="h-9 rounded-md border border-line bg-surface px-3 text-sm text-ink focus:border-accent focus:outline-none sm:w-44"
        >
          <option value="all">All dates</option>
          <option value="7d">Last 7 days</option>
          <option value="30d">Last 30 days</option>
        </select>
      </div>

      {/* List */}
      {filteredMeetings.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="No meetings match your filter"
          description="Try clearing your search or add a new meeting transcript."
          action={<Button onClick={() => setMode('new')}>Add Meeting</Button>}
        />
      ) : (
        <div className="divide-y divide-line overflow-hidden border-y border-line bg-surface">
          {filteredMeetings.map((m) => {
            const count = decisions.filter((d) => d.meetingId === m.id).length;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  setSelectedMeetingId(m.id);
                  setMode('detail');
                }}
                className="flex w-full flex-col gap-2 px-4 py-4 text-left transition-colors hover:bg-surface-hover/70 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:px-5"
              >
                <div className="min-w-0 space-y-1">
                  <p className="truncate text-sm font-medium text-ink">{m.title}</p>
                  <p className="line-clamp-1 text-xs text-ink-secondary">{m.summary}</p>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-muted">
                    <span>{formatDate(m.date)}</span>
                    <span>·</span>
                    <span>{m.participants.length} participants</span>
                    <span>·</span>
                    <span>
                      {count} {count === 1 ? 'decision' : 'decisions'}
                    </span>
                  </div>
                </div>
                <div className="shrink-0">
                  <StatusBadge status={m.status} />
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
