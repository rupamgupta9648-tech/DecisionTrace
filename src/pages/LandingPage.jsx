import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Mic, Sparkles, Search, X } from 'lucide-react';
import { Navbar } from '../components/layout/Navbar';
import { Button } from '../components/ui/Button';
import { Logo } from '../components/ui/Logo';
import { HeroProductPreview } from '../components/landing/HeroProductPreview';
import { FeatureShowcase } from '../components/landing/FeatureShowcase';

const workflowSteps = [
  {
    num: '01',
    icon: Mic,
    title: 'Capture',
    description: 'Add your meeting transcript or upload a TXT file.',
  },
  {
    num: '02',
    icon: Sparkles,
    title: 'Understand',
    description: 'Extract decisions, reasoning, and action items for your review.',
  },
  {
    num: '03',
    icon: Search,
    title: 'Retrieve',
    description: 'Find past decisions linked directly to their original evidence.',
  },
];

export function LandingPage() {
  const [infoModal, setInfoModal] = useState(null);
  const closeButtonRef = useRef(null);
  const modalTriggerRef = useRef(null);

  useEffect(() => {
    if (infoModal) closeButtonRef.current?.focus();
  }, [infoModal]);

  const openInfoModal = (event, type) => {
    modalTriggerRef.current = event.currentTarget;
    setInfoModal(type);
  };

  const closeInfoModal = () => {
    setInfoModal(null);
    modalTriggerRef.current?.focus();
  };

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <Navbar />

      <main>
        {/* Hero */}
        <section className="mx-auto max-w-6xl px-5 pb-16 pt-12 sm:px-8 sm:pb-20 sm:pt-16 lg:pb-24 lg:pt-20">
          <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-14">
            <div className="lg:col-span-6">
              <motion.p
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
                className="text-[11px] font-semibold uppercase tracking-[0.12em] text-accent"
              >
                Meeting intelligence, made traceable
              </motion.p>

              <motion.h1
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.48, delay: 0.06, ease: [0.22, 1, 0.36, 1] }}
                className="mt-4 max-w-xl text-[36px] font-semibold leading-[1.08] tracking-[-0.04em] text-ink sm:text-[44px] lg:text-[50px]"
              >
                Every decision has a story.
                <br />
                Never lose it.
              </motion.h1>

              <motion.p
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, delay: 0.14, ease: [0.22, 1, 0.36, 1] }}
                className="mt-4 max-w-md text-[15px] leading-7 text-ink-secondary"
              >
                Turn conversations into clear decisions, owners, and source evidence.
              </motion.p>

              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.42, delay: 0.22, ease: [0.22, 1, 0.36, 1] }}
                className="mt-8 flex flex-wrap items-center gap-3"
              >
                <Link
                  to="/signup"
                  className="inline-flex h-10 items-center gap-2 rounded-md bg-accent px-4 text-sm font-medium text-accent-ink transition-colors hover:bg-accent-hover"
                >
                  Get started
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <a
                  href="#how-it-works"
                  className="inline-flex h-10 items-center rounded-md border border-line bg-surface px-4 text-sm font-medium text-ink transition-colors hover:bg-surface-hover"
                >
                  See how it works
                </a>
              </motion.div>

              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.45, delay: 0.32 }}
                className="mt-5 inline-flex items-center gap-2 text-xs text-ink-muted"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-success" aria-hidden="true" />
                Built around original meeting evidence
              </motion.p>
            </div>

            <div className="lg:col-span-6">
              <HeroProductPreview />
            </div>
          </div>
        </section>

        {/* Workflow */}
        <section id="how-it-works" className="scroll-mt-20 border-y border-line bg-surface/60">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8 sm:py-20">
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.4 }}
              className="max-w-lg"
            >
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-accent">
                The workflow
              </p>
              <h2 className="mt-2 text-2xl font-semibold tracking-[-0.035em] text-ink sm:text-[30px]">
                A decision, with its story.
              </h2>
            </motion.div>

            <div className="mt-9 grid gap-8 border-t border-line pt-8 md:grid-cols-3 md:gap-10">
              {workflowSteps.map((step, idx) => {
                const Icon = step.icon;
                return (
                  <motion.div
                    key={step.num}
                    initial={{ opacity: 0, y: 16 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.3 }}
                    transition={{ duration: 0.4, delay: idx * 0.08 }}
                    className="relative"
                  >
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-xs font-medium text-accent">{step.num}</span>
                      <span className="h-px w-6 bg-line-strong" aria-hidden="true" />
                      <Icon className="h-4 w-4 text-ink-secondary" strokeWidth={1.75} />
                    </div>
                    <h3 className="mt-3 text-base font-semibold tracking-[-0.015em] text-ink">
                      {step.title}
                    </h3>
                    <p className="mt-1 text-sm leading-relaxed text-ink-secondary">
                      {step.description}
                    </p>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Features */}
        <section id="features" className="scroll-mt-20 border-t border-line">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8 sm:py-20">
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.4 }}
              className="mb-12 max-w-xl sm:mb-14"
            >
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-accent">
                Built for teams
              </p>
              <h2 className="mt-2 text-2xl font-semibold tracking-[-0.035em] text-ink sm:text-[30px]">
                Keep every decision connected.
              </h2>
            </motion.div>

            <FeatureShowcase />
          </div>
        </section>

        {/* Final CTA */}
        <section className="border-t border-line bg-surface/60">
          <div className="mx-auto max-w-6xl px-5 py-16 text-center sm:px-8 sm:py-20">
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.42 }}
              className="mx-auto max-w-xl"
            >
              <h2 className="text-2xl font-semibold tracking-[-0.04em] text-ink sm:text-[32px]">
                Make the next decision with context.
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-ink-secondary">
                Decisions, evidence, and follow-through in one place.
              </p>
              <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
                <Link
                  to="/signup"
                  className="inline-flex h-10 items-center gap-2 rounded-md bg-accent px-4 text-sm font-medium text-accent-ink transition-colors hover:bg-accent-hover"
                >
                  Create your workspace
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </motion.div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-line bg-canvas">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-5 px-5 py-8 sm:flex-row sm:items-center sm:px-8">
          <Link to="/">
            <Logo />
          </Link>
          <div className="flex flex-wrap items-center gap-6 text-sm text-ink-secondary">
            <a href="#features" className="transition-colors hover:text-ink">
              Features
            </a>
            <a href="#how-it-works" className="transition-colors hover:text-ink">
              How it works
            </a>
            <button
              type="button"
              onClick={(event) => openInfoModal(event, 'privacy')}
              className="transition-colors hover:text-ink"
            >
              Privacy
            </button>
            <button
              type="button"
              onClick={(event) => openInfoModal(event, 'about')}
              className="transition-colors hover:text-ink"
            >
              About
            </button>
          </div>
          <p className="text-xs text-ink-muted">© 2026 DecisionTrace. All rights reserved.</p>
        </div>
      </footer>

      <AnimatePresence>
        {infoModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={closeInfoModal}
            className="fixed inset-0 z-50 flex items-center justify-center bg-overlay/55 p-4 backdrop-blur-[1px]"
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="info-modal-title"
              initial={{ opacity: 0, y: 10, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 6, scale: 0.98 }}
              transition={{ duration: 0.18 }}
              onClick={(e) => e.stopPropagation()}
              onKeyDown={(e) => {
                if (e.key === 'Escape') {
                  closeInfoModal();
                  return;
                }
                if (e.key !== 'Tab') return;
                const controls = e.currentTarget.querySelectorAll('button:not([disabled])');
                const first = controls[0];
                const last = controls[controls.length - 1];
                if (e.shiftKey && document.activeElement === first) {
                  e.preventDefault();
                  last?.focus();
                } else if (!e.shiftKey && document.activeElement === last) {
                  e.preventDefault();
                  first?.focus();
                }
              }}
              className="w-full max-w-md border border-line bg-surface p-6 shadow-popover"
            >
              <div className="flex items-start justify-between gap-4">
                <h3 id="info-modal-title" className="text-base font-semibold text-ink">
                  {infoModal === 'privacy' ? 'Privacy & data handling' : 'About DecisionTrace'}
                </h3>
                <button
                  ref={closeButtonRef}
                  type="button"
                  onClick={closeInfoModal}
                  aria-label="Close dialog"
                  className="rounded-lg p-1 text-ink-muted hover:bg-surface-hover hover:text-ink"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-ink-secondary">
                {infoModal === 'privacy'
                  ? 'Transcripts are sent to the configured backend and Gemini for analysis. Saved workspace records stay in this browser in the local preview.'
                  : 'DecisionTrace keeps decisions connected to their meeting evidence and follow-up.'}
              </p>
              <div className="mt-5 flex justify-end">
                <Button variant="secondary" size="sm" onClick={closeInfoModal}>
                  Close
                </Button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
