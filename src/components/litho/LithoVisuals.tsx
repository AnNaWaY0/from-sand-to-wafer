import { motion, useMotionValueEvent, useTransform, type MotionValue } from 'framer-motion';
import { useState } from 'react';

// Shared palette (moodboard): ink background, trace blue, EUV violet, copper
export const C = { trace: '#38BDF8', euv: '#A78BFA', euvHi: '#E9D5FF', copper: '#F59E0B', line: 'rgba(255,255,255,0.28)', dim: 'rgba(255,255,255,0.08)' };
const MONO = 'JetBrains Mono, monospace';

type V = { t: MotionValue<number> };
const W = 600;
const H = 400;
const CX = 300;
const CY = 200;

// die grid on a 300 mm wafer, reused by the entry and the exposure step
const DIES = (() => {
  const out: { x: number; y: number }[] = [];
  const w = 34;
  const h = 28;
  for (let y = CY - 168; y < CY + 168; y += h + 4)
    for (let x = CX - 168; x < CX + 168; x += w + 4)
      if (Math.hypot(x + w / 2 - CX, y + h / 2 - CY) < 148) out.push({ x, y });
  return out;
})();

function Svg({ children, label }: { children: React.ReactNode; label: string }) {
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-full w-full" role="img" aria-label={label}>
      {children}
    </svg>
  );
}

function Label({ x, y, children, anchor = 'start', fill = 'rgba(255,255,255,0.45)' }: { x: number; y: number; children: React.ReactNode; anchor?: 'start' | 'end' | 'middle'; fill?: string }) {
  return (
    <text x={x} y={y} textAnchor={anchor} fontFamily={MONO} fontSize={10} letterSpacing="2.2" fill={fill}>
      {children}
    </text>
  );
}

/** 0 · the polished wafer arrives, the grid of future chips appears on it */
export function WaferIntro({ t }: V) {
  const grid = useTransform(t, [0.2, 1], [0, 1]);
  const scale = useTransform(t, [0, 1], [0.85, 1]);
  return (
    <Svg label="A polished silicon wafer with a grid of future chips">
      <defs>
        <radialGradient id="lw-sheen" cx="0.35" cy="0.3" r="0.9">
          <stop offset="0" stopColor="#3f3f46" />
          <stop offset="0.6" stopColor="#18181b" />
          <stop offset="1" stopColor="#0c0c10" />
        </radialGradient>
      </defs>
      <motion.g style={{ scale, transformOrigin: `${CX}px ${CY}px` }}>
        <circle cx={CX} cy={CY} r={170} fill="url(#lw-sheen)" stroke={C.line} />
        <path d={`M${CX - 10} ${CY + 170} h20`} stroke={C.line} />
        <motion.g style={{ opacity: grid }}>
          {DIES.map((d, i) => (
            <rect key={i} x={d.x} y={d.y} width={34} height={28} fill="none" stroke="rgba(56,189,248,0.35)" strokeWidth={0.8} />
          ))}
        </motion.g>
      </motion.g>
      <Label x={CX} y={392} anchor="middle">Ø 300 MM · {DIES.length} CHIPS</Label>
    </Svg>
  );
}

/** 1 · spin coating: the wafer spins, a drop of resist spreads into an even film */
export function SpinCoat({ t }: V) {
  const rot = useTransform(t, [0, 1], [0, 900]);
  const r = useTransform(t, [0.12, 0.85], [6, 166]);
  const drop = useTransform(t, [0, 0.12], [40, CY]);
  const dropO = useTransform(t, [0, 0.1, 0.14], [1, 1, 0]);
  return (
    <Svg label="A spinning wafer is coated with a thin film of light-sensitive resist">
      <defs>
        <radialGradient id="lw-resist">
          <stop offset="0" stopColor={C.euvHi} stopOpacity="0.85" />
          <stop offset="0.45" stopColor={C.euv} stopOpacity="0.55" />
          <stop offset="0.8" stopColor={C.trace} stopOpacity="0.35" />
          <stop offset="1" stopColor="#22d3ee" stopOpacity="0.15" />
        </radialGradient>
      </defs>
      <motion.g style={{ rotate: rot, transformOrigin: `${CX}px ${CY}px` }}>
        <circle cx={CX} cy={CY} r={170} fill="#15161c" stroke={C.line} />
        <motion.circle cx={CX} cy={CY} r={r} fill="url(#lw-resist)" />
        {/* spiral streaks show the spin */}
        <path d={`M${CX} ${CY - 120} a120 120 0 0 1 104 180`} fill="none" stroke="rgba(233,213,255,0.35)" />
        <path d={`M${CX} ${CY + 80} a80 80 0 0 1 -70 -120`} fill="none" stroke="rgba(233,213,255,0.25)" />
      </motion.g>
      <path d={`M${CX} 0 V28`} stroke={C.trace} strokeWidth={2} />
      <motion.circle cx={CX} cy={drop} r={6} fill={C.euvHi} style={{ opacity: dropO }} />
      <Label x={588} y={392} anchor="end">PHOTORESIST · SPIN COAT</Label>
    </Svg>
  );
}

// a fragment of one layer's wiring, drawn like the PCB trace of the site
const MASK_PATHS = [
  'M120 90 H210 L232 112 H330 L352 90 H480',
  'M120 150 H180 L200 170 V230 L220 250 H340',
  'M120 310 H200 L230 280 H330 L352 302 H480',
  'M280 70 V130 L300 150 H420 V250',
  'M360 210 H480',
  'M150 190 V260 L170 280',
];
const MASK_PADS = [[210, 90], [340, 250], [420, 250], [280, 70], [480, 210], [170, 280]];

/** 2 · the mask: one layer of the circuit, four times larger than on the chip */
export function Mask({ t }: V) {
  const draw = useTransform(t, [0.05, 0.9], [0, 1]);
  const pads = useTransform(t, [0.8, 1], [0, 1]);
  return (
    <Svg label="The mask: a pattern of one circuit layer, drawn four times larger than on the chip">
      <rect x={96} y={46} width={408} height={300} rx={6} fill="#101116" stroke={C.line} />
      <rect x={104} y={54} width={392} height={284} fill="none" stroke={C.dim} strokeDasharray="2 6" />
      {MASK_PATHS.map((d, i) => (
        <motion.path key={i} d={d} fill="none" stroke={C.trace} strokeWidth={3} strokeLinejoin="round" strokeLinecap="round" style={{ pathLength: draw }} />
      ))}
      <motion.g style={{ opacity: pads }}>
        {MASK_PADS.map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r={5} fill={C.trace} />
        ))}
      </motion.g>
      <Label x={504} y={372} anchor="end">MASK · 4× THE CHIP</Label>
    </Svg>
  );
}

/** 4 · inside the scanner: the beam bounces between mirrors and fades at every bounce */
const BEAM = [
  [40, 330],
  [120, 90],
  [250, 300],
  [370, 70],
  [470, 290],
  [540, 120],
  [560, 360],
];
export function Mirrors({ t }: V) {
  const draw = useTransform(t, [0.05, 0.95], [0, 1]);
  const d = 'M' + BEAM.map(([x, y]) => `${x} ${y}`).join(' L');
  return (
    <Svg label="EUV light travels through a vacuum, reflected from mirror to mirror, getting weaker at each bounce">
      <defs>
        <linearGradient id="lw-beam" x1="40" y1="0" x2="560" y2="0" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor={C.euvHi} />
          <stop offset="0.5" stopColor={C.euv} stopOpacity="0.8" />
          <stop offset="1" stopColor={C.euv} stopOpacity="0.3" />
        </linearGradient>
      </defs>
      {BEAM.slice(1, -1).map(([x, y], i) => {
        const up = y < 200;
        return (
          <g key={i}>
            <path d={`M${x - 34} ${up ? y - 6 : y + 6} Q${x} ${up ? y - 20 : y + 20} ${x + 34} ${up ? y - 6 : y + 6}`} fill="none" stroke="rgba(255,255,255,0.55)" strokeWidth={2.5} />
            <Label x={x} y={up ? y - 30 : y + 40} anchor="middle" fill="rgba(255,255,255,0.3)">
              M{i + 1}
            </Label>
          </g>
        );
      })}
      <motion.path d={d} fill="none" stroke="url(#lw-beam)" strokeWidth={14} strokeLinejoin="round" opacity={0.14} style={{ pathLength: draw }} />
      <motion.path d={d} fill="none" stroke="url(#lw-beam)" strokeWidth={3} strokeLinejoin="round" style={{ pathLength: draw }} />
      <rect x={530} y={360} width={60} height={8} fill="#27272a" />
      <Label x={20} y={30}>VACUUM · 13.5 NM</Label>
      <Label x={588} y={392} anchor="end">WAFER</Label>
    </Svg>
  );
}

/** 5 · step and scan: chip-sized fields are exposed one after another */
export function Exposure({ t }: V) {
  const n = DIES.length;
  const k = useTransform(t, [0.05, 0.95], [0, n]);
  const [done, setDone] = useState(0);
  useMotionValueEvent(k, 'change', (v) => setDone(Math.min(n, Math.floor(v))));
  return (
    <Svg label="The scanner exposes the wafer field by field">
      <circle cx={CX} cy={CY} r={170} fill="#121318" stroke={C.line} />
      {DIES.map((d, i) => (
        <Field key={i} i={i} k={k} x={d.x} y={d.y} />
      ))}
      <text x={588} y={392} textAnchor="end" fontFamily={MONO} fontSize={10} letterSpacing="2.2" fill={C.euv}>
        FIELD {String(done).padStart(2, '0')} / {n}
      </text>
    </Svg>
  );
}
function Field({ i, k, x, y }: { i: number; k: MotionValue<number>; x: number; y: number }) {
  const fill = useTransform(k, (v) => (v >= i + 1 ? 'rgba(167,139,250,0.5)' : 'rgba(255,255,255,0.04)'));
  const stroke = useTransform(k, (v) => (v >= i && v < i + 1 ? '#ffffff' : 'rgba(255,255,255,0.14)'));
  return <motion.rect x={x} y={y} width={34} height={28} style={{ fill, stroke }} strokeWidth={1} />;
}

// cross-section geometry shared by develop and etch
const XS = { x: 60, w: 480, si: 290, film: 250, resist: 222 };
const OPEN = [
  [150, 50],
  [290, 40],
  [410, 60],
]; // [x, width] of the exposed gaps

function Section({ children, label }: { children: React.ReactNode; label: string }) {
  return (
    <Svg label={label}>
      <rect x={XS.x} y={XS.si} width={XS.w} height={60} fill="#27272a" />
      {children}
      <Label x={XS.x} y={XS.si + 80}>SILICON</Label>
    </Svg>
  );
}

/** 6 · developing: where the light hit, the resist washes away */
export function Develop({ t }: V) {
  const gone = useTransform(t, [0.15, 0.85], [1, 0]);
  const ghost = useTransform(t, [0.5, 1], [0, 1]);
  return (
    <Section label="Cross-section: exposed resist dissolves, leaving a stencil of the circuit">
      <rect x={XS.x} y={XS.film} width={XS.w} height={40} fill="#3f3f46" />
      <rect x={XS.x} y={XS.resist} width={XS.w} height={28} fill={C.euv} opacity={0.85} />
      {OPEN.map(([x, w], i) => (
        <g key={i}>
          <motion.rect x={x} y={XS.resist} width={w} height={28} fill="#0c0c10" style={{ opacity: useTransform(gone, (v) => 1 - v) }} />
          <motion.rect x={x} y={XS.resist} width={w} height={28} fill="none" stroke={C.trace} strokeDasharray="3 4" style={{ opacity: ghost }} />
        </g>
      ))}
      <Label x={XS.x} y={XS.resist - 14} fill={C.euv}>RESIST</Label>
      <Label x={XS.x + XS.w} y={XS.resist - 14} anchor="end">FILM</Label>
    </Section>
  );
}

/** 7 · etch, fill with copper, strip the resist */
export function EtchMetal({ t }: V) {
  const etch = useTransform(t, [0.05, 0.4], [0, 40]);
  const fill = useTransform(t, [0.4, 0.8], [0, 40]);
  const strip = useTransform(t, [0.75, 1], [1, 0]);
  return (
    <Section label="Cross-section: trenches are etched, filled with copper, and the resist is removed">
      <rect x={XS.x} y={XS.film} width={XS.w} height={40} fill="#3f3f46" />
      {OPEN.map(([x, w], i) => (
        <g key={i}>
          <motion.rect x={x} y={XS.film} width={w} height={etch} fill="#0c0c10" />
          <motion.rect x={x} width={w} fill={C.copper} y={useTransform(fill, (v) => XS.film + 40 - v)} height={fill} />
        </g>
      ))}
      <motion.g style={{ opacity: strip }}>
        {[XS.x, ...OPEN.map(([x, w]) => x + w)].map((x0, i) => {
          const x1 = OPEN[i]?.[0] ?? XS.x + XS.w;
          return <rect key={i} x={x0} y={XS.resist} width={x1 - x0} height={28} fill={C.euv} opacity={0.85} />;
        })}
      </motion.g>
      <Label x={XS.x} y={XS.resist - 14} fill={C.copper}>COPPER FILL</Label>
    </Section>
  );
}

/** fallback glow for the tin-plasma film while its frames load */
export function PlasmaFallback() {
  return (
    <Svg label="A laser hits a droplet of tin, which flashes into a glowing plasma">
      <defs>
        <radialGradient id="lw-pl">
          <stop offset="0" stopColor="#fff" />
          <stop offset="0.3" stopColor={C.euvHi} />
          <stop offset="0.65" stopColor="#8b5cf6" stopOpacity="0.45" />
          <stop offset="1" stopColor="#8b5cf6" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx={CX} cy={CY} r={110} fill="url(#lw-pl)" />
    </Svg>
  );
}

/** fallback for the layer stack film: isometric plates */
export function StackFallback() {
  const plates = [C.line, C.euv, C.trace, C.copper, C.copper];
  return (
    <Svg label="Layers of a chip stacked on top of each other">
      {plates.map((s, i) => {
        const y = 300 - i * 50;
        return <path key={i} d={`M150 ${y} L300 ${y + 40} L450 ${y} L300 ${y - 40}Z`} fill="rgba(255,255,255,0.03)" stroke={s} strokeWidth={1.5} />;
      })}
    </Svg>
  );
}
