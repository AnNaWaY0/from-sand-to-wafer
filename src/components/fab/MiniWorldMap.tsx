import { motion } from 'framer-motion';
import { WORLD_PATHS, WORLD_VIEWBOX } from '../../data/worldPaths';
import type { Site } from '../../data/processSteps';

type Props = { highlight: string[]; sites: Site[] };

const project = (lat: number, lon: number) => ({ x: lon + 180, y: WORLD_VIEWBOX.latTop - lat });

/** Small world map in the section's style: countries of the current stage glow, sites pulse. */
export default function MiniWorldMap({ highlight, sites }: Props) {
  const on = new Set(highlight);
  // Frame the sites of this stage (with margin), keeping a 2:1 map shape.
  const xs = sites.map((s) => s.lon + 180), ys = sites.map((s) => WORLD_VIEWBOX.latTop - s.lat);
  let x0 = Math.min(...xs) - 28, x1 = Math.max(...xs) + 28, y0 = Math.min(...ys) - 16, y1 = Math.max(...ys) + 16;
  const w = Math.max(x1 - x0, (y1 - y0) * 2), h = w / 2;
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  x0 = Math.max(0, Math.min(WORLD_VIEWBOX.width - w, cx - w / 2));
  y0 = Math.max(0, Math.min(WORLD_VIEWBOX.height - h, cy - h / 2));
  return (
    <svg
      viewBox={`${x0.toFixed(1)} ${y0.toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)}`}
      className="h-auto w-full"
      role="img"
      aria-label={`Map highlighting ${[...new Set(sites.map((s) => s.country))].join(', ')}`}
    >
      <defs>
        <filter id="mapGlow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="1.4" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
      {Object.entries(WORLD_PATHS).map(([id, d]) => (
        <path
          key={id}
          d={d}
          fill={on.has(id) ? 'rgba(56,189,248,0.35)' : 'rgba(255,255,255,0.06)'}
          stroke={on.has(id) ? '#38BDF8' : 'rgba(255,255,255,0.14)'}
          strokeWidth={on.has(id) ? 0.5 : 0.25}
          filter={on.has(id) ? 'url(#mapGlow)' : undefined}
        />
      ))}
      {sites.map((s, i) => {
        const p = project(s.lat, s.lon);
        return (
          <g key={s.name}>
            <motion.circle
              cx={p.x}
              cy={p.y}
              r={w / 60}
              fill="none"
              stroke="#38BDF8"
              strokeWidth={0.6}
              initial={{ scale: 0.4, opacity: 0.9 }}
              animate={{ scale: 1.6, opacity: 0 }}
              transition={{ duration: 1.8, repeat: Infinity, delay: i * 0.25 }}
              style={{ transformOrigin: `${p.x}px ${p.y}px` }}
            />
            <circle cx={p.x} cy={p.y} r={w / 160} fill="#E0F2FE" />
          </g>
        );
      })}
    </svg>
  );
}

// label placement around each site, in map units (degrees): [dx, dy, anchor]
const LABEL_AT: Record<string, [number, number, 'start' | 'end']> = {
  'Burghausen (Wacker)': [-6, 9, 'end'],
  'Freiberg (Siltronic)': [-5, -8, 'end'],
  'Hemlock, Michigan': [-5, -7, 'end'],
  'Shunan (Tokuyama)': [9, 8, 'start'],
  'Shirakawa (Shin-Etsu)': [-2, -11, 'end'],
  'Gumi (SK siltron)': [-12, 5, 'end'],
  'Imari (SUMCO)': [10, 9, 'start'],
  'Hsinchu (GlobalWafers)': [-8, 9, 'end'],
};
const cityLabel = (name: string) => name.replace(/\s*\((.+)\)$/, ' · $1');

/** Large world map: countries of the stage glow, every site is pinned and named. */
export function WorldMap({ highlight, sites }: Props) {
  const on = new Set(highlight);
  const Y0 = 8; // ≈ 77°N
  const H = 122; // down to ≈ 45°S
  return (
    <svg viewBox={`0 ${Y0} ${WORLD_VIEWBOX.width} ${H}`} className="h-auto w-full" role="img" aria-label={`World map with the production sites: ${sites.map((s) => cityLabel(s.name)).join(', ')}`}>
      <defs>
        <filter id="worldGlow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="1.2" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
      {/* faint graticule */}
      <g stroke="rgba(255,255,255,0.05)" strokeWidth={0.2}>
        {Array.from({ length: 11 }, (_, i) => (i + 1) * 30).map((x) => (
          <line key={`x${x}`} x1={x} x2={x} y1={Y0} y2={Y0 + H} />
        ))}
        {[25, 55, 85, 115].map((y) => (
          <line key={`y${y}`} x1={0} x2={360} y1={y} y2={y} />
        ))}
      </g>
      {Object.entries(WORLD_PATHS).map(([id, d]) => (
        <path
          key={id}
          d={d}
          fill={on.has(id) ? 'rgba(56,189,248,0.28)' : 'rgba(255,255,255,0.05)'}
          stroke={on.has(id) ? '#38BDF8' : 'rgba(255,255,255,0.13)'}
          strokeWidth={on.has(id) ? 0.4 : 0.2}
          filter={on.has(id) ? 'url(#worldGlow)' : undefined}
        />
      ))}
      {sites.map((s, i) => {
        const p = project(s.lat, s.lon);
        const [dx, dy, anchor] = LABEL_AT[s.name] ?? [7, -6, 'start'];
        const lx = p.x + dx;
        const ly = p.y + dy;
        return (
          <g key={s.name}>
            <polyline points={`${p.x},${p.y} ${lx - (anchor === 'start' ? 1.2 : -1.2)},${ly - 1.1}`} fill="none" stroke="rgba(56,189,248,0.55)" strokeWidth={0.25} />
            <motion.circle
              cx={p.x}
              cy={p.y}
              r={2.6}
              fill="none"
              stroke="#38BDF8"
              strokeWidth={0.35}
              initial={{ scale: 0.4, opacity: 0.9 }}
              animate={{ scale: 1.7, opacity: 0 }}
              transition={{ duration: 1.8, repeat: Infinity, delay: i * 0.25 }}
              style={{ transformOrigin: `${p.x}px ${p.y}px` }}
            />
            <circle cx={p.x} cy={p.y} r={0.9} fill="#E0F2FE" />
            <text x={lx} y={ly} textAnchor={anchor} fontFamily="JetBrains Mono, monospace" fontSize={3.1} letterSpacing="0.15" fill="rgba(255,255,255,0.88)" paintOrder="stroke" stroke="#09090B" strokeWidth={0.8}>
              {cityLabel(s.name)}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
