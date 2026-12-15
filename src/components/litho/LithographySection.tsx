import { motion, useMotionValueEvent, useScroll, useTransform, type MotionValue } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import Caption from '../ui/Caption';
import CrossSection from './CrossSection';
import FrameCanvas from './FrameCanvas';
import MirrorGuide from './MirrorGuide';
import ProcessStrip, { StatusLine } from './ProcessStrip';

type Step = { kicker: string; title: string; body: string; specs?: { label: string; value: string }[] };

/**
 * Chapter 04 in two parts.
 * Stops 0–2: one continuous 3D film of the EUV machine (Blender, public/litho/machine/f000.webp …).
 * Stops 3–5: one continuous SVG cross-section of the chip.
 * The film ends looking down on one exposed field; the SVG starts on the same field.
 */
const STEPS: Step[] = [
  {
    kicker: 'Step 1 · Light',
    title: 'Light from exploding tin.',
    body: 'Droplets of molten tin are hit by a laser tens of thousands of times a second. Each one flashes into plasma hotter than the surface of the Sun and glows in extreme ultraviolet.',
    specs: [
      { label: 'Light', value: 'EUV · 13.5 nm' },
      { label: 'Made by', value: 'ASML · Netherlands' },
      { label: 'Precision', value: 'Nanometres' },
    ],
  },
  {
    kicker: 'Step 2 · Mirrors',
    title: 'Mirror to mirror.',
    body: 'Glass and even air swallow this light, so it travels through a vacuum, bounced from mirror to mirror. At the top it reflects off the mask, the blueprint of one layer. More mirrors then shrink that picture four times and aim it at the wafer.',
  },
  {
    kicker: 'Step 3 · Expose',
    title: 'Field by field.',
    body: 'Through an opening at the bottom, the light prints one chip-sized field. The wafer moves on and the next field is printed, then the next, until the whole wafer is covered, each field lined up to within a few nanometres.',
  },
  {
    kicker: 'Step 4 · Develop',
    title: 'Light becomes a pattern.',
    body: 'Before printing, the wafer was coated with a thin light-sensitive film, the resist. Wherever the EUV light touched it, the resist changed. Now a liquid developer washes exactly those spots away. What remains is a stencil: the pattern of one layer of the circuit, ready to be cut into the wafer.',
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
const FILM_STEPS = 3; // stops 0–2 are the 3D film
const PER = 95; // vh of scroll per stop
const SPAN = N + 0.4; // the entry takes the first stop-length, a short exit the rest
const LEN = SPAN * PER + 100;
const stopAt = (i: number) => (i + 1) / SPAN;

// film: 162 frames (Blender frames 38–360, every 2nd). Frame shown at each stop:
const FRAMES = 162;
const ANCHOR = [25, 83, 116]; // plasma lit · light reached the wafer · at the wafer, printing begins
// stop 2 → 3 plays by itself: the fields are printed one after another (frames 116–161),
// the film turns into the cross-section and the resist is developed
const AUTO_STOP = 2;
const FILM_END = stopAt(2) + 0.45 * (stopAt(3) - stopAt(2)); // the film is over: the SVG takes the whole stage
const XF = 0.16 / SPAN; // the 3D → SVG cross-fade, ending at FILM_END
// last film frame shown: the wafer with its printed fields (later frames dive into one field).
// TODO (Blender): end the film looking straight down on the whole wafer, to match the SVG start.
const END_FRAME = 152;
// seconds one gesture takes to play into each stop (the film needs time to be seen)
const GLIDE = [3.4, 3.2, 3.8, 11, 4.8, 3.6];
const filmUrl = (i: number) => `litho/machine/f${String(i).padStart(3, '0')}.webp`;

/**
 * Chapter 04: lithography, full screen.
 * As the chapter scrolls in, the film rises as a rounded window, then opens to the whole
 * screen while the chapter title fades; the captions sit over the picture on the left.
 */
export default function LithographySection() {
  const outer = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(-1);
  const [armed, setArmed] = useState(false);
  const { scrollYProgress: p } = useScroll({ target: outer, offset: ['start start', 'end end'] });
  const { scrollYProgress: q } = useScroll({ target: outer, offset: ['start end', 'start start'] });

  // download the film only when the chapter is close
  useEffect(() => {
    const el = outer.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setArmed(true), { rootMargin: '150% 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useMotionValueEvent(p, 'change', (v) => {
    let k = -1;
    if (v >= stopAt(0) * 0.6) k = 0;
    for (let i = 1; i < N; i++) if (v >= (i === FILM_STEPS ? FILM_END - XF : stopAt(i - 1) + 0.12 / SPAN)) k = i;
    setActive((prev) => (prev === k ? prev : k));
  });

  // entry: a rounded window rising from the previous chapter (q), opening to full screen (p)
  const open = useTransform(p, [0, stopAt(0) * 0.85], [0, 1], { clamp: true });
  const inset = useTransform([q, open] as MotionValue<number>[], ([a, b]: number[]) => {
    const k = (1 - b) * (0.6 + 0.4 * (1 - a));
    return `inset(${(9 * k).toFixed(2)}% ${(16 * k).toFixed(2)}% ${(9 * k).toFixed(2)}% ${(16 * k).toFixed(2)}% round ${(28 * k).toFixed(1)}px)`;
  });
  const stageO = useTransform(q, [0.2, 0.75], [0, 1]);
  const stageY = useTransform(q, [0.2, 1], [80, 0]);
  const titleO = useTransform(p, [0, stopAt(0) * 0.35, stopAt(0) * 0.7], [1, 1, 0]);
  const titleQ = useTransform(q, [0.45, 0.9], [0, 1]);
  const titleOpacity = useTransform([titleO, titleQ] as MotionValue<number>[], ([a, b]: number[]) => a * b);
  const exitO = useTransform(p, [stopAt(N - 1) + 0.15 / SPAN, 1], [1, 0.07]);
  const capExitO = useTransform(p, [stopAt(N - 1) + 0.12 / SPAN, stopAt(N - 1) + 0.3 / SPAN], [1, 0]);
  // end of the story so far: the next chapter is named, so the page never just goes dark
  const endO = useTransform(p, [stopAt(N - 1) + 0.25 / SPAN, 1], [0, 1]);
  const endY = useTransform(p, [stopAt(N - 1) + 0.25 / SPAN, 1], [24, 0]);

  // scroll → film position (0..1), piecewise so every stop lands on its key frame
  const film = useTransform(
    p,
    [0, stopAt(0), stopAt(1), stopAt(2), FILM_END],
    [0, ANCHOR[0], ANCHOR[1], ANCHOR[2], END_FRAME].map((f) => f / (FRAMES - 1)),
    { clamp: true },
  );
  const filmO = useTransform(p, [FILM_END - XF, FILM_END], [1, 0]);
  const svgO = useTransform(p, [FILM_END - XF, FILM_END], [0, 1]);
  // scroll → SVG story position 0..3
  const s = useTransform(p, [FILM_END, stopAt(3), stopAt(4), stopAt(5)], [0, 1, 2, 3], { clamp: true });

  return (
    <div ref={outer} className="relative" style={{ height: `${LEN}vh` }}>
      {/* chapter start: the magnetic scroll lands here, the next gesture plays the entry */}
      <div data-snap data-guide="bridge litho" data-guide-duration={1.8} aria-hidden className="pointer-events-none absolute left-0 top-0 h-px w-px" />
      {STEPS.map((_, i) => (
        <div
          key={i}
          id={i === 0 ? 'lithography' : undefined}
          data-snap
          data-guide="litho"
          data-guide-duration={GLIDE[i]}
          data-guide-auto={i === AUTO_STOP ? 1200 : undefined}
          aria-hidden
          className="pointer-events-none absolute left-0 h-px w-px"
          style={{ top: `${stopAt(i) * (LEN - 100)}vh` }}
        />
      ))}
      <div data-guide="litho" aria-hidden className="pointer-events-none absolute left-0 h-px w-px" style={{ top: `${LEN - 100}vh` }} />

      <div className="sticky top-0 h-screen overflow-hidden">
        {/* the stage: film, then the SVG cross-section, under cinematic vignettes */}
        <motion.div className="absolute inset-0 bg-ink" style={{ clipPath: inset, opacity: stageO, y: stageY }}>
          <motion.div className="absolute inset-0" style={{ opacity: exitO }}>
            <Film film={film} opacity={filmO} armed={armed} />
            <motion.div className="absolute inset-0" style={{ opacity: svgO }} aria-hidden={active < FILM_STEPS}>
              <div className="tech-grid pointer-events-none absolute inset-0 opacity-25 [mask-image:radial-gradient(70%_70%_at_62%_50%,#000,transparent)]" />
              <div className="absolute bottom-[8%] left-[calc(11vw+380px)] right-[220px] top-[10%] flex flex-col justify-center max-lg:inset-x-4 max-lg:bottom-[4%] max-lg:top-[46%]">
                <div className="shrink-0">
                  <StatusLine s={s} />
                </div>
                <div className="mx-auto my-2 w-[min(100%,calc((82vh-200px)*1.6))] max-lg:w-[min(100%,calc((50vh-170px)*1.6))]">
                  <CrossSection s={s} />
                </div>
                <div className="shrink-0">
                  <ProcessStrip s={s} />
                </div>
              </div>
            </motion.div>
          </motion.div>
          {/* vignettes: dark edges, and a darker left side so the captions read */}
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(120%_95%_at_58%_50%,transparent_55%,rgba(9,9,11,0.9)_100%)]" />
          <motion.div
            style={{ opacity: filmO }}
            className="pointer-events-none absolute inset-0 bg-[linear-gradient(90deg,rgba(9,9,11,0.88)_0%,rgba(9,9,11,0.62)_26%,rgba(9,9,11,0)_52%)] max-lg:bg-[linear-gradient(0deg,rgba(9,9,11,0)_40%,rgba(9,9,11,0.85)_75%)]"
          />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-ink to-transparent" />
        </motion.div>

        {/* chapter title over the opening window */}
        <motion.div className="pointer-events-none absolute inset-0 grid place-items-center text-center" style={{ opacity: titleOpacity }} aria-hidden>
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.4em] text-trace">Chapter 04</p>
            <p className="mt-4 font-display text-5xl font-medium tracking-[-0.03em] text-white drop-shadow-[0_4px_30px_rgba(0,0,0,0.8)] md:text-7xl">Lithography</p>
          </div>
        </motion.div>

        {/* the end of the published story */}
        <motion.div className="pointer-events-none absolute inset-0 z-10 grid place-items-center bg-[radial-gradient(60%_55%_at_50%_50%,rgba(9,9,11,0.97),rgba(9,9,11,0.85)_60%,rgba(9,9,11,0.6))] px-6 text-center" style={{ opacity: endO, y: endY }}>
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.35em] text-molten">Next · Chapter 05</p>
            <p className="mt-4 font-display text-4xl font-medium tracking-[-0.02em] text-white md:text-6xl">Cutting the wafer.</p>
            <p className="mx-auto mt-4 max-w-md text-[15px] leading-relaxed text-zinc-400">
              The finished wafer is sawn into hundreds of chips, each tested and packaged. This chapter is in the making.
            </p>
          </div>
        </motion.div>

        {/* captions over the picture */}
        <motion.div style={{ opacity: capExitO }} className="absolute left-[6vw] top-1/2 w-[min(380px,86vw)] -translate-y-1/2 max-lg:top-[12%] max-lg:translate-y-0">
          <div className="relative min-h-[280px]">
            {STEPS.map((st, i) => (
              <div key={i} className={`${i === 0 ? 'relative' : 'absolute inset-0'} ${i === active ? '' : 'pointer-events-none'}`}>
                <Caption show={i === active} kicker={st.kicker} title={st.title} body={st.body} specs={st.specs} />
              </div>
            ))}
          </div>
          {/* step progress: the two parts of the chapter */}
          <ol className={`mt-8 flex items-center gap-1.5 transition-opacity duration-500 ${active < 0 ? 'opacity-0' : ''}`} aria-hidden>
            {STEPS.map((_, i) => (
              <li
                key={i}
                className={`h-[3px] rounded-full transition-colors duration-500 ${i === FILM_STEPS ? 'ml-3' : ''} ${i < FILM_STEPS ? 'w-6' : 'w-4'} ${i <= active ? (i < FILM_STEPS ? 'bg-trace' : 'bg-molten') : 'bg-white/15'}`}
              />
            ))}
          </ol>
        </motion.div>
      </div>
    </div>
  );
}

function Film({ film, opacity, armed }: { film: MotionValue<number>; opacity: MotionValue<number>; armed: boolean }) {
  // at the mirrors stop the picture slides right, so the mirrors are clear of the captions
  const f = (k: number) => k / (FRAMES - 1);
  const x = useTransform(film, [f(66), f(80), f(87), f(100)], ['0vw', '12vw', '12vw', '0vw']);
  return (
    <motion.div className="absolute inset-0 overflow-hidden bg-ink" style={{ opacity }}>
      {/* while frames load: a dark placeholder with the machine’s violet glow */}
      <div className="absolute inset-0 bg-[radial-gradient(60%_60%_at_60%_55%,rgba(139,92,246,0.18),transparent)]" />
      <motion.div className="absolute inset-0 [mask-image:linear-gradient(90deg,transparent,#000_9%)] max-lg:!translate-x-0" style={{ x }}>
        <FrameCanvas
          count={FRAMES}
          url={filmUrl}
          t={film}
          armed={armed}
          label="Inside an EUV lithography machine: tin plasma makes the light, mirrors guide it through the mask and down onto the wafer, which is printed field by field"
          className="absolute inset-0 h-full w-full object-cover [filter:brightness(0.88)_contrast(1.05)]"
        />
        <MirrorGuide film={film} frames={FRAMES} />
      </motion.div>
    </motion.div>
  );
}
