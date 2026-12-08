import { motion, useMotionValueEvent, useTransform, type MotionValue } from 'framer-motion';
import { useState } from 'react';
import { C } from './LithoVisuals';

/**
 * Chapter 04, second half: one continuous SVG cross-section of the chip.
 * `s` runs 0 → 3 across the three SVG stops:
 *   0 – 1  the exposed field (seen from above, as the 3D film ends) turns into a cross-section,
 *          the exposed resist lights up and washes away (develop)
 *   1 – 2  trenches are etched, resist stripped, copper fills them, the top is polished flat
 *   2 – 3  the next layers are built on top, one after another (repeat)
 * Nothing is swapped between stops: the same elements keep changing, so the steps flow.
 */

const MONO = 'JetBrains Mono, monospace';
const W = 600;
const H = 400;
const X0 = 60;
const X1 = 540;
const SI = 300; // top of the silicon
const D0 = 250; // top of the first dielectric layer (height 40)
const R0 = 228; // top of the resist (height 22)
const INK = '#09090B';
const DIEL = '#3f3f46';

// trenches of the first wiring layer: [x, width]
const TR: [number, number][] = [
  [82, 26],
  [150, 34],
  [222, 26],
  [290, 44],
  [372, 26],
  [440, 34],
  [500, 24],
];
const GATES = [95, 160, 235, 312, 385, 457, 512];

type S = { s: MotionValue<number> };

function Label({ x, y, s, show, children, anchor = 'start', fill = 'rgba(255,255,255,0.5)' }: { x: number; y: number; s: MotionValue<number>; show: [number, number, number, number]; children: React.ReactNode; anchor?: 'start' | 'end' | 'middle'; fill?: string }) {
  const opacity = useTransform(s, show, [0, 1, 1, 0]);
  return (
    <motion.text x={x} y={y} textAnchor={anchor} fontFamily={MONO} fontSize={10} letterSpacing="2.2" fill={fill} style={{ opacity }}>
      {children}
    </motion.text>
  );
}

/** the field seen from above, matching the last frame of the 3D film */
function TopView({ s }: S) {
  const opacity = useTransform(s, [0, 0.12, 0.32], [1, 1, 0]);
  const scale = useTransform(s, [0, 0.32], [1.15, 0.7]);
  const cells = [];
  for (let y = -10; y < H + 20; y += 74) for (let x = -20; x < W + 40; x += 92) cells.push([x, y]);
  return (
    <motion.g style={{ opacity, scale, transformOrigin: `${W / 2}px ${H / 2}px` }}>
      <rect x={-40} y={-40} width={W + 80} height={H + 80} fill="#1b1a24" />
      {cells.map(([x, y], i) => (
        <rect key={i} x={x} y={y} width={86} height={68} fill={i % 5 === 2 ? 'rgba(233,213,255,0.32)' : 'rgba(167,139,250,0.22)'} stroke="rgba(200,190,255,0.45)" strokeWidth={1.2} />
      ))}
    </motion.g>
  );
}

function Trench({ x, w, s }: { x: number; w: number; s: MotionValue<number> }) {
  // develop: resist above the trench lights up, then washes away
  const latent = useTransform(s, [0.3, 0.45, 0.6, 0.85], [0, 1, 1, 0]);
  const opened = useTransform(s, [0.55, 0.95], [0, 1]);
  // etch the dielectric
  const etch = useTransform(s, [1.0, 1.3], [0, 40]);
  // copper rises from the bottom, slightly above the surface, then is polished flat
  const cu = useTransform(s, [1.45, 1.75, 1.8, 2.0], [0, 46, 46, 40]);
  const cuY = useTransform(cu, (v) => D0 + 40 - v);
  return (
    <g>
      <motion.rect x={x} y={R0} width={w} height={22} fill={C.euvHi} style={{ opacity: latent }} />
      <motion.rect x={x} y={R0} width={w} height={22} fill={INK} style={{ opacity: opened }} />
      <motion.rect x={x} y={D0} width={w} height={etch} fill={INK} />
      <motion.rect x={x} width={w} y={cuY} height={cu} fill={C.copper} />
    </g>
  );
}

// layers built on top in the repeat stop
const LAYERS = [2, 3, 4, 5, 6].map((k, i) => {
  const h = 30 + i * 2;
  let top = D0;
  for (let j = 0; j <= i; j++) top -= 30 + j * 2 + 4;
  return { k, top, h, start: 2.05 + i * 0.17 };
});
function Layer({ k, top, h, start, s }: { k: number; top: number; h: number; start: number; s: MotionValue<number> }) {
  const opacity = useTransform(s, [start, start + 0.08], [0, 1]);
  const y = useTransform(s, [start, start + 0.12], [-40, 0]);
  const along = k % 2 === 0; // even layers run along the section, odd ones across it
  const pitch = 34 + k * 8;
  const wires: [number, number][] = [];
  if (along) {
    wires.push([X0 + 14, 190 + k * 6], [X0 + 230 + k * 8, X1 - X0 - 244 - k * 8]);
  } else {
    for (let x = X0 + 18; x < X1 - 20; x += pitch) wires.push([x, 14 + k * 2]);
  }
  const vias = [X0 + 40 + k * 9, X0 + 200 - k * 5, X0 + 330 + k * 4, X0 + 430 - k * 3];
  return (
    <motion.g style={{ opacity, y }}>
      {vias.map((vx, i) => (
        <rect key={`v${i}`} x={vx} y={top + h} width={6 + k} height={4} fill={C.copper} opacity={0.9} />
      ))}
      <rect x={X0} y={top} width={X1 - X0} height={h} fill={k % 2 ? DIEL : '#35353c'} />
      {wires.map(([x, w], i) => (
        <rect key={i} x={x} y={along ? top + h * 0.3 : top + 3} width={w} height={along ? h * 0.42 : h - 6} fill={C.copper} />
      ))}
    </motion.g>
  );
}

export default function CrossSection({ s }: S) {
  const section = useTransform(s, [0.1, 0.32], [0, 1]);
  const resist = useTransform(s, [1.3, 1.45], [1, 0]);
  const over = useTransform(s, [1.62, 1.75, 1.8, 1.95], [0, 1, 1, 0]);
  const pad = useTransform(s, [1.78, 2.0], [-260, W + 40]);
  const padO = useTransform(s, [1.76, 1.8, 1.97, 2.0], [0, 1, 1, 0]);
  const zoom = useTransform(s, [0.1, 2.15, 3], [1.2, 1.2, 0.9]);
  const lift = useTransform(s, [0.1, 2.15, 3], [-20, -20, 30]);
  const [layer, setLayer] = useState(1);
  useMotionValueEvent(s, 'change', (v) => {
    let n = 1;
    for (const l of LAYERS) if (v >= l.start + 0.04) n = l.k;
    setLayer((p) => (p === n ? p : n));
  });
  const counterO = useTransform(s, [1.9, 2.05], [0, 1]);
  const dozensO = useTransform(s, [2.9, 2.98], [0, 1]);

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-full w-full" role="img" aria-label="Cross-section of the chip: the exposed resist washes away, trenches are etched and filled with copper, and the next layers are built on top">
      <defs>
        <linearGradient id="xs-si" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2e2e35" />
          <stop offset="1" stopColor="#17171c" />
        </linearGradient>
      </defs>

      <motion.g style={{ opacity: section }}>
        <motion.g style={{ scale: zoom, y: lift, transformOrigin: `${W / 2}px ${SI}px` }}>
          {/* silicon with transistors */}
          <rect x={X0} y={SI} width={X1 - X0} height={50} fill="url(#xs-si)" />
          {GATES.map((g, i) => (
            <g key={i}>
              <rect x={g - 22} y={SI} width={12} height={4} fill={C.trace} opacity={0.55} />
              <rect x={g + 10} y={SI} width={12} height={4} fill={C.trace} opacity={0.55} />
              <rect x={g - 8} y={SI - 10} width={16} height={10} fill="#a1a1aa" />
            </g>
          ))}
          {/* first dielectric layer and resist */}
          <rect x={X0} y={D0} width={X1 - X0} height={40} fill={DIEL} />
          <motion.rect x={X0} y={R0} width={X1 - X0} height={22} fill={C.euv} opacity={0.85} style={{ opacity: resist }} />
          {TR.map(([x, w], i) => (
            <Trench key={i} x={x} w={w} s={s} />
          ))}
          {/* copper overburden and the polishing pad */}
          <motion.rect x={X0} y={D0 - 6} width={X1 - X0} height={6} fill={C.copper} style={{ opacity: over }} />
          <motion.rect x={0} y={D0 - 22} width={240} height={14} rx={7} fill="#52525b" style={{ x: pad, opacity: padO }} />
          {/* next layers */}
          {LAYERS.map((l) => (
            <Layer key={l.k} {...l} s={s} />
          ))}
          <Label x={X0} y={R0 - 14} s={s} show={[0.3, 0.45, 1.25, 1.4]} fill={C.euv}>RESIST</Label>
          <Label x={X1} y={R0 - 14} s={s} show={[0.3, 0.45, 1.25, 1.4]} anchor="end">LIGHT-EXPOSED · WASHES AWAY</Label>
          <Label x={X0} y={D0 - 14} s={s} show={[1.0, 1.1, 1.4, 1.5]}>ETCHED TRENCHES</Label>
          <Label x={X0} y={D0 - 28} s={s} show={[1.45, 1.55, 1.95, 2.05]} fill={C.copper}>COPPER</Label>
          <Label x={X0} y={SI + 70} s={s} show={[0.3, 0.45, 2.2, 2.4]}>SILICON · TRANSISTORS</Label>
        </motion.g>

        <motion.text x={X1} y={30} textAnchor="end" fontFamily={MONO} fontSize={10} letterSpacing="2.2" fill={C.copper} style={{ opacity: counterO }}>
          LAYER {String(layer).padStart(2, '0')}
        </motion.text>
        <motion.text x={X1} y={46} textAnchor="end" fontFamily={MONO} fontSize={10} letterSpacing="2.2" fill="rgba(255,255,255,0.55)" style={{ opacity: dozensO }}>
          … AND DOZENS MORE
        </motion.text>
      </motion.g>

      <TopView s={s} />
    </svg>
  );
}
