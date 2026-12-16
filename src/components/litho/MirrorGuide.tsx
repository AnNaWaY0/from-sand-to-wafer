import { motion, useMotionValueEvent, useTransform, type MotionValue } from 'framer-motion';
import { useLayoutEffect, useRef, useState } from 'react';

/**
 * Annotations over the film at the "Mirror to mirror" stop (film frame ≈ 83):
 * the path of the light, numbered in order — source, mirrors that shape the beam, the mask
 * at the top, mirrors that shrink the image, the wafer. Drawn in the film's own pixel space
 * (960 × 540, scaled like the canvas with object-cover), so every mark sits on its part.
 */
const CYAN = '#38BDF8';
const AMBER = '#F59E0B';
const WARM = '#FDE68A';

const ILLUM: [number, number][] = [
  [626, 450],
  [574, 410],
  [548, 150],
  [612, 158],
];
const PROJ: [number, number][] = [
  [398, 295],
  [326, 198],
  [250, 180],
  [362, 320],
  [437, 335],
  [385, 432],
];
const MASK = { x: 405, y: 70, w: 120, h: 24 };

type Note = { n: string; text: string; x: number; y: number; to: [number, number]; color: string; anchor?: 'start' | 'end' | 'middle' };
const NOTES: Note[] = [
  { n: '01', text: 'Light source · tin plasma', x: 716, y: 346, to: [728, 400], color: WARM, anchor: 'end' },
  { n: '02', text: 'Mirrors shape the beam', x: 566, y: 118, to: [600, 146], color: CYAN },
  { n: '03', text: 'Mask · blueprint of one layer', x: 465, y: 52, to: [465, 70], color: AMBER, anchor: 'middle' },
  { n: '04', text: 'Mirrors shrink the image', x: 462, y: 392, to: [441, 345], color: CYAN },
  { n: '05', text: 'Wafer', x: 482, y: 474, to: [440, 506], color: CYAN },
];

const ease = [0.22, 1, 0.36, 1] as const;
const PAD = 8; // inner padding of a label pill

function Label({ note, i }: { note: Note; i: number }) {
  const { n, text, x, y, to, color, anchor = 'start' } = note;
  const tRef = useRef<SVGTextElement>(null);
  const [box, setBox] = useState<{ x: number; w: number } | null>(null);
  // the pill is sized from the real text, once the font is in, so the text never spills out
  useLayoutEffect(() => {
    const measure = () => {
      const b = tRef.current?.getBBox();
      if (b && b.width) setBox({ x: b.x - PAD, w: b.width + PAD * 2 });
    };
    measure();
    document.fonts?.ready.then(measure);
  }, []);
  const bx = box?.x ?? x;
  const w = box?.w ?? 0;
  // the leader line ends at the pill edge nearest to the part it points at
  const ex = to[0] < bx ? bx : to[0] > bx + w ? bx + w : to[0];
  const ey = to[1] < y - 12 ? y - 12 : y + 5;
  return (
    <motion.g variants={{ hide: { opacity: 0, y: 4 }, show: { opacity: 1, y: 0, transition: { delay: 0.25 + i * 0.28, duration: 0.5, ease } } }}>
      {box && <line x1={to[0]} y1={to[1]} x2={ex} y2={ey} stroke={color} strokeWidth={0.8} opacity={0.8} />}
      {box && <rect x={bx} y={y - 12} width={w} height={17} rx={8.5} fill="rgba(9,9,11,0.82)" stroke={color} strokeOpacity={0.55} strokeWidth={0.6} />}
      <text ref={tRef} x={x} y={y} textAnchor={anchor} fontFamily="JetBrains Mono, monospace" fontSize={9} letterSpacing="0.9" fill="rgba(255,255,255,0.92)">
        <tspan fill={color}>{n}</tspan>
        <tspan dx={7}>{text.toUpperCase()}</tspan>
      </text>
    </motion.g>
  );
}

function Ring({ x, y, color, i }: { x: number; y: number; color: string; i: number }) {
  return (
    <motion.circle
      cx={x}
      cy={y}
      r={14}
      fill="none"
      stroke={color}
      strokeWidth={1.3}
      filter="url(#mg-glow)"
      style={{ transformOrigin: `${x}px ${y}px` }}
      variants={{ hide: { opacity: 0, scale: 1.6 }, show: { opacity: 1, scale: 1, transition: { delay: 0.15 + i * 0.08, duration: 0.45, ease } } }}
    />
  );
}

export default function MirrorGuide({ film, frames }: { film: MotionValue<number>; frames: number }) {
  const f = (k: number) => k / (frames - 1);
  const opacity = useTransform(film, [f(77), f(81), f(85), f(90)], [0, 1, 1, 0]);
  const [show, setShow] = useState(false);
  useMotionValueEvent(opacity, 'change', (v) => setShow((s) => (s === v > 0.4 ? s : v > 0.4)));

  return (
    <motion.svg
      viewBox="0 0 960 540"
      preserveAspectRatio="xMidYMid slice"
      className="pointer-events-none absolute inset-0 h-full w-full"
      style={{ opacity }}
      aria-hidden
    >
      <defs>
        <filter id="mg-glow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="2.4" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
      <motion.g initial="hide" animate={show ? 'show' : 'hide'}>
        {ILLUM.map(([x, y], i) => (
          <Ring key={`i${i}`} x={x} y={y} color={CYAN} i={i} />
        ))}
        <motion.rect
          x={MASK.x}
          y={MASK.y}
          width={MASK.w}
          height={MASK.h}
          rx={3}
          fill="rgba(245,158,11,0.12)"
          stroke={AMBER}
          strokeWidth={1.3}
          strokeDasharray="5 3"
          filter="url(#mg-glow)"
          variants={{ hide: { opacity: 0 }, show: { opacity: 1, transition: { delay: 0.55, duration: 0.5 } } }}
        />
        {PROJ.map(([x, y], i) => (
          <Ring key={`p${i}`} x={x} y={y} color={CYAN} i={i + 6} />
        ))}
        {/* on narrow screens the picture is cropped and the caption sits on top: rings only */}
        <g className="max-lg:hidden">
          {NOTES.map((n, i) => (
            <Label key={n.n} note={n} i={i} />
          ))}
        </g>
      </motion.g>
    </motion.svg>
  );
}
