import { motion, useMotionValueEvent, useTransform, type MotionValue } from 'framer-motion';
import { useEffect, useRef } from 'react';
import { C } from './LithoVisuals';

/**
 * Chapter 04, second half: one continuous SVG cross-section of the chip.
 * `s` runs 0 → 3. Each step plays while the reader glides INTO its stop, so the stop
 * itself shows the finished result under its caption:
 *   0 – 1  the exposed field (seen from above, as the 3D film ends) turns into a cross-section;
 *          EUV light exposes the resist, the exposed parts wash away (develop)
 *   1 – 2  plasma etches trenches, the resist is stripped, copper fills them, polished flat
 *   2 – 3  the next layers are built on top, one after another (repeat)
 * The drawing carries no text: what is happening and the legend sit below it (ProcessStrip).
 * Style: minimal, hairline edges, light and copper glow softly; nothing leaves the frame.
 */

const W = 600;
const H = 400;
const X0 = 60;
const X1 = 540;
const SI = 300; // top of the silicon
const BASE = SI + 50; // bottom of the drawing (zoom origin)
const D0 = 250; // top of the first insulator layer (height 40)
const R0 = 228; // top of the resist (height 22)
const BEAM0 = 110; // where the exposure beams start
const INK = '#09090B';
export const XS = { resist: '#6d5bb5', diel: '#3f3f46', dielAlt: '#35353c', gate: '#a1a1aa', copper: C.copper, euv: C.euv, euvHi: C.euvHi, trace: C.trace };
const EDGE = 'rgba(255,255,255,0.10)';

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

/**
 * Wafer → cross-section, short and in one move: the whole wafer seen straight from above
 * (where the film ends) tips onto its side until only its edge is left, and the edge widens
 * into the cross-section.
 */
const lerp = (v: number, a: number, b: number, x: number, y: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  const e = t * t * (3 - 2 * t); // smoothstep
  return x + (y - x) * e;
};
const CX = W / 2;
const CY = H / 2 + 10;
const R = 150;
function WaferFlip({ s }: S) {
  // SVG transform attributes (in drawing units, independent of the moving frame)
  const disc = useRef<SVGGElement>(null);
  const edge = useRef<SVGGElement>(null);
  const place = (v: number) => {
    const z = lerp(v, 0, 0.06, 1.06, 1);
    const wide = lerp(v, 0.17, 0.25, 1, 1.6);
    const sy = z * lerp(v, 0.05, 0.17, 1, 0.03);
    disc.current?.setAttribute('transform', `translate(${CX} ${CY}) scale(${z * wide} ${sy}) translate(${-CX} ${-CY})`);
    edge.current?.setAttribute('transform', `translate(${CX} ${CY}) scale(${wide} 1) translate(${-CX} ${-CY})`);
  };
  useMotionValueEvent(s, 'change', place);
  useEffect(() => place(s.get()), []); // eslint-disable-line react-hooks/exhaustive-deps
  const discO = useTransform(s, [0, 0.14, 0.18], [1, 1, 0]);
  const edgeO = useTransform(s, [0.12, 0.17, 0.22, 0.28], [0, 1, 1, 0]);
  const cells = [];
  // a grid of fields with one centred on the middle: the field the film ended on
  for (let y = CY - 38 * 4; y <= CY + R; y += 38) for (let x = CX - 23 - 46 * 4; x < CX + R; x += 46) cells.push([x, y]);
  return (
    <g>
      <motion.g style={{ opacity: discO }}>
        <g ref={disc}>
        <clipPath id="xs-disc">
          <circle cx={CX} cy={CY} r={R - 4} />
        </clipPath>
        <circle cx={CX} cy={CY} r={R} fill="#1b1a24" stroke="rgba(200,190,255,0.5)" strokeWidth={1} vectorEffect="non-scaling-stroke" />
        <g clipPath="url(#xs-disc)">
          {cells.map(([x, y], i) => {
            const here = x + 23 === CX && y === CY;
            return <rect key={i} x={x + 1} y={y - 18} width={44} height={36} fill={here ? 'rgba(233,213,255,0.55)' : 'rgba(167,139,250,0.22)'} stroke="rgba(200,190,255,0.4)" strokeWidth={0.6} vectorEffect="non-scaling-stroke" />;
          })}
        </g>
        <circle cx={CX} cy={CY + R - 3} r={4} fill={INK} />
        </g>
      </motion.g>
      {/* the wafer's edge, as it lies on its side */}
      <motion.g style={{ opacity: edgeO }}>
        <g ref={edge}>
        <rect x={CX - R} y={CY - 4} width={2 * R} height={8} rx={4} fill="url(#xs-si)" stroke="rgba(200,190,255,0.55)" strokeWidth={0.8} vectorEffect="non-scaling-stroke" />
        <rect x={CX - R} y={CY - 5} width={2 * R} height={2} fill={XS.euv} opacity={0.8} />
        </g>
      </motion.g>
    </g>
  );
}

function Trench({ x, w, s }: { x: number; w: number; s: MotionValue<number> }) {
  // exposure: a beam of EUV light hits the resist above the trench, which lights up
  const beam = useTransform(s, [0.3, 0.38, 0.55, 0.62], [0, 1, 1, 0]);
  const beamH = useTransform(s, [0.3, 0.42], [0, R0 + 6 - BEAM0]);
  const latent = useTransform(s, [0.36, 0.5, 0.62, 0.85], [0, 1, 1, 0]);
  // develop: the exposed resist washes away
  const opened = useTransform(s, [0.62, 0.88], [0, 1]);
  // etch the insulator
  const etch = useTransform(s, [1.08, 1.3], [0, 40]);
  // copper rises from the bottom, slightly above the surface, then is polished flat
  const cu = useTransform(s, [1.46, 1.68, 1.76, 1.9], [0, 46, 46, 40]);
  const cuY = useTransform(cu, (v) => D0 + 40 - v);
  return (
    <g>
      <motion.rect x={x + 3} y={BEAM0} width={w - 6} height={beamH} fill="url(#xs-beam)" filter="url(#xs-glow)" style={{ opacity: beam }} />
      <motion.rect x={x} y={R0} width={w} height={22} fill={XS.euvHi} filter="url(#xs-glow)" style={{ opacity: latent }} />
      <motion.rect x={x} y={R0} width={w} height={22} fill={INK} style={{ opacity: opened }} />
      <motion.rect x={x} y={D0} width={w} height={etch} fill={INK} />
      <motion.rect x={x} width={w} y={cuY} height={cu} fill="url(#xs-cu)" />
    </g>
  );
}

// layers built on top in the repeat stop
export const LAYERS = [2, 3, 4, 5, 6].map((k, i) => {
  const h = 30 + i * 2;
  let top = D0;
  for (let j = 0; j <= i; j++) top -= 30 + j * 2 + 4;
  return { k, top, h, start: 2.08 + i * 0.15 };
});
function Layer({ k, top, h, start, s }: { k: number; top: number; h: number; start: number; s: MotionValue<number> }) {
  const opacity = useTransform(s, [start, start + 0.1], [0, 1]);
  const y = useTransform(s, [start, start + 0.14], [-30, 0]);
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
        <rect key={`v${i}`} x={vx} y={top + h} width={6 + k} height={4} fill={XS.copper} opacity={0.9} />
      ))}
      <rect x={X0} y={top} width={X1 - X0} height={h} fill={k % 2 ? XS.diel : XS.dielAlt} stroke={EDGE} strokeWidth={0.6} />
      {wires.map(([x, w], i) => (
        <rect key={i} x={x} y={along ? top + h * 0.3 : top + 3} width={w} height={along ? h * 0.42 : h - 6} fill="url(#xs-cu)" />
      ))}
    </motion.g>
  );
}

/**
 * After layer 06 the stack keeps going: thinner layers keep landing on top, faster and faster,
 * while the view pulls back and the stack runs out of the frame. In the frame's own units
 * (layer 06 ends at y ≈ 55 once the close-up is over).
 */
const STACK_TOP = 51;
export const GHOSTS = Array.from({ length: 14 }, (_, i) => ({
  k: 7 + i,
  top: STACK_TOP - (i + 1) * 19,
  start: 2.84 + i * 0.0085,
}));
function Ghost({ k, top, start, s }: { k: number; top: number; start: number; s: MotionValue<number> }) {
  const fade = 1 - (k - 7) / 16; // higher layers fade, as if lost in the distance
  const opacity = useTransform(s, [start, start + 0.02], [0, fade]);
  const y = useTransform(s, [start, start + 0.03], [-16, 0]);
  const along = k % 2 === 0;
  return (
    <motion.g style={{ opacity, y }}>
      <rect x={X0} y={top} width={X1 - X0} height={15} fill={k % 2 ? XS.diel : XS.dielAlt} stroke={EDGE} strokeWidth={0.6} />
      {along ? (
        <>
          <rect x={X0 + 14} y={top + 5} width={200 + (k % 3) * 20} height={5} fill="url(#xs-cu)" />
          <rect x={X0 + 250 + (k % 3) * 10} y={top + 5} width={200 - (k % 3) * 20} height={5} fill="url(#xs-cu)" />
        </>
      ) : (
        Array.from({ length: 9 }, (_, i) => <rect key={i} x={X0 + 22 + i * 52 + (k % 2) * 8} y={top + 2} width={18} height={11} fill="url(#xs-cu)" />)
      )}
    </motion.g>
  );
}
function useStackZoom(s: MotionValue<number>) {
  // pull back around the bottom of the drawing, so the stack climbs out of the frame
  const ref = useRef<SVGGElement>(null);
  const place = (v: number) => {
    const z = lerp(v, 2.8, 2.98, 1, 0.56);
    ref.current?.setAttribute('transform', `translate(${CX} 360) scale(${z}) translate(${-CX} -360)`);
  };
  useMotionValueEvent(s, 'change', place);
  useEffect(() => place(s.get()), []); // eslint-disable-line react-hooks/exhaustive-deps
  return ref;
}

/** thin corner marks hugging the drawing as it grows */
function Corners({ s }: S) {
  const d = 14;
  // in the drawing's own coordinates (inside the zoom), so they follow it exactly
  const L = X0 - 12;
  const R = X1 + 12;
  const top = useTransform(s, [0.1, 2.05, 2.5], [R0 - 14, R0 - 14, LAYERS[LAYERS.length - 1].top - 14]);
  const bottom = BASE + 12;
  const tl = useTransform(top, (y) => `M${L + d} ${y} H${L} V${y + d}`);
  const tr = useTransform(top, (y) => `M${R - d} ${y} H${R} V${y + d}`);
  const gone = useTransform(s, [2.76, 2.84], [1, 0]); // the stack outgrows the frame
  return (
    <motion.g stroke="rgba(255,255,255,0.22)" strokeWidth={0.8} fill="none" vectorEffect="non-scaling-stroke" style={{ opacity: gone }}>
      <motion.path d={tl} />
      <motion.path d={tr} />
      <path d={`M${L + d} ${bottom} H${L} V${bottom - d}`} />
      <path d={`M${R - d} ${bottom} H${R} V${bottom - d}`} />
    </motion.g>
  );
}

export default function CrossSection({ s }: S) {
  const section = useTransform(s, [0.2, 0.3], [0, 1]);
  const resist = useTransform(s, [1.32, 1.44], [1, 0]);
  const plasma = useTransform(s, [1.06, 1.12, 1.26, 1.32], [0, 1, 1, 0]);
  const over = useTransform(s, [1.62, 1.7, 1.76, 1.9], [0, 1, 1, 0]);
  const pad = useTransform(s, [1.74, 1.92], [X0 - 170, X1 + 10]);
  const padO = useTransform(s, [1.72, 1.76, 1.9, 1.93], [0, 1, 1, 0]);
  // close-up on the first layer, then pull back as the stack grows; kept centred in the frame
  const zoom = useTransform(s, [0.1, 2.05, 2.75], [1.2, 1.2, 1]);
  const lift = useTransform(s, [0.1, 2.05, 2.75], [-58, -58, -5]);
  const stack = useStackZoom(s);
  const topFade = useTransform(s, [2.86, 2.96], [0, 1]);

  // the frame hugs the drawing: the whole wafer first, then a short strip while there is
  // one layer, growing with the stack, so the text above and below stays close to it
  const vbY = useTransform(s, [0, 0.16, 0.26, 2.05, 2.75], [40, 40, 100, 100, 28]);
  const vbH = useTransform(s, [0, 0.16, 0.26, 2.05, 2.75], [340, 340, 252, 252, 348]);
  const viewBox = useTransform([vbY, vbH] as MotionValue<number>[], ([y, h]: number[]) => `0 ${y.toFixed(1)} ${W} ${h.toFixed(1)}`);
  const aspectRatio = useTransform(vbH, (h) => W / h);

  return (
    <motion.svg viewBox={viewBox} style={{ aspectRatio }} className="block h-auto w-full overflow-hidden" role="img" aria-label="Cross-section of the chip: EUV light exposes the resist, the exposed parts wash away, trenches are etched and filled with copper, and the next layers are built on top">
      <defs>
        <linearGradient id="xs-si" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2e2e35" />
          <stop offset="1" stopColor="#141418" />
        </linearGradient>
        <linearGradient id="xs-cu" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FCD34D" />
          <stop offset="0.35" stopColor={C.copper} />
          <stop offset="1" stopColor="#B45309" />
        </linearGradient>
        <linearGradient id="xs-beam" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={C.euv} stopOpacity="0" />
          <stop offset="0.6" stopColor={C.euv} stopOpacity="0.35" />
          <stop offset="1" stopColor={C.euvHi} stopOpacity="0.95" />
        </linearGradient>
        <linearGradient id="xs-plasma" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#F0ABFC" stopOpacity="0" />
          <stop offset="1" stopColor="#F0ABFC" stopOpacity="0.4" />
        </linearGradient>
        <filter id="xs-glow" x="-50%" y="-20%" width="200%" height="140%">
          <feGaussianBlur stdDeviation="3" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <linearGradient id="xs-top" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0.82" stopColor="#09090B" stopOpacity="1" />
          <stop offset="1" stopColor="#09090B" stopOpacity="0" />
        </linearGradient>
        <clipPath id="xs-frame">
          <rect x={X0} y={0} width={X1 - X0} height={H} />
        </clipPath>
      </defs>

      <motion.g style={{ opacity: section }}>
       <g ref={stack}>
        <motion.g style={{ y: lift }}>
          <motion.g style={{ scale: zoom, transformOrigin: `${W / 2}px ${BASE}px` }}>
            <Corners s={s} />
            {/* silicon with transistors */}
            <rect x={X0} y={SI} width={X1 - X0} height={50} fill="url(#xs-si)" stroke={EDGE} strokeWidth={0.6} />
            {GATES.map((g, i) => (
              <g key={i}>
                <rect x={g - 22} y={SI} width={12} height={3} fill={XS.trace} opacity={0.6} />
                <rect x={g + 10} y={SI} width={12} height={3} fill={XS.trace} opacity={0.6} />
                <rect x={g - 8} y={SI - 10} width={16} height={10} fill={XS.gate} />
              </g>
            ))}
            {/* first insulator layer and resist */}
            <rect x={X0} y={D0} width={X1 - X0} height={40} fill={XS.diel} stroke={EDGE} strokeWidth={0.6} />
            <motion.rect x={X0} y={R0} width={X1 - X0} height={22} fill={XS.resist} style={{ opacity: resist }} />
            {/* etching plasma over the stencil */}
            <motion.rect x={X0} y={R0 - 30} width={X1 - X0} height={30} fill="url(#xs-plasma)" style={{ opacity: plasma }} />
            <g clipPath="url(#xs-frame)">
              {TR.map(([x, w], i) => (
                <Trench key={i} x={x} w={w} s={s} />
              ))}
              {/* copper overburden and the polishing pad, kept inside the frame */}
              <motion.rect x={X0} y={D0 - 6} width={X1 - X0} height={6} fill="url(#xs-cu)" style={{ opacity: over }} />
              <motion.rect x={0} y={D0 - 20} width={160} height={14} rx={7} fill="#71717a" style={{ x: pad, opacity: padO }} />
            </g>
            {/* next layers */}
            {LAYERS.map((l) => (
              <Layer key={l.k} {...l} s={s} />
            ))}
          </motion.g>
        </motion.g>
        {/* … and on, and on */}
        {GHOSTS.map((g) => (
          <Ghost key={g.k} {...g} s={s} />
        ))}
       </g>
      </motion.g>
      {/* the stack runs out of the top of the frame */}
      <motion.rect x={0} y={-400} width={W} height={470} fill="url(#xs-top)" style={{ opacity: topFade }} />

      <WaferFlip s={s} />
    </motion.svg>
  );
}
