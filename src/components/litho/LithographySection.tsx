import { motion, useMotionValueEvent, useScroll, useTransform, type MotionValue } from 'framer-motion';
import { useEffect, useRef, useState, type ComponentType } from 'react';
import { kicker } from '../../data/chapters';
import Caption from '../ui/Caption';
import FrameCanvas from './FrameCanvas';
import { Develop, EtchMetal, Exposure, Mask, Mirrors, PlasmaFallback, SpinCoat, StackFallback, WaferIntro } from './LithoVisuals';

type Step = {
  kicker: string;
  title: string;
  body: string;
  specs?: { label: string; value: string }[];
  Visual?: ComponentType<{ t: MotionValue<number> }>;
  film?: { dir: string; count: number; Fallback: ComponentType; label: string };
};

// Blender renders: public/litho/<dir>/f000.webp …
const STEPS: Step[] = [
  {
    kicker: kicker('lithography', 'Lithography'),
    title: 'Printing with light.',
    body: 'A GPU’s circuits are not carved. They are printed with light, one layer at a time, onto the mirror-flat wafer.',
    specs: [
      { label: 'Light', value: 'EUV · 13.5 nm' },
      { label: 'Layers', value: 'Dozens' },
      { label: 'Precision', value: 'Nanometres' },
    ],
    Visual: WaferIntro,
  },
  { kicker: 'Step 1 · Coat', title: 'A film thinner than a soap bubble.', body: 'The wafer spins at thousands of turns a minute while a drop of light-sensitive resist spreads into a perfectly even film.', Visual: SpinCoat },
  { kicker: 'Step 2 · Mask', title: 'The blueprint, four times larger.', body: 'Every layer of the chip has its own mask. Its pattern is four times larger than on the chip, and the machine shrinks it down.', Visual: Mask },
  {
    kicker: 'Step 3 · Light',
    title: 'Light from exploding tin.',
    body: 'Droplets of molten tin are hit by a laser tens of thousands of times a second. Each one flashes into plasma hotter than the surface of the Sun and glows in extreme ultraviolet.',
    film: { dir: 'euv', count: 72, Fallback: PlasmaFallback, label: 'A laser flattens a droplet of tin, then turns it into a glowing plasma' },
  },
  { kicker: 'Step 4 · Mirrors', title: 'Only mirrors can guide it.', body: 'This light is swallowed by glass and even by air. So it travels through a vacuum, bounced from mirror to mirror, and grows weaker at every bounce.', Visual: Mirrors },
  { kicker: 'Step 5 · Expose', title: 'Field by field.', body: 'The scanner prints one chip-sized field, moves on and prints the next, lining each one up to within a few nanometres.', Visual: Exposure },
  { kicker: 'Step 6 · Develop', title: 'Light becomes a pattern.', body: 'Where the light hit, the resist washes away. What remains is a stencil of the circuit.', Visual: Develop },
  { kicker: 'Step 7 · Etch & fill', title: 'Etched, then filled with copper.', body: 'Gases etch the open surface, metal fills the trenches, and the leftover resist is stripped away. One layer is done.', Visual: EtchMetal },
  {
    kicker: 'Step 8 · Repeat',
    title: 'Again. And again.',
    body: 'Transistors at the bottom, a city of copper wiring above. A modern GPU is built from dozens of these layers.',
    specs: [
      { label: 'Transistors', value: 'Tens of billions' },
      { label: 'Layers', value: 'Dozens' },
      { label: 'Next', value: 'Cutting the wafer' },
    ],
    film: { dir: 'stack', count: 72, Fallback: StackFallback, label: 'The layers of a chip separate and float upwards, showing transistors below and copper wiring above' },
  },
];

const N = STEPS.length;
const PER = 90; // vh of scroll per step
const LEN = N * PER + 100;
// stop i sits in the middle of its stretch; the move into step i plays between stop i-1 and stop i
const stopAt = (i: number) => (i + 0.6) / (N + 0.2);
const frameUrl = (dir: string) => (i: number) => `litho/${dir}/f${String(i).padStart(3, '0')}.webp`;

/** Chapter 04: lithography, told in nine scroll stops. Caption left, illustration right. */
export default function LithographySection() {
  const outer = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [armed, setArmed] = useState(false);
  const { scrollYProgress: p } = useScroll({ target: outer, offset: ['start start', 'end end'] });

  // download the rendered films only when the chapter is close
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
        <div className="relative mx-auto grid w-full max-w-6xl items-center gap-10 px-6 lg:grid-cols-[minmax(0,384px)_1fr] lg:gap-14">
          <div className="relative min-h-[300px]">
            {STEPS.map((s, i) => (
              <div key={i} className={`${i === 0 ? 'relative' : 'absolute inset-0'} ${i === active ? '' : 'pointer-events-none'}`}>
                <Caption show={i === active} kicker={s.kicker} title={s.title} body={s.body} specs={s.specs} />
              </div>
            ))}
            {/* step progress, PCB-style */}
            <ol className="mt-8 flex gap-1.5" aria-hidden>
              {STEPS.map((_, i) => (
                <li key={i} className={`h-[3px] w-6 rounded-full transition-colors duration-500 ${i <= active ? 'bg-trace' : 'bg-white/10'}`} />
              ))}
            </ol>
          </div>

          <div className="relative aspect-[3/2] w-full">
            {STEPS.map((s, i) => (
              <StepVisual key={i} i={i} step={s} p={p} on={i === active} armed={armed} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function StepVisual({ i, step, p, on, armed }: { i: number; step: Step; p: MotionValue<number>; on: boolean; armed: boolean }) {
  const from = i === 0 ? stopAt(0) - 0.6 / (N + 0.2) : stopAt(i - 1);
  const t = useTransform(p, [from, stopAt(i)], [0, 1], { clamp: true });
  const { Visual, film } = step;
  return (
    <motion.div
      className="absolute inset-0"
      initial={false}
      animate={{ opacity: on ? 1 : 0, scale: on ? 1 : 0.97 }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      aria-hidden={!on}
    >
      {Visual && <Visual t={t} />}
      {film && (
        <>
          <div className="absolute inset-0">
            <film.Fallback />
          </div>
          <FrameCanvas
            count={film.count}
            url={frameUrl(film.dir)}
            t={t}
            armed={armed}
            label={film.label}
            className="absolute inset-0 h-full w-full rounded-xl object-cover [mask-image:radial-gradient(75%_75%_at_50%_50%,#000_55%,transparent)]"
          />
        </>
      )}
    </motion.div>
  );
}
