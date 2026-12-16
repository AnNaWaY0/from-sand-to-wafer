import { AnimatePresence, motion, useMotionValueEvent, useTransform, type MotionValue } from 'framer-motion';
import { useState } from 'react';
import { GHOSTS, LAYERS, XS } from './CrossSection';

/**
 * Around the cross-section, driven by the same `s` (0 → 3) as the drawing:
 * StatusLine (above it) says what is happening right now; ProcessStrip (below it) shows
 * where we are in the process and which colour is which material.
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

/** the current phase, the sentence for it and its colour */
function useProcess(s: MotionValue<number>) {
  const [phase, setPhase] = useState(-1);
  const [layer, setLayer] = useState(1);
  const [more, setMore] = useState(false);
  const [turning, setTurning] = useState(false);
  useMotionValueEvent(s, 'change', (v) => {
    let k = -1;
    PHASES.forEach((p, i) => v >= p.from && (k = i));
    setPhase((p) => (p === k ? p : k));
    let n = 1;
    for (const l of [...LAYERS, ...GHOSTS]) if (v >= l.start + 0.01) n = l.k;
    setLayer((p) => (p === n ? p : n));
    const m = v >= 2.96;
    setMore((p) => (p === m ? p : m));
    const t = v > 0.01;
    setTurning((p) => (p === t ? p : t));
  });
  const cur = PHASES[phase];
  const text = cur
    ? cur.name === 'Repeat'
      ? `Layer ${String(layer).padStart(2, '0')}: the same steps again, one level higher`
      : cur.text
    : turning
      ? 'The wafer turns on its side: a cut through one field'
      : '';
  return { phase, cur, text, layer, more, color: cur?.color ?? 'rgba(255,255,255,0.7)' };
}

/** above the drawing: step number and name, and one sentence on what is happening */
export function StatusLine({ s }: { s: MotionValue<number> }) {
  const { phase, cur, text, color } = useProcess(s);
  const opacity = useTransform(s, [0, 0.04, 2.76, 2.82], [0, 1, 1, 0]); // gone when the stack climbs past it
  return (
    <motion.div className="relative mx-auto h-[46px] w-full max-w-[640px] overflow-hidden text-center" style={{ opacity }} aria-live="polite">
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={text}
          className="absolute inset-x-0"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        >
          <p className="font-mono text-[10px] uppercase tracking-[0.3em]" style={{ color }}>
            {cur ? `${String(phase + 1).padStart(2, '0')} · ${cur.name}` : 'Cross-section'}
          </p>
          <p className="mt-1.5 text-[15px] leading-snug text-white/90">{text}</p>
        </motion.div>
      </AnimatePresence>
    </motion.div>
  );
}

/** below the drawing: the steps on a hairline, and the legend */
export default function ProcessStrip({ s }: { s: MotionValue<number> }) {
  const { phase, layer, more } = useProcess(s);
  const climbing = layer > 6;
  const opacity = useTransform(s, [0.18, 0.32], [0, 1]);

  return (
    <motion.div className="relative mx-auto w-full max-w-[640px] font-mono" style={{ opacity }}>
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
              <span className={`text-[9px] uppercase tracking-[0.22em] transition-colors max-sm:text-[7.5px] max-sm:tracking-[0.06em] duration-500 ${i === phase ? 'text-white' : i < phase ? 'text-white/45' : 'text-white/20'}`}>{p.name}</span>
            </li>
          ))}
        </ol>
      </div>

      {/* legend */}
      <ul className="mt-5 flex justify-center gap-6 text-[9px] uppercase tracking-[0.2em] text-white/40">
        {LEGEND.map(([name, color]) => (
          <li key={name} className="flex items-center gap-2">
            <span className="h-2 w-2" style={{ background: color }} />
            {name}
          </li>
        ))}
      </ul>

      {/* while the stack climbs out of the screen: the count, then how many there really are */}
      <div className={`absolute inset-x-0 top-full mt-5 h-[48px] overflow-hidden text-center transition-opacity duration-500 ${climbing ? 'opacity-100' : 'opacity-0'}`} aria-live="polite">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={more ? 'more' : 'count'}
            className="absolute inset-x-0"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          >
            {more ? (
              <>
                <p className="text-[10px] uppercase tracking-[0.3em] text-amber-400">A modern GPU</p>
                <p className="mt-1.5 font-sans text-[15px] text-white/90">usually has 15 to 20 layers of copper wiring</p>
              </>
            ) : (
              <>
                <p className="text-[10px] uppercase tracking-[0.3em] text-amber-400">and on, and on</p>
                <p className="mt-1 text-[20px] tracking-[0.12em] text-white" style={{ fontVariantNumeric: 'tabular-nums' }}>
                  LAYER {String(layer).padStart(2, '0')}
                </p>
              </>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

    </motion.div>
  );
}
