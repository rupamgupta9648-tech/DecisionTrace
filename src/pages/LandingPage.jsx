import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Mic, Sparkles, Search, ShieldCheck, X } from 'lucide-react';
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

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <Navbar />

      <main>
        {/* Hero */}
        <section className="mx-auto max-w-6xl px-5 pb-20 pt-14 sm:px-8 sm:pb-24 sm:pt-20 lg:pb-28 lg:pt-24">
          <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-14">
            <div className="lg:col-span-6">
              <motion.p
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
                className="text-[11.5px] font-medium uppercase tracking-[0.1em] text-accent"
              >
                Meeting intelligence, made traceable
              </motion.p>

              <motion.h1
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.48, delay: 0.06, ease: [0.22, 1, 0.36, 1] }}
                className="mt-4 text-[38px] font-semibold leading-[1.1] tracking-[-0.035em] text-ink sm:text-[48px] lg:text-[54px]"
              >
                Every decision has a story.
                <br />
                Never lose it.
              </motion.h1>

              <motion.p
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, delay: 0.14, ease: [0.22, 1, 0.36, 1] }}
                className="mt-5 max-w-[460px] text-[16px] leading-relaxed text-ink-secondary sm:text-[17px]"
              >
                Turn meeting conversations into searchable decisions, clear responsibilities and evidence you can trust.
              </motion.p>

              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.42, delay: 0.22, ease: [0.22, 1, 0.36, 1] }}
                className="mt-8 flex flex-wrap items-center gap-3"
              >
                <Link to="/signup">
                  <Button size="lg">
                    Get started
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
                <a href="#how-it-works">
                  <Button variant="secondary" size="lg">
                    Explore how it works
                  </Button>
                </a>
              </motion.div>

              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.45, delay: 0.32 }}
                className="mt-6 inline-flex items-center gap-2 text-xs text-ink-muted"
              >
                <ShieldCheck className="h-3.5 w-3.5 text-success" />
                Your team&apos;s decisions. Connected to their original evidence.
              </motion.p>
            </div>

            <div className="lg:col-span-6">
              <HeroProductPreview />
            </div>
          </div>
        </section>

        {/* Workflow */}
        <section id="how-it-works" className="scroll-mt-20 border-t border-line bg-surface/60">
          <div className="mx-auto max-w-6xl px-5 py-20 sm:px-8 sm:py-24">
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.4 }}
              className="max-w-lg"
            >
              <p className="text-[11.5px] font-medium uppercase tracking-[0.1em] text-accent">
                How it works
              </p>
              <h2 className="mt-2.5 text-2xl font-semibold tracking-[-0.025em] text-ink sm:text-[32px]">
                From conversations to clarity.
              </h2>
            </motion.div>

            <div className="mt-12 grid gap-10 border-t border-line pt-10 md:grid-cols-3 md:gap-12">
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
                    <h3 className="mt-4 text-lg font-semibold tracking-[-0.015em] text-ink">
                      {step.title}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-ink-secondary">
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
          <div className="mx-auto max-w-6xl px-5 py-20 sm:px-8 sm:py-28">
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.4 }}
              className="mb-16 max-w-xl sm:mb-20"
            >
              <p className="text-[11.5px] font-medium uppercase tracking-[0.1em] text-accent">
                Capabilities
              </p>
              <h2 className="mt-2.5 text-2xl font-semibold tracking-[-0.025em] text-ink sm:text-[34px]">
                Built for calm, evidence-backed decisions.
              </h2>
            </motion.div>

            <FeatureShowcase />
          </div>
        </section>

        {/* Final CTA */}
        <section className="border-t border-line bg-surface/60">
          <div className="mx-auto max-w-6xl px-5 py-20 text-center sm:px-8 sm:py-24">
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.42 }}
              className="mx-auto max-w-xl"
            >
              <h2 className="text-3xl font-semibold tracking-[-0.03em] text-ink sm:text-[38px]">
                Keep the reasoning behind every decision.
              </h2>
              <p className="mt-4 text-[15px] leading-relaxed text-ink-secondary">
                Remember what your team decided, understand why it was made, and keep follow-ups clearly owned.
              </p>
              <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
                <Link to="/signup">
                  <Button size="lg">
                    Start using DecisionTrace
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
              </div>
            </motion.div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-line bg-canvas">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 px-5 py-10 sm:flex-row sm:items-center sm:px-8">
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
              onClick={() => setInfoModal('privacy')}
              className="transition-colors hover:text-ink"
            >
              Privacy
            </button>
            <button
              type="button"
              onClick={() => setInfoModal('about')}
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
            onClick={() => setInfoModal(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-[1px]"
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
              className="w-full max-w-md rounded-xl border border-line bg-surface p-6 shadow-popover"
            >
              <div className="flex items-start justify-between gap-4">
                <h3 id="info-modal-title" className="text-base font-semibold text-ink">
                  {infoModal === 'privacy' ? 'Privacy & data handling' : 'About DecisionTrace'}
                </h3>
                <button
                  type="button"
                  onClick={() => setInfoModal(null)}
                  aria-label="Close dialog"
                  className="rounded-lg p-1 text-ink-muted hover:bg-surface-hover hover:text-ink"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-ink-secondary">
                {infoModal === 'privacy'
                  ? 'In this local preview, transcripts, decisions, theme preferences, and accounts are stored solely inside your browser storage. Nothing is transmitted to an external server or third-party AI service.'
                  : 'DecisionTrace helps teams remember what they decided, understand why each decision was made, and keep follow-up responsibilities linked directly to original meeting evidence.'}
              </p>
              <div className="mt-5 flex justify-end">
                <Button variant="secondary" size="sm" onClick={() => setInfoModal(null)}>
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
