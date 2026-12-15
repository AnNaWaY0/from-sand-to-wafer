import type { FabStep } from '../../data/processSteps';
import { YOUTUBE_MODE } from '../../data/chapters';
import YouTubeEmbed, { VideoCredit } from '../ui/YouTubeEmbed';

type Props = { step: FabStep; onOpen: () => void };

/**
 * Large glass preview shown beside the trace while the camera rests on a via pad.
 * The original video plays in YouTube's own player (click to play); the text area
 * and the Map button open a large map of where this stage happens.
 */
export default function StagePreviewCard({ step, onOpen }: Props) {
  return (
    <div className="group relative w-full overflow-hidden rounded-2xl border border-[rgba(56,189,248,0.3)] bg-zinc-950/95 text-left shadow-[0_30px_90px_-30px_rgba(56,189,248,0.35)] transition-[border-color,box-shadow] duration-300 hover:border-trace hover:shadow-[0_0_0_1px_rgba(56,189,248,0.6),0_30px_120px_-20px_rgba(56,189,248,0.6)]">
      {/* header above the player, so nothing covers it */}
      <div className="flex items-center justify-between px-4 py-3">
        <span className="rounded border border-trace/40 bg-ink/70 px-2 py-0.5 font-mono text-[11px] tracking-[0.2em] text-trace">
          STAGE {String(step.index).padStart(2, '0')}
        </span>
        <button
          type="button"
          onClick={onOpen}
          className="flex items-center gap-2 rounded-full border border-white/15 bg-ink/70 px-3 py-1 font-mono text-[11px] uppercase tracking-[0.16em] text-zinc-300 transition-colors duration-300 hover:border-trace hover:bg-trace hover:text-ink group-hover:border-trace/70 focus-visible:border-trace focus-visible:outline-none"
        >
          <svg width="10" height="12" viewBox="0 0 10 12" fill="none" aria-hidden>
            <path d="M5 11s4-3.6 4-6.5A4 4 0 0 0 1 4.5C1 7.4 5 11 5 11Z" stroke="currentColor" strokeWidth="1.2" />
            <circle cx="5" cy="4.6" r="1.3" fill="currentColor" />
          </svg>
          Map
        </button>
      </div>

      {YOUTUBE_MODE ? (
        <YouTubeEmbed clip={step.clip} />
      ) : (
        <button type="button" onClick={onOpen} className="block aspect-video w-full overflow-hidden bg-black" aria-label={`Map of stage ${step.index}: where ${step.title.toLowerCase()} happens`}>
          <video className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" src={step.stock.src} poster={step.stock.poster} autoPlay loop muted playsInline />
        </button>
      )}

      <button
        type="button"
        onClick={onOpen}
        aria-label={`Map of stage ${step.index}: where ${step.title.toLowerCase()} happens`}
        className="block w-full space-y-3 p-6 text-left focus-visible:outline-none md:p-7"
      >
        {YOUTUBE_MODE && <VideoCredit clip={step.clip} />}
        <h3 className="font-display text-2xl font-semibold text-white md:text-3xl">{step.title}</h3>
        <p className="flex items-center gap-2 font-mono text-xs text-zinc-400">
          <svg width="10" height="12" viewBox="0 0 10 12" fill="none" aria-hidden>
            <path d="M5 11s4-3.6 4-6.5A4 4 0 0 0 1 4.5C1 7.4 5 11 5 11Z" stroke="#38BDF8" strokeWidth="1.2" />
            <circle cx="5" cy="4.6" r="1.3" fill="#38BDF8" />
          </svg>
          {step.location}
        </p>
        <p className="text-[15px] leading-relaxed text-zinc-300">{step.description[0]}</p>
        {/* the same three facts on every card, each centred in its own column */}
        <dl className="grid grid-cols-3 divide-x divide-white/10 border-t border-white/10 pt-4 text-center">
          {step.facts.map((f) => (
            <div key={f.label} className="px-2">
              <dt className="font-mono text-[10px] uppercase tracking-widest text-zinc-500">{f.label}</dt>
              <dd className="mt-1.5 font-mono text-[13px] text-white" style={{ fontVariantNumeric: 'tabular-nums' }}>{f.value}</dd>
            </div>
          ))}
        </dl>
      </button>
    </div>
  );
}
