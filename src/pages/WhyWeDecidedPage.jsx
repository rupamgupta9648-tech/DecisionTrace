import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  AlertCircle,
  BookOpen,
  Calendar,
  Clock,
  FileText,
  Sparkles,
} from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import { answerDecisionQuestion } from '../utils/evidenceQuery';
import { Button } from '../components/ui/Button';
import { SourceBadge, StatusBadge } from '../components/ui/StatusBadge';
import { EvidenceViewer } from '../components/ui/EvidenceViewer';
import { Skeleton } from '../components/ui/Skeleton';
import { formatDate } from '../utils/formatters';

const SUGGESTED_QUESTIONS = [
  'Why did we choose PostgreSQL?',
  'What alternatives did we consider?',
  'Who approved this decision?',
  'Has the pricing decision changed?',
];

export function WhyWeDecidedPage() {
  const { decisions, meetings } = useWorkspace();
  const navigate = useNavigate();

  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  const runQuery = (q) => {
    const trimmed = q.trim();
    if (!trimmed) return;
    setQuestion(trimmed);
    setLoading(true);
    setResult(null);

    setTimeout(() => {
      const answer = answerDecisionQuestion(trimmed, decisions, meetings);
      setResult(answer);
      setLoading(false);
    }, 320);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    runQuery(question);
  };

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-semibold tracking-[-0.025em] text-ink sm:text-[30px]">
          Why We Decided
        </h2>
        <p className="mt-1.5 text-sm text-ink-secondary sm:text-[15px]">
          Ask about a past decision. Get an answer backed by original meeting evidence.
        </p>
      </div>

      {/* Focused search box */}
      <div className="space-y-4">
        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="flex flex-col gap-2.5 sm:flex-row">
            <input
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Ask a question about your team's decisions..."
              aria-label="Ask a question about your team's decisions"
              className="h-11 flex-1 rounded-lg border border-line bg-surface px-4 text-sm text-ink placeholder:text-ink-muted transition-colors focus:border-accent focus:outline-none"
            />
            <Button type="submit" size="lg" loading={loading} className="shrink-0">
              Find answer
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </form>

        {/* Suggested prompts */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-1 text-xs text-ink-muted">Try:</span>
          {SUGGESTED_QUESTIONS.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => runQuery(q)}
              className="rounded-lg border border-line bg-surface px-3 py-1.5 text-xs font-medium text-ink-secondary transition-colors hover:border-accent/40 hover:bg-surface-hover hover:text-ink"
            >
              {q}
            </button>
          ))}
        </div>
      </div>

      {/* Legend distinguishing evidence types */}
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-y border-line py-3 text-xs text-ink-muted">
        <span className="inline-flex items-center gap-2">
          <SourceBadge type="explicit" />
          Direct from transcript
        </span>
        <span className="inline-flex items-center gap-2">
          <SourceBadge type="inferred" />
          Synthesized summary
        </span>
        <span className="inline-flex items-center gap-2">
          <SourceBadge type="unknown" />
          Unavailable / unrecorded
        </span>
      </div>

      {/* Loading skeleton */}
      {loading && (
        <div className="space-y-4 rounded-xl border border-line bg-surface p-6">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-4/5" />
          <Skeleton className="h-20 w-full" />
        </div>
      )}

      {/* Answer */}
      <AnimatePresence mode="wait">
        {!loading && result && (
          <motion.div
            key={result.question}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.22 }}
            className="space-y-5"
          >
            {!result.found ? (
              <div className="rounded-xl border border-warning/30 bg-warning-soft/50 p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 text-sm font-semibold text-ink">
                    <AlertCircle className="h-4 w-4 text-warning" />
                    No supporting evidence found
                  </span>
                  <SourceBadge type="unknown" />
                </div>
                <p className="mt-3 text-[15px] font-medium text-ink">
                  {result.explanation}
                </p>
                <p className="mt-1.5 text-sm leading-relaxed text-ink-secondary">
                  {result.unknownNote}
                </p>
              </div>
            ) : (
              <div className="space-y-5 rounded-xl border border-line bg-surface p-5 sm:p-6">
                {/* 1. Explanation */}
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted">
                      <Sparkles className="h-3.5 w-3.5 text-accent" />
                      Answer summary
                    </span>
                    <SourceBadge type={result.sourceType} />
                  </div>
                  <p className="text-[15px] leading-relaxed text-ink">{result.explanation}</p>
                  {result.unknownNote && (
                    <p className="text-xs text-warning">{result.unknownNote}</p>
                  )}
                </div>

                {/* 2. Relevant decision */}
                <div className="border-t border-line pt-4">
                  <p className="mb-2 text-xs font-medium text-ink-muted">Relevant decision</p>
                  <button
                    type="button"
                    onClick={() => navigate(`/app/decisions/${result.decision.id}`)}
                    className="group flex w-full flex-wrap items-center justify-between gap-3 rounded-lg border border-line bg-surface-subtle/50 px-4 py-3 text-left transition-colors hover:border-accent/40 hover:bg-surface-hover/70"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <BookOpen className="h-4 w-4 shrink-0 text-accent" />
                      <span className="truncate text-sm font-medium text-ink group-hover:text-accent">
                        {result.decision.title}
                      </span>
                    </div>
                    <StatusBadge status={result.decision.status} />
                  </button>
                </div>

                {/* 3. Supporting transcript quotation */}
                <div className="space-y-2 border-t border-line pt-4">
                  <p className="text-xs font-medium text-ink-muted">Supporting evidence</p>
                  <EvidenceViewer
                    quote={result.evidenceQuote}
                    speaker={result.evidenceSpeaker}
                    timestamp={result.evidenceTimestamp}
                    sourceType={result.evidenceQuote ? 'explicit' : 'unknown'}
                    compact
                  />
                </div>

                {/* 4 & 5. Source meeting & timestamp */}
                <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-line pt-4 text-xs text-ink-secondary">
                  <button
                    type="button"
                    onClick={() =>
                      result.meetingId
                        ? navigate(`/app/meetings?meeting=${encodeURIComponent(result.meetingId)}`)
                        : null
                    }
                    className="inline-flex items-center gap-1.5 font-medium text-ink hover:text-accent"
                  >
                    <FileText className="h-3.5 w-3.5 text-ink-muted" />
                    {result.meetingTitle}
                  </button>
                  {result.meetingDate && (
                    <span className="inline-flex items-center gap-1.5 text-ink-muted">
                      <Calendar className="h-3.5 w-3.5" />
                      {formatDate(result.meetingDate)}
                    </span>
                  )}
                  {result.evidenceTimestamp && (
                    <span className="inline-flex items-center gap-1.5 tabular-nums text-ink-muted">
                      <Clock className="h-3.5 w-3.5" />
                      Timestamp {result.evidenceTimestamp}
                    </span>
                  )}
                </div>

                {/* Related decisions */}
                {result.relatedDecisions?.length > 0 && (
                  <div className="border-t border-line pt-4">
                    <p className="mb-2 text-xs font-medium text-ink-muted">Related records</p>
                    <div className="flex flex-wrap gap-2">
                      {result.relatedDecisions.map((rel) => (
                        <button
                          key={rel.id}
                          type="button"
                          onClick={() => navigate(`/app/decisions/${rel.id}`)}
                          className="rounded-md border border-line px-2.5 py-1 text-xs text-ink-secondary transition-colors hover:border-accent/40 hover:text-ink"
                        >
                          {rel.title}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
