import { motion } from 'framer-motion';
import { WORLD_PATHS, WORLD_VIEWBOX } from '../../data/worldPaths';

// Sibelco high-purity quartz plant at Spruce Pine (OpenStreetMap, industrial area "Sibelco")
export const FACTORY = { lat: 35.9443, lon: -81.9991 };
export const factoryCoord = `${FACTORY.lat.toFixed(4)}° N · ${Math.abs(FACTORY.lon).toFixed(4)}° W`;
// the town of Spruce Pine, North Carolina
const TOWN = { lat: 35.9154, lon: -82.0646 };
const USA = '840';
// contiguous US, same equirectangular units as the world map (1 unit = 1°)
const VIEW = { x: -125.5 + 180, y: WORLD_VIEWBOX.latTop - 49.8, w: 59.5, h: 26 };

const fx = TOWN.lon + 180;
const fy = WORLD_VIEWBOX.latTop - TOWN.lat;
const coord = `${TOWN.lat.toFixed(2)}° N · ${Math.abs(TOWN.lon).toFixed(2)}° W`;

/** Small outline map beside the Spruce Pine caption: the US in outline, the town pinned. */
export default function SprucePineMap({ show }: { show: boolean }) {
  return (
    <motion.figure
      initial={false}
      animate={{ opacity: show ? 1 : 0, y: show ? 0 : 16 }}
      transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1], delay: show ? 0.35 : 0 }}
      className="pointer-events-none w-[min(340px,34vw)] rounded-xl border border-white/10 bg-ink/75 p-4 shadow-[0_20px_60px_-20px_rgba(0,0,0,0.8)]"
      aria-label={`Map: Spruce Pine, North Carolina, ${coord}`}
    >
      <svg viewBox={`${VIEW.x} ${VIEW.y} ${VIEW.w} ${VIEW.h}`} className="block h-auto w-full overflow-hidden" role="img" aria-hidden>
        <path
          d={WORLD_PATHS[USA as keyof typeof WORLD_PATHS]}
          fill="rgba(255,255,255,0.05)"
          stroke="rgba(255,255,255,0.7)"
          strokeWidth={1}
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
        {/* crosshair on the plant */}
        <g stroke="rgba(56,189,248,0.5)" strokeWidth={1} vectorEffect="non-scaling-stroke">
          <line x1={fx} y1={VIEW.y} x2={fx} y2={fy - 1.2} vectorEffect="non-scaling-stroke" strokeDasharray="2 3" />
          <line x1={fx + 1.2} y1={fy} x2={VIEW.x + VIEW.w} y2={fy} vectorEffect="non-scaling-stroke" strokeDasharray="2 3" />
        </g>
        <circle cx={fx} cy={fy} r={1.1} fill="none" stroke="#38BDF8" strokeWidth={1} vectorEffect="non-scaling-stroke" className={show ? 'map-pin-ping' : undefined} style={{ transformOrigin: `${fx}px ${fy}px` }} />
        <circle cx={fx} cy={fy} r={0.45} fill="#38BDF8" />
      </svg>
      <figcaption className="mt-3 flex items-start gap-3 border-t border-white/10 pt-3 font-mono uppercase">
        <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-trace shadow-[0_0_10px_rgba(56,189,248,0.9)]" />
        <span className="space-y-1">
          <span className="block text-[10px] tracking-[0.28em] text-white/85">Spruce Pine</span>
          <span className="block text-[9px] tracking-[0.18em] text-white/45">North Carolina · USA</span>
          <span className="block text-[9px] tracking-[0.16em] text-trace/80" style={{ fontVariantNumeric: 'tabular-nums' }}>
            {coord}
          </span>
        </span>
      </figcaption>
    </motion.figure>
  );
}
