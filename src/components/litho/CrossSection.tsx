import {
  motion,
  useMotionValueEvent,
  useTransform,
  type MotionValue,
} from "framer-motion";
import { useState } from "react";
import { C } from "./LithoVisuals";

/**
 * Chapter 04, second half: one continuous SVG cross-section of the chip.
 * `s` runs 0 → 3. Each step plays while the reader glides INTO its stop, so the stop
 * itself shows the finished result under its caption:
 *   0 – 1  the exposed field (seen from above, as the 3D film ends) turns into a cross-section;
 *          EUV light exposes the resist, the exposed parts wash away (develop)
 *   1 – 2  plasma etches trenches, the resist is stripped, copper fills them, polished flat
 *   2 – 3  the next layers are built on top, one after another (repeat)
 * One status line at the top says what is happening; a legend at the bottom names the
 * materials. Nothing is written on the drawing itself, and nothing leaves the frame.
 */

const MONO = "JetBrains Mono, monospace";
const W = 600;
const H = 400;
const X0 = 60;
const X1 = 540;
const SI = 300; // top of the silicon
const BASE = SI + 50; // bottom of the drawing (zoom origin)
const D0 = 250; // top of the first insulator layer (height 40)
const R0 = 228; // top of the resist (height 22)
const INK = "#09090B";
const DIEL = "#3f3f46";
const RESIST = "#6d5bb5";
const BEAM0 = 192; // where the exposure beams start (just under the status line)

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

/** what is happening, shown one at a time in the status line: [text, from, to, colour] */
const STATUS: [string, number, number, string][] = [
  ["EUV LIGHT EXPOSES THE RESIST", 0.3, 0.6, C.euvHi],
  ["EXPOSED RESIST WASHES AWAY", 0.6, 0.92, C.euvHi],
  ["A STENCIL OF THE CIRCUIT", 0.92, 1.06, C.euvHi],
  ["PLASMA ETCHES TRENCHES", 1.06, 1.32, "#F0ABFC"],
  ["RESIST STRIPPED", 1.32, 1.44, "rgba(255,255,255,0.75)"],
  ["COPPER FILLS THE TRENCHES", 1.44, 1.72, C.copper],
  ["POLISHED FLAT", 1.72, 1.93, "rgba(255,255,255,0.75)"],
  ["LAYER 01 DONE", 1.93, 2.08, C.copper],
];

function Status({
  text,
  from,
  to,
  fill,
  s,
  y,
}: {
  text: string;
  from: number;
  to: number;
  fill: string;
  s: MotionValue<number>;
  y: MotionValue<number>;
}) {
  const opacity = useTransform(
    s,
    [from, from + 0.03, to - 0.03, to],
    [0, 1, 1, 0],
  );
  return (
    <motion.text
      x={X0}
      y={y}
      fontFamily={MONO}
      fontSize={11}
      letterSpacing="2.4"
      fill={fill}
      style={{ opacity }}
    >
      {text}
    </motion.text>
  );
}

/** the field seen from above, matching the last frame of the 3D film */
function TopView({ s }: S) {
  const opacity = useTransform(s, [0, 0.12, 0.32], [1, 1, 0]);
  const scale = useTransform(s, [0, 0.32], [1.15, 0.7]);
  const cells = [];
  for (let y = -10; y < H + 20; y += 74)
    for (let x = -20; x < W + 40; x += 92) cells.push([x, y]);
  return (
    <motion.g
      style={{ opacity, scale, transformOrigin: `${W / 2}px ${H / 2}px` }}
    >
      <rect x={-40} y={-40} width={W + 80} height={H + 80} fill="#1b1a24" />
      {cells.map(([x, y], i) => (
        <rect
          key={i}
          x={x}
          y={y}
          width={86}
          height={68}
          fill={
            i % 5 === 2 ? "rgba(233,213,255,0.32)" : "rgba(167,139,250,0.22)"
          }
          stroke="rgba(200,190,255,0.45)"
          strokeWidth={1.2}
        />
      ))}
    </motion.g>
  );
}

function Trench({ x, w, s }: { x: number; w: number; s: MotionValue<number> }) {
  // exposure: a beam of EUV light hits the resist above the trench, which lights up
  const beam = useTransform(s, [0.3, 0.38, 0.55, 0.62], [0, 1, 1, 0]);
  const beamH = useTransform(s, [0.3, 0.4], [0, R0 + 6 - BEAM0]);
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
      <motion.rect
        x={x + 2}
        y={BEAM0}
        width={w - 4}
        height={beamH}
        fill="url(#xs-beam)"
        style={{ opacity: beam }}
      />
      <motion.rect
        x={x}
        y={R0}
        width={w}
        height={22}
        fill={C.euvHi}
        style={{ opacity: latent }}
      />
      <motion.rect
        x={x}
        y={R0}
        width={w}
        height={22}
        fill={INK}
        style={{ opacity: opened }}
      />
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
  return { k, top, h, start: 2.08 + i * 0.15 };
});
function Layer({
  k,
  top,
  h,
  start,
  s,
}: {
  k: number;
  top: number;
  h: number;
  start: number;
  s: MotionValue<number>;
}) {
  const opacity = useTransform(s, [start, start + 0.07], [0, 1]);
  const y = useTransform(s, [start, start + 0.11], [-30, 0]);
  const along = k % 2 === 0; // even layers run along the section, odd ones across it
  const pitch = 34 + k * 8;
  const wires: [number, number][] = [];
  if (along) {
    wires.push(
      [X0 + 14, 190 + k * 6],
      [X0 + 230 + k * 8, X1 - X0 - 244 - k * 8],
    );
  } else {
    for (let x = X0 + 18; x < X1 - 20; x += pitch) wires.push([x, 14 + k * 2]);
  }
  const vias = [
    X0 + 40 + k * 9,
    X0 + 200 - k * 5,
    X0 + 330 + k * 4,
    X0 + 430 - k * 3,
  ];
  return (
    <motion.g style={{ opacity, y }}>
      {vias.map((vx, i) => (
        <rect
          key={`v${i}`}
          x={vx}
          y={top + h}
          width={6 + k}
          height={4}
          fill={C.copper}
          opacity={0.9}
        />
      ))}
      <rect
        x={X0}
        y={top}
        width={X1 - X0}
        height={h}
        fill={k % 2 ? DIEL : "#35353c"}
      />
      {wires.map(([x, w], i) => (
        <rect
          key={i}
          x={x}
          y={along ? top + h * 0.3 : top + 3}
          width={w}
          height={along ? h * 0.42 : h - 6}
          fill={C.copper}
        />
      ))}
    </motion.g>
  );
}

const LEGEND: [string, string][] = [
  ["RESIST", RESIST],
  ["INSULATOR", DIEL],
  ["COPPER", C.copper],
  ["TRANSISTORS", "#a1a1aa"],
];

export default function CrossSection({ s }: S) {
  const section = useTransform(s, [0.1, 0.32], [0, 1]);
  const resist = useTransform(s, [1.32, 1.44], [1, 0]);
  const plasma = useTransform(s, [1.06, 1.12, 1.26, 1.32], [0, 1, 1, 0]);
  const over = useTransform(s, [1.62, 1.7, 1.76, 1.9], [0, 1, 1, 0]);
  const pad = useTransform(s, [1.74, 1.92], [X0 - 170, X1 + 10]);
  const padO = useTransform(s, [1.72, 1.76, 1.9, 1.93], [0, 1, 1, 0]);
  // close-up on the first layer, then pull back as the stack grows
  const zoom = useTransform(s, [0.1, 2.05, 2.75], [1.2, 1.2, 1]);
  // keep the drawing centred in its frame: lifted while it is one layer, settling as it grows
  const lift = useTransform(s, [0.1, 2.05, 2.75], [-65, -65, 0]);
  const statusY = useTransform(s, [0.1, 2.05, 2.75], [150, 150, 34]);
  const [layer, setLayer] = useState(1);
  useMotionValueEvent(s, "change", (v) => {
    let n = 1;
    for (const l of LAYERS) if (v >= l.start + 0.03) n = l.k;
    setLayer((p) => (p === n ? p : n));
  });
  const counterO = useTransform(s, [2.06, 2.12], [0, 1]);
  const dozensO = useTransform(s, [2.82, 2.9], [0, 1]);

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="h-full w-full overflow-hidden"
      role="img"
      aria-label="Cross-section of the chip: EUV light exposes the resist, the exposed parts wash away, trenches are etched and filled with copper, and the next layers are built on top"
    >
      <defs>
        <linearGradient id="xs-si" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2e2e35" />
          <stop offset="1" stopColor="#17171c" />
        </linearGradient>
        <linearGradient id="xs-beam" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={C.euv} stopOpacity="0" />
          <stop offset="0.7" stopColor={C.euv} stopOpacity="0.35" />
          <stop offset="1" stopColor={C.euvHi} stopOpacity="0.9" />
        </linearGradient>
        <linearGradient id="xs-plasma" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#F0ABFC" stopOpacity="0" />
          <stop offset="1" stopColor="#F0ABFC" stopOpacity="0.35" />
        </linearGradient>
        <clipPath id="xs-frame">
          <rect x={X0} y={0} width={X1 - X0} height={H} />
        </clipPath>
      </defs>

      <motion.g style={{ opacity: section }}>
        <motion.g style={{ y: lift }}>
          <motion.g
            style={{ scale: zoom, transformOrigin: `${W / 2}px ${BASE}px` }}
          >
            {/* silicon with transistors */}
            <rect
              x={X0}
              y={SI}
              width={X1 - X0}
              height={50}
              fill="url(#xs-si)"
            />
            {GATES.map((g, i) => (
              <g key={i}>
                <rect
                  x={g - 22}
                  y={SI}
                  width={12}
                  height={4}
                  fill={C.trace}
                  opacity={0.55}
                />
                <rect
                  x={g + 10}
                  y={SI}
                  width={12}
                  height={4}
                  fill={C.trace}
                  opacity={0.55}
                />
                <rect
                  x={g - 8}
                  y={SI - 10}
                  width={16}
                  height={10}
                  fill="#a1a1aa"
                />
              </g>
            ))}
            {/* first insulator layer and resist */}
            <rect x={X0} y={D0} width={X1 - X0} height={40} fill={DIEL} />
            <motion.rect
              x={X0}
              y={R0}
              width={X1 - X0}
              height={22}
              fill={RESIST}
              style={{ opacity: resist }}
            />
            {/* etching plasma over the stencil */}
            <motion.rect
              x={X0}
              y={R0 - 30}
              width={X1 - X0}
              height={30}
              fill="url(#xs-plasma)"
              style={{ opacity: plasma }}
            />
            <g clipPath="url(#xs-frame)">
              {TR.map(([x, w], i) => (
                <Trench key={i} x={x} w={w} s={s} />
              ))}
              {/* copper overburden and the polishing pad, kept inside the frame */}
              <motion.rect
                x={X0}
                y={D0 - 6}
                width={X1 - X0}
                height={6}
                fill={C.copper}
                style={{ opacity: over }}
              />
              <motion.rect
                x={0}
                y={D0 - 20}
                width={160}
                height={14}
                rx={7}
                fill="#71717a"
                style={{ x: pad, opacity: padO }}
              />
            </g>
            {/* next layers */}
            {LAYERS.map((l) => (
              <Layer key={l.k} {...l} s={s} />
            ))}
          </motion.g>

          {/* status line */}
          {STATUS.map(([text, from, to, fill]) => (
            <Status
              key={text}
              text={text}
              from={from}
              to={to}
              fill={fill}
              s={s}
              y={statusY}
            />
          ))}
          <motion.text
            x={X0}
            y={statusY}
            fontFamily={MONO}
            fontSize={11}
            letterSpacing="2.4"
            fill={C.copper}
            style={{ opacity: counterO }}
          >
            LAYER {String(layer).padStart(2, "0")}
          </motion.text>
          <motion.text
            x={X1}
            y={statusY}
            textAnchor="end"
            fontFamily={MONO}
            fontSize={11}
            letterSpacing="2.4"
            fill="rgba(255,255,255,0.6)"
            style={{ opacity: dozensO }}
          >
            … AND DOZENS MORE
          </motion.text>

          {/* legend */}
          <g transform={`translate(${X0} ${BASE + 26})`}>
            {LEGEND.map(([name, fill], i) => (
              <g key={name} transform={`translate(${i * 120} 0)`}>
                <rect x={0} y={-8} width={9} height={9} fill={fill} />
                <text
                  x={16}
                  y={0}
                  fontFamily={MONO}
                  fontSize={9}
                  letterSpacing="1.8"
                  fill="rgba(255,255,255,0.5)"
                >
                  {name}
                </text>
              </g>
            ))}
          </g>
        </motion.g>
      </motion.g>

      <TopView s={s} />
    </svg>
  );
}
