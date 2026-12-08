import { motion, useMotionValueEvent, useScroll, useTransform, type MotionValue } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { kicker } from '../../data/chapters';
import Caption from '../ui/Caption';
import CrossSection from './CrossSection';
import FrameCanvas from './FrameCanvas';

type Step = { kicker: string; title: string; body: string; specs?: { label: string; value: string }[] };

/**
 * Chapter 04 in two parts.
 * Stops 0–3: one continuous 3D film of the EUV machine (Blender, public/litho/machine/f000.webp …).
 * Stops 4–6: one continuous SVG cross-section of the chip.
 * The film ends looking down on one exposed field; the SVG starts on the same field.
 */
const STEPS: Step[] = [
  {
    kicker: kicker('lithography', 'Lithography'),
    title: 'Printing with light.',
    body: 'A GPU’s circuits are not carved. They are printed with light, one layer at a time, by one of the most complex machines ever built.',
    specs: [
      { label: 'Light', value: 'EUV · 13.5 nm' },
      { label: 'Made by', value: 'ASML · Netherlands' },
      { label: 'Precision', value: 'Nanometres' },
    ],
  },
  {
    kicker: 'Step 1 · Light',
    title: 'Light from exploding tin.',
    body: 'Droplets of molten tin are hit by a laser tens of thousands of times a second. Each one flashes into plasma hotter than the surface of the Sun and glows in extreme ultraviolet.',
  },
  {
    kicker: 'Step 2 · Mirrors',
    title: 'Only mirrors can guide it.',
    body: 'This light is swallowed by glass and even by air, so it travels through a vacuum from mirror to mirror. On the way it bounces off the mask: the blueprint of one layer, four times larger than on the chip.',
  },
  {
    kicker: 'Step 3 · Expose',
    title: 'Field by field.',
    body: 'Through an opening at the bottom, the light prints one chip-sized field, the wafer moves on, and the next field is printed, each lined up to within a few nanometres.',
  },
  {
    kicker: 'Step 4 · Develop',
    title: 'Light becomes a pattern.',
    body: 'The wafer is coated with a light-sensitive resist. Where the light hit it, the resist washes away, leaving a stencil of the circuit.',
  },
  {
    kicker: 'Step 5 · Etch & fill',
    title: 'Etched, then filled with copper.',
    body: 'Gases etch trenches through the open stencil, the resist is stripped, copper fills the trenches and the top is polished flat. One layer is done.',
  },
  {
    kicker: 'Step 6 · Repeat',
    title: 'Again. And again.',
    body: 'Transistors at the bottom, a city of copper wiring above. Every new layer goes back through the machine, and a modern GPU is built from dozens of them.',
    specs: [
      { label: 'Transistors', value: 'Tens of billions' },
      { label: 'Layers', value: 'Dozens' },
      { label: 'Next', value: 'Cutting the wafer' },
    ],
  },
];

const N = STEPS.length;
const FILM_STEPS = 4; // stops 0–3 are the 3D film
const PER = 95; // vh of scroll per stop
const LEN = N * PER + 100;
const stopAt = (i: number) => (i + 0.6) / (N + 0.2);
const start = stopAt(0) - 0.6 / (N + 0.2);

// film: 162 frames (Blender frames 38–360, every 2nd). Frame shown at each stop:
const FRAMES = 162;
const ANCHOR = [4, 25, 83, 140]; // wide view · plasma lit · light reached the wafer · fields printing
const FILM_END = stopAt(3) + 0.5 * (stopAt(4) - stopAt(3)); // last frame (top view of one field)
const XF = 0.35 / (N + 0.2) / 2; // half-width of the 3D → SVG cross-fade
const filmUrl = (i: number) => `litho/machine/f${String(i).padStart(3, '0')}.webp`;

/** Chapter 04: lithography. Caption left, picture right. */
export default function LithographySection() {
  const outer = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [armed, setArmed] = useState(false);
  const { scrollYProgress: p } = useScroll({ target: outer, offset: ['start start', 'end end'] });

  // download the film only when the chapter is close
  useEffect(() => {
    const el = outer.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setArmed(true), { rootMargin: '150% 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useMotionValueEvent(p, 'change', (v) => {
    let k = 0;
    for (let i = 0; i < N; i++) if (v >= stopAt(i) - 0.35 / N) k = i;
    setActive((prev) => (prev === k ? prev : k));
  });

  // scroll → film position (0..1), piecewise so every stop lands on its key frame
  const film = useTransform(
    p,
    [start, stopAt(0), stopAt(1), stopAt(2), stopAt(3), FILM_END],
    [0, ANCHOR[0], ANCHOR[1], ANCHOR[2], ANCHOR[3], FRAMES - 1].map((f) => f / (FRAMES - 1)),
    { clamp: true },
  );
  const filmO = useTransform(p, [FILM_END - XF, FILM_END + XF], [1, 0]);
  const svgO = useTransform(p, [FILM_END - XF, FILM_END + XF], [0, 1]);
  // scroll → SVG story position 0..3
  const s = useTransform(p, [FILM_END - XF, stopAt(4), stopAt(5), stopAt(6)], [0, 1, 2, 3], { clamp: true });

  return (
    <div ref={outer} className="relative" style={{ height: `${LEN}vh` }}>
      {STEPS.map((_, i) => (
        <div
          key={i}
          id={i === 0 ? 'lithography' : undefined}
          data-snap
          data-guide="litho"
          aria-hidden
          className="pointer-events-none absolute left-0 h-px w-px"
          style={{ top: `${stopAt(i) * (LEN - 100)}vh` }}
        />
      ))}
      <div data-guide="litho" aria-hidden className="pointer-events-none absolute left-0 h-px w-px" style={{ top: `${LEN - 100}vh` }} />

      <div className="sticky top-0 flex h-screen items-center overflow-hidden">
        <div className="tech-grid pointer-events-none absolute inset-0 opacity-20 [mask-image:radial-gradient(60%_60%_at_65%_50%,#000,transparent)]" />
        <div className="relative mx-auto grid w-full max-w-6xl items-center gap-10 px-6 lg:grid-cols-[minmax(0,340px)_1fr] lg:gap-12 lg:pr-20">
          <div className="relative min-h-[300px]">
            {STEPS.map((st, i) => (
              <div key={i} className={`${i === 0 ? 'relative' : 'absolute inset-0'} ${i === active ? '' : 'pointer-events-none'}`}>
                <Caption show={i === active} kicker={st.kicker} title={st.title} body={st.body} specs={st.specs} />
              </div>
            ))}
            {/* step progress: the two parts of the chapter */}
            <ol className="mt-8 flex items-center gap-1.5" aria-hidden>
              {STEPS.map((_, i) => (
                <li
                  key={i}
                  className={`h-[3px] rounded-full transition-colors duration-500 ${i === FILM_STEPS ? 'ml-3' : ''} ${i < FILM_STEPS ? 'w-6' : 'w-4'} ${i <= active ? (i < FILM_STEPS ? 'bg-trace' : 'bg-molten') : 'bg-white/10'}`}
                />
              ))}
            </ol>
          </div>

          <div className="relative aspect-[16/9] w-full">
            <Film film={film} opacity={filmO} armed={armed} />
            <motion.div className="absolute inset-0" style={{ opacity: svgO }} aria-hidden={active < FILM_STEPS}>
              <CrossSection s={s} />
            </motion.div>
          </div>
        </div>
      </div>
    </div>
  );
}

function Film({ film, opacity, armed }: { film: MotionValue<number>; opacity: MotionValue<number>; armed: boolean }) {
  return (
    <motion.div className="absolute inset-0 overflow-hidden rounded-xl bg-ink" style={{ opacity }}>
      {/* while frames load: a dark placeholder with the machine’s violet glow */}
      <div className="absolute inset-0 bg-[radial-gradient(60%_60%_at_60%_55%,rgba(139,92,246,0.18),transparent)]" />
      <FrameCanvas
        count={FRAMES}
        url={filmUrl}
        t={film}
        armed={armed}
        label="Inside an EUV lithography machine: tin plasma makes the light, mirrors guide it through the mask and down onto the wafer, which is printed field by field"
        className="absolute inset-0 h-full w-full object-cover [mask-image:radial-gradient(90%_90%_at_50%_50%,#000_70%,transparent)]"
      />
    </motion.div>
  );
}
