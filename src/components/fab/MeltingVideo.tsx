import { motion, useScroll, useTransform } from 'framer-motion';
import { useRef } from 'react';
import type { MeltingIntro } from '../../data/processSteps';
import Caption from '../ui/Caption';
import YouTubeEmbed, { VideoCredit } from '../ui/YouTubeEmbed';
import { YOUTUBE_MODE } from '../../data/chapters';
import MeltingStock from './MeltingStock';

type Props = { intro: MeltingIntro };

/**
 * Smelting chapter: caption on the left, the original ABC Science film on the right in
 * YouTube's own player (nothing drawn over it). A molten glow sits behind the player
 * and a molten trace leaves the bottom edge into the wafer line.
 */
function MeltingYouTube({ intro }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });
  const rise = useTransform(scrollYProgress, [0.2, 0.5, 0.8, 1], [60, 0, 0, -40]);
  const fade = useTransform(scrollYProgress, [0.2, 0.42, 0.8, 0.95], [0, 1, 1, 0.2]);
  const glow = useTransform(scrollYProgress, [0.2, 0.5, 0.9], [0.2, 1, 0.4]);
  const stub = useTransform(scrollYProgress, [0.45, 0.62], [0, 1]);

  return (
    <div ref={ref} id="smelting" data-snap data-guide="intro route" className="relative flex h-screen min-h-[640px] w-full items-center overflow-hidden">
      {/* furnace glow behind the player */}
      <motion.div
        aria-hidden
        style={{ opacity: glow }}
        className="pointer-events-none absolute right-[-10%] top-1/2 h-[90vh] w-[70vw] -translate-y-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(249,115,22,0.28),rgba(249,115,22,0.06)_60%,transparent)] blur-2xl"
      />
      <div className="tech-grid pointer-events-none absolute inset-0 opacity-30 [mask-image:radial-gradient(60%_60%_at_60%_50%,#000,transparent)]" />

      <motion.div style={{ y: rise, opacity: fade }} className="relative mx-auto grid w-full max-w-6xl items-center gap-10 px-6 lg:grid-cols-[minmax(0,384px)_1fr] lg:gap-14">
        <Caption tone="molten" kicker={intro.kicker} title={intro.title} body={intro.body} specs={intro.specs} />

        <div>
          {/* frame sits around the player, never over it */}
          <div className="rounded-2xl border border-molten/25 p-1.5 shadow-[0_40px_120px_-40px_rgba(249,115,22,0.55)]">
            <YouTubeEmbed clip={intro.clip} autoplay className="rounded-xl" />
          </div>
          <VideoCredit clip={intro.clip} className="mt-3" />
        </div>
      </motion.div>

      {/* the molten trace starts here */}
      <motion.div
        aria-hidden
        style={{ scaleY: stub, transformOrigin: 'top' }}
        className="absolute bottom-0 left-1/2 h-[10vh] w-[2px] -translate-x-1/2 bg-gradient-to-b from-molten/0 to-molten shadow-[0_0_16px_rgba(249,115,22,0.9)]"
      />
    </div>
  );
}

/** Stock footage, full-screen (default) or the original film in YouTube's player (?yt). */
export default function MeltingVideo(props: Props) {
  return YOUTUBE_MODE ? <MeltingYouTube {...props} /> : <MeltingStock {...props} />;
}
