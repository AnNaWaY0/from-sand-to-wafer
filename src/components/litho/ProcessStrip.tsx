import { AnimatePresence, motion, useMotionValueEvent, useTransform, type MotionValue } from 'framer-motion';
import { useState } from 'react';
import { LAYERS, XS } from './CrossSection';

/**
 * Below the cross-section: where we are in the process, what is happening right now,
 * and which colour is which material. Driven by the same `s` (0 → 3) as the drawing.
 */
const PHASES: { name: string; from: number; text: string; color: string }[] = [
  { name: 'Expose', from: 0.3, text: 'EUV light lands on the resist and changes it where it hits', color: XS.euvHi },
  { name: 'Develop', from: 0.6, text: 'The exposed resist washes away. A stencil of the circuit remains', color: XS.euvHi },
  { name: 'Etch', from: 1.06, text: 'Plasma cuts trenches through the openings in the stencil', color: '#F0ABFC' },
  { name: 'Strip', from: 1.32, text: 'The leftover resist is removed', color: 'rgba(255,255,255,0.85)' },
  { name: 'Fill', from: 1.44, text: 'Copper fills the trenches', color: XS.copper },
  { name: 'Polish', from: 1.72, text: 'The top is polished flat. Layer 01 is done', color: XS.copper },
  { name: 'Repeat', from: 2.06, text: '', color: XS.copper },
];

const LEGEND: [string, string][] = [
  ['Resist', XS.resist],
  ['Insulator', XS.diel],
  ['Copper', XS.copper],
  ['Transistor', XS.gate],
];

export default function ProcessStrip({ s }: { s: MotionValue<number> }) {
  const [phase, setPhase] = useState(-1);
  const [layer, setLayer] = useState(1);
  const [more, setMore] = useState(false);
  useMotionValueEvent(s, 'change', (v) => {
    let k = -1;
    PHASES.forEach((p, i) => v >= p.from && (k = i));
    setPhase((p) => (p === k ? p : k));
    let n = 1;
    for (const l of LAYERS) if (v >= l.start + 0.03) n = l.k;
    setLayer((p) => (p === n ? p : n));
    const m = v >= 2.82;
    setMore((p) => (p === m ? p : m));
  });
  const opacity = useTransform(s, [0.18, 0.32], [0, 1]);

  const cur = PHASES[phase];
  const text = !cur ? '' : cur.name === 'Repeat' ? `Layer ${String(layer).padStart(2, '0')} is built on top${more ? ', and dozens more after it' : ''}` : cur.text;

  return (
    <motion.div className="mx-auto w-full max-w-[640px] font-mono" style={{ opacity }}>
      {/* steps on a hairline */}
      <div className="relative">
        <div className="absolute left-[calc(100%/14)] right-[calc(100%/14)] top-[3px] h-px bg-white/10" />
        <div
          className="absolute left-[calc(100%/14)] top-[3px] h-px bg-gradient-to-r from-violet-400 via-fuchsia-300 to-amber-400 transition-[width] duration-700 ease-out"
          style={{ width: `${(Math.max(0, phase) / PHASES.length) * 100}%` }}
        />
        <ol className="relative grid grid-cols-7">
          {PHASES.map((p, i) => (
            <li key={p.name} className="flex flex-col items-center gap-2">
              <span
                className="h-[7px] w-[7px] rounded-full border transition-all duration-500"
                style={{
                  borderColor: i <= phase ? p.color : 'rgba(255,255,255,0.2)',
                  background: i === phase ? p.color : i < phase ? 'rgba(255,255,255,0.35)' : '#09090B',
                  boxShadow: i === phase ? `0 0 12px ${p.color}` : 'none',
                }}
              />
              <span className={`text-[9px] uppercase tracking-[0.22em] transition-colors duration-500 ${i === phase ? 'text-white' : i < phase ? 'text-white/45' : 'text-white/20'}`}>{p.name}</span>
            </li>
          ))}
        </ol>
      </div>

      {/* what is happening right now */}
      <div className="relative mt-5 h-5 overflow-hidden">
        <AnimatePresence mode="wait" initial={false}>
          <motion.p
            key={text}
            className="absolute inset-x-0 text-center text-[12px] tracking-[0.04em]"
            style={{ color: cur?.color ?? 'transparent' }}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
          >
            {text}
          </motion.p>
        </AnimatePresence>
      </div>

      {/* legend */}
      <ul className="mt-4 flex justify-center gap-6 text-[9px] uppercase tracking-[0.2em] text-white/40">
        {LEGEND.map(([name, color]) => (
          <li key={name} className="flex items-center gap-2">
            <span className="h-2 w-2" style={{ background: color }} />
            {name}
          </li>
        ))}
      </ul>
    </motion.div>
  );
}
