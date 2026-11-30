import { useEffect, useRef, useState } from 'react';
import type { YouTubeClip } from '../../data/processSteps';

type Props = {
  clip: YouTubeClip;
  /** muted autoplay once at least half of the player is on screen (use for one player per page only) */
  autoplay?: boolean;
  className?: string;
};

const watchUrl = (c: YouTubeClip) => `https://www.youtube.com/watch?v=${c.id}&t=${c.start}s`;

/**
 * The original video, shown through YouTube's own embedded player (privacy-enhanced domain).
 * Follows YouTube's embed rules: nothing is drawn over the player, controls stay visible,
 * autoplay only starts when the player is at least half on screen, and the player is at
 * least 200×200 px. Until it is needed, a light thumbnail stands in for the player.
 */
export default function YouTubeEmbed({ clip, autoplay = false, className = '' }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const [live, setLive] = useState(false);
  const [userStarted, setUserStarted] = useState(false);

  // autoplay players load when half visible
  useEffect(() => {
    if (!autoplay || live) return;
    const el = box.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => e.intersectionRatio >= 0.5 && setLive(true), { threshold: [0.5] });
    io.observe(el);
    return () => io.disconnect();
  }, [autoplay, live]);

  const params = new URLSearchParams({ start: String(clip.start), rel: '0', playsinline: '1' });
  if (clip.end) params.set('end', String(clip.end));
  if (userStarted) params.set('autoplay', '1');
  else if (autoplay) {
    params.set('autoplay', '1');
    params.set('mute', '1');
  }

  return (
    <div ref={box} className={`relative aspect-video min-h-[200px] w-full overflow-hidden bg-black ${className}`}>
      {live ? (
        <iframe
          className="absolute inset-0 h-full w-full"
          src={`https://www.youtube-nocookie.com/embed/${clip.id}?${params}`}
          title={`${clip.title} (${clip.channel}, YouTube)`}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          referrerPolicy="strict-origin-when-cross-origin"
          allowFullScreen
          loading="lazy"
        />
      ) : (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setUserStarted(true);
            setLive(true);
          }}
          className="group absolute inset-0 h-full w-full"
          aria-label={`Play “${clip.title}” by ${clip.channel} on YouTube`}
        >
          <img
            src={`https://i.ytimg.com/vi/${clip.id}/hqdefault.jpg`}
            alt=""
            loading="lazy"
            className="h-full w-full object-cover opacity-80 transition-opacity group-hover:opacity-100"
          />
          <span className="absolute left-1/2 top-1/2 grid h-14 w-20 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-2xl bg-[#FF0033] shadow-lg transition-transform group-hover:scale-105">
            <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden>
              <path d="M8 5v14l11-7z" fill="#fff" />
            </svg>
          </span>
        </button>
      )}
    </div>
  );
}

/** Credit line under every embedded video, linking to the original on YouTube. */
export function VideoCredit({ clip, className = '' }: { clip: YouTubeClip; className?: string }) {
  return (
    <p className={`flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-[10px] uppercase tracking-[0.18em] text-zinc-500 ${className}`}>
      <span>Video · {clip.channel}</span>
      <a
        href={watchUrl(clip)}
        target="_blank"
        rel="noopener noreferrer"
        onClick={(e) => e.stopPropagation()}
        className="text-zinc-300 underline decoration-zinc-600 underline-offset-4 transition-colors hover:text-trace hover:decoration-trace"
      >
        Watch the original on YouTube ↗
      </a>
    </p>
  );
}
