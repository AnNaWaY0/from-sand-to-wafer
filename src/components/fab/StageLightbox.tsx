import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import type { FabStep } from '../../data/processSteps';
import { WorldMap } from './MiniWorldMap';

type Props = {
  steps: FabStep[];
  index: number | null;
  onClose: () => void;
  onNavigate: (index: number) => void;
};

/** Map view of one stage: a large world map with the production sites, prev/next. */
export default function StageLightbox({ steps, index, onClose, onNavigate }: Props) {
  const panelRef = useRef<HTMLDivElement>(null);
  const lastFocus = useRef<Element | null>(null);
  const open = index !== null;
  const step = open ? steps[index] : null;

  useEffect(() => {
    if (!open) return;
    lastFocus.current = document.activeElement;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    panelRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight' && index! < steps.length - 1) onNavigate(index! + 1);
      if (e.key === 'ArrowLeft' && index! > 0) onNavigate(index! - 1);
      if (e.key === 'Tab' && panelRef.current) {
        const f = panelRef.current.querySelectorAll<HTMLElement>('button:not([disabled]), a[href]');
        if (!f.length) return;
        const first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
      (lastFocus.current as HTMLElement | null)?.focus?.();
    };
  }, [open, index, steps.length, onClose, onNavigate]);

  // rendered into <body>, so it sits above everything (the chapter rail included)
  return createPortal(
    <AnimatePresence>
      {step && (
        <motion.div
          key="overlay"
          className="fixed inset-0 z-[100] grid place-items-center bg-black/70 p-4 backdrop-blur-sm md:p-8"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="stage-title"
            tabIndex={-1}
            onClick={(e) => e.stopPropagation()}
            initial={{ opacity: 0, y: 24, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.98 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="relative max-h-[94vh] w-full max-w-6xl overflow-auto rounded-2xl border border-[rgba(56,189,248,0.3)] bg-zinc-950/95 p-5 shadow-[0_40px_140px_-30px_rgba(56,189,248,0.4)] outline-none md:p-8"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-trace">
                  Stage {String(step.index).padStart(2, '0')} of {String(steps.length).padStart(2, '0')} · Where it happens
                </p>
                <h3 id="stage-title" className="mt-2 font-display text-3xl font-semibold text-white">
                  {step.title}
                </h3>
                <p className="mt-1 font-mono text-xs text-zinc-400">{step.location}</p>
              </div>
              <button
                onClick={onClose}
                aria-label="Close"
                className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-white/15 text-zinc-300 hover:border-trace/60 hover:text-trace focus-visible:border-trace focus-visible:outline-none"
              >
                <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden><path d="M2 2l8 8M10 2 2 10" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
              </button>
            </div>

            {/* the map is the whole view: countries glow, cities are pinned and named */}
            <div key={step.id} className="mt-5 rounded-xl border border-white/10 bg-ink/70 p-2 md:p-4">
              <WorldMap highlight={step.countries} sites={step.sites} />
            </div>

            <div className="mt-5 flex justify-between gap-3">
              <button
                disabled={step.index === 1}
                onClick={() => onNavigate(index! - 1)}
                className="rounded-full border border-white/15 px-4 py-2 font-mono text-xs text-zinc-300 transition enabled:hover:border-trace/60 enabled:hover:text-trace disabled:opacity-30 focus-visible:border-trace focus-visible:outline-none"
              >
                ← Previous stage
              </button>
              <button
                disabled={step.index === steps.length}
                onClick={() => onNavigate(index! + 1)}
                className="rounded-full border border-trace/50 bg-trace/10 px-4 py-2 font-mono text-xs text-trace transition enabled:hover:bg-trace/20 disabled:opacity-30 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-trace"
              >
                Next stage →
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
