import React from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft,
  User,
  CheckSquare,
  ShieldCheck,
  History,
  FileText,
} from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { EvidenceViewer } from '../components/ui/EvidenceViewer';
import { StatusBadge, SourceBadge } from '../components/ui/StatusBadge';
import { EmptyState } from '../components/ui/EmptyState';
import { Button } from '../components/ui/Button';
import { formatDate } from '../utils/formatters';

export function DecisionDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { decisions, actions, preferences, updateDecisionStatus } = useWorkspace();
  const { user } = useAuth();
  const { toast } = useToast();

  const decision = decisions.find((d) => d.id === id);

  if (!decision) {
    return (
      <EmptyState
        icon={FileText}
        title="Decision not found"
        description="This decision may have been removed or sample data was cleared."
        action={
          <Button variant="secondary" onClick={() => navigate('/app/decisions')}>
            Back to Decision Library
          </Button>
        }
      />
    );
  }

  const relatedTask =
    actions.find((a) => a.id === decision.relatedTaskId) ||
    actions.find((a) => a.decisionId === decision.id) ||
    null;

  const handleStatusChange = async (nextStatus) => {
    try {
      await updateDecisionStatus(decision.id, nextStatus, user?.name || 'Workspace member');
      toast({
        title: 'Decision status updated',
        description: `Marked "${decision.title}" as ${nextStatus}.`,
      });
    } catch (error) {
      toast({ title: 'Decision update failed', description: error.message, variant: 'error' });
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <button
          type="button"
          onClick={() => navigate('/app/decisions')}
          className="mb-3 inline-flex items-center gap-1.5 text-xs font-medium text-ink-secondary hover:text-ink"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Decision Library
        </button>

        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl">
            <h2             className="text-2xl font-semibold tracking-[-0.035em] text-ink sm:text-[26px]">
              {decision.title}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-ink-secondary">{decision.summary}</p>
          </div>
          <div className="flex items-center gap-2">
            {preferences?.showConfidenceLabels !== false && (
              <SourceBadge type={decision.sourceType || 'explicit'} />
            )}
            <StatusBadge status={decision.status} />
          </div>
        </div>
      </div>

      {/* Two-column desktop layout, single-column mobile */}
      <div className="grid gap-7 lg:grid-cols-12">
        {/* Main Column */}
        <div className="space-y-7 lg:col-span-8">
          <section className="space-y-2">
            <h3 className="text-xs font-semibold uppercase tracking-[0.06em] text-ink-muted">
              Reasoning
            </h3>
            <p className="text-[15px] leading-relaxed text-ink">{decision.reasoning}</p>
          </section>

          <section className="space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-[0.06em] text-ink-muted">
              Transcript evidence
            </h3>
            <EvidenceViewer
              quote={decision.evidenceQuote}
              speaker={decision.evidenceSpeaker}
              timestamp={decision.evidenceTimestamp}
              meetingTitle={decision.meetingTitle}
              date={decision.date}
              sourceType={decision.sourceType || 'explicit'}
              onMeetingClick={
                decision.meetingId
                  ? () => navigate(`/app/meetings?meeting=${encodeURIComponent(decision.meetingId)}`)
                  : undefined
              }
            />
            {decision.supportingQuotes?.length > 0 && (
              <div className="space-y-2.5 pt-1">
                {decision.supportingQuotes.map((sq, idx) => (
                  <EvidenceViewer
                    key={idx}
                    compact
                    quote={sq.text}
                    speaker={sq.speaker}
                    timestamp={sq.timestamp}
                    sourceType="explicit"
                  />
                ))}
              </div>
            )}
          </section>

          <section className="space-y-2.5">
            <h3 className="text-xs font-semibold uppercase tracking-[0.06em] text-ink-muted">
              Alternatives considered
            </h3>
            {decision.alternatives?.length > 0 ? (
              <ul className="space-y-2 border border-line bg-surface p-4 text-sm leading-relaxed text-ink-secondary">
                {decision.alternatives.map((alt, i) => (
                  <li key={i} className="flex gap-2.5">
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-accent/70" />
                    <span>{alt}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-ink-muted">No alternatives were recorded for this decision.</p>
            )}
          </section>
        </div>

        {/* Metadata Column */}
        <aside className="space-y-6 lg:col-span-4">
          <div className="space-y-4 border border-line bg-surface p-4">
            <div>
              <label
                htmlFor="decision-status-select"
                className="mb-1.5 block text-xs font-medium text-ink-muted"
              >
                Decision status
              </label>
              <select
                id="decision-status-select"
                value={decision.status}
                onChange={(e) => handleStatusChange(e.target.value)}
                className="h-9 w-full rounded-md border border-line bg-canvas/60 px-3 text-sm font-medium text-ink focus:border-accent focus:bg-surface focus:outline-none"
              >
                <option value="Proposed">Proposed</option>
                <option value="Approved">Approved</option>
                <option value="Revised">Revised</option>
                <option value="Superseded">Superseded</option>
              </select>
            </div>

            <div className="space-y-3 border-t border-line pt-4 text-sm">
              <div className="flex items-start justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs text-ink-muted">
                  <User className="h-3.5 w-3.5" />
                  Responsible
                </span>
                <span className="font-medium text-ink">{decision.owner}</span>
              </div>

              <div className="flex items-start justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs text-ink-muted">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Confidence
                </span>
                <span className="font-medium text-ink">{decision.confidence || 'Medium'}</span>
              </div>

              <div className="flex items-start justify-between gap-2">
                <span className="text-xs text-ink-muted">Approved by</span>
                <span className="text-right font-medium text-ink">
                  {decision.approvedBy || 'Not recorded'}
                </span>
              </div>

              <div className="flex items-start justify-between gap-2">
                <span className="text-xs text-ink-muted">Date</span>
                <span className="tabular-nums font-medium text-ink">
                  {formatDate(decision.date)}
                </span>
              </div>
            </div>

            {relatedTask && (
              <div className="border-t border-line pt-4">
                <p className="mb-2 inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted">
                  <CheckSquare className="h-3.5 w-3.5" />
                  Related task
                </p>
                <Link
                  to="/app/actions"
                  className="block border border-line bg-surface-subtle/60 p-3 transition-colors hover:border-accent/40"
                >
                  <p className="text-xs font-medium text-ink">{relatedTask.title}</p>
                  <div className="mt-2 flex items-center justify-between gap-2">
                    <span className="text-[11px] text-ink-muted">{relatedTask.owner}</span>
                    <StatusBadge status={relatedTask.status} />
                  </div>
                </Link>
              </div>
            )}
          </div>

          {/* Version history */}
          <div className="border border-line bg-surface p-4">
            <h3 className="mb-4 inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.06em] text-ink-muted">
              <History className="h-3.5 w-3.5" />
              Version history
            </h3>
            <div className="relative space-y-4 pl-5">
              <div className="absolute bottom-1 left-[5px] top-1 w-px bg-line" />
              {(decision.versions || []).map((v, i) => (
                <div key={`${v.version}-${i}`} className="relative">
                  <span className="absolute -left-5 top-1.5 h-2.5 w-2.5 rounded-full border-2 border-surface bg-accent" />
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-ink">{v.version}</span>
                    <span className="text-[11px] tabular-nums text-ink-muted">
                      {formatDate(v.date)}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs leading-relaxed text-ink-secondary">{v.note}</p>
                  <p className="mt-0.5 text-[11px] text-ink-muted">{v.author}</p>
                </div>
              ))}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
