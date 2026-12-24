import React from 'react';
import { motion } from 'framer-motion';
import {
  FileText,
  Quote,
  CheckCircle2,
  Clock,
  GitCommitHorizontal,
  ArrowRight,
} from 'lucide-react';

/**
 * Animated miniature DecisionTrace interface for the landing page hero.
 * Shows a real sample meeting, extracted decision, verbatim quote, action item, and timeline indicator.
 */
export function HeroProductPreview() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.55, delay: 0.18, ease: [0.22, 1, 0.36, 1] }}
      className="relative"
    >
      <div className="overflow-hidden rounded-xl border border-line bg-surface shadow-card">
        {/* Miniature app chrome */}
        <div className="flex items-center justify-between border-b border-line bg-surface-subtle/60 px-4 py-2.5">
          <div className="flex items-center gap-2 text-xs text-ink-secondary">
            <FileText className="h-3.5 w-3.5 text-accent" />
            <span className="font-medium text-ink">Database Architecture Review</span>
          </div>
          <span className="rounded border border-line bg-surface px-2 py-0.5 text-[10.5px] font-medium text-ink-muted">
            Sample trace
          </span>
        </div>

        <div className="space-y-4 p-4 sm:p-5">
          {/* Extracted Decision */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.42, delay: 0.35, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-medium uppercase tracking-[0.06em] text-ink-muted">
                  Decision recorded
                </p>
                <h3 className="mt-1 text-[15px] font-semibold tracking-[-0.015em] text-ink">
                  Adopt PostgreSQL 16 as primary database
                </h3>
              </div>
              <span className="shrink-0 rounded-md border border-success/20 bg-success-soft px-2 py-0.5 text-[11px] font-medium text-success">
                Approved
              </span>
            </div>
            <p className="mt-1.5 text-[13px] leading-relaxed text-ink-secondary">
              Chosen for strongly consistent decision-to-evidence joins, JSONB draft storage, and lower cluster overhead.
            </p>
          </motion.div>

          {/* Supporting Evidence Quote */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.52, ease: [0.22, 1, 0.36, 1] }}
            className="rounded-lg border border-line bg-surface-subtle/75 p-3.5"
          >
            <div className="flex items-center justify-between gap-2 text-[11px] text-ink-muted">
              <span className="inline-flex items-center gap-1.5 font-medium text-ink-secondary">
                <Quote className="h-3 w-3 text-accent" />
                Original evidence
              </span>
              <span className="inline-flex items-center gap-1 tabular-nums">
                <Clock className="h-3 w-3" />
                00:23:44
              </span>
            </div>
            <p className="mt-2 border-l-2 border-accent/60 pl-3 text-[13px] leading-relaxed text-ink">
              “Agreed — we are choosing PostgreSQL 16 with JSONB and pgvector. MongoDB and DynamoDB were ruled out for now.”
            </p>
            <p className="mt-2 text-[11.5px] font-medium text-ink-secondary">Ananya Rao · Head of Product</p>
          </motion.div>

          {/* Action Item */}
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.68, ease: [0.22, 1, 0.36, 1] }}
            className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-line px-3.5 py-2.5"
          >
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-success" />
              <span className="text-[13px] font-medium text-ink">
                Provision staging instance & backups
              </span>
            </div>
            <div className="flex items-center gap-2 text-xs text-ink-muted">
              <span>David Chen</span>
              <span>·</span>
              <span className="tabular-nums">Dec 14</span>
            </div>
          </motion.div>

          {/* Subtle timeline progression */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.45, delay: 0.85 }}
            className="border-t border-line pt-3.5"
          >
            <div className="flex items-center justify-between text-[11px] text-ink-muted">
              <span className="inline-flex items-center gap-1.5 font-medium text-ink-secondary">
                <GitCommitHorizontal className="h-3.5 w-3.5 text-accent" />
                Trace timeline
              </span>
              <span className="inline-flex items-center gap-1 text-accent">
                Verified link <ArrowRight className="h-3 w-3" />
              </span>
            </div>

            <div className="relative mt-3 flex items-center justify-between px-1">
              <div className="absolute left-3 right-3 top-1.5 h-px bg-line" />
              <motion.div
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ duration: 1.1, delay: 0.95, ease: [0.22, 1, 0.36, 1] }}
                style={{ transformOrigin: 'left' }}
                className="absolute left-3 right-3 top-1.5 h-px bg-accent"
              />
              {[
                { label: 'Captured', done: true },
                { label: 'Reviewed', done: true },
                { label: 'Approved', active: true },
              ].map((step) => (
                <div key={step.label} className="relative z-10 flex flex-col items-center gap-1.5">
                  <span
                    className={`h-3 w-3 rounded-full border-2 ${
                      step.active
                        ? 'border-accent bg-accent'
                        : 'border-accent bg-surface'
                    }`}
                  />
                  <span className="text-[11px] font-medium text-ink-secondary">{step.label}</span>
                </div>
              ))}
            </div>
          </motion.div>
        </div>
      </div>
    </motion.div>
  );
}
