import { useMotionValueEvent, type MotionValue } from 'framer-motion';
import { useEffect, useRef } from 'react';

type Props = { count: number; url: (i: number) => string; t: MotionValue<number>; armed: boolean; className?: string; label: string };

/**
 * Scroll-scrubbed image sequence (Blender render).
 * The frames are small (≈18 KB), so once the section is near every frame is loaded as an
 * <img> and pre-decoded. Drawing is then synchronous: each animation frame paints exactly
 * the frame the scroll asks for, so the film never sticks on an old picture. A frame that
 * has not arrived yet is replaced by the closest one that has.
 */
export default function FrameCanvas({ count, url, t, armed, className, label }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const imgs = useRef<(HTMLImageElement | null)[]>([]);
  const ready = useRef<boolean[]>([]);
  const want = useRef(0); // fractional frame position
  const drawn = useRef(-1);
  const raf = useRef(0);

  const pick = (i: number) => {
    if (ready.current[i]) return i;
    for (let d = 1; d < count; d++) {
      if (ready.current[i - d]) return i - d;
      if (ready.current[i + d]) return i + d;
    }
    return -1;
  };

  // when the film plays slowly, the next frame is blended in, so motion stays smooth
  const paint = () => {
    raf.current = 0;
    const c = canvas.current;
    const f = want.current;
    const a = Math.floor(f);
    const frac = f - a;
    const k = pick(a);
    if (!c || k < 0) return;
    const b = k === a && frac > 0.04 && ready.current[a + 1] ? a + 1 : -1;
    const key = b < 0 ? k : a + Math.round(frac * 16) / 16;
    if (key === drawn.current) return;
    const img = imgs.current[k]!;
    if (c.width !== img.naturalWidth) {
      c.width = img.naturalWidth;
      c.height = img.naturalHeight;
    }
    const ctx = c.getContext('2d', { alpha: false });
    if (!ctx) return;
    ctx.globalAlpha = 1;
    ctx.drawImage(img, 0, 0, c.width, c.height);
    if (b >= 0) {
      ctx.globalAlpha = frac;
      ctx.drawImage(imgs.current[b]!, 0, 0, c.width, c.height);
      ctx.globalAlpha = 1;
    }
    drawn.current = key;
    c.dataset.frame = String(Math.round(f));
  };
  const request = () => {
    if (!raf.current) raf.current = requestAnimationFrame(paint);
  };

  useEffect(() => {
    if (!armed) return;
    let alive = true;
    want.current = Math.max(0, Math.min(count - 1, t.get() * (count - 1)));
    imgs.current = new Array(count).fill(null);
    ready.current = new Array(count).fill(false);
    // coarse-to-fine order, so the whole film is roughly playable early
    const order: number[] = [];
    const seen = new Set<number>();
    for (const step of [16, 8, 4, 2, 1]) {
      for (let i = 0; i < count; i += step) {
        if (!seen.has(i)) {
          seen.add(i);
          order.push(i);
        }
      }
    }
    let k = 0;
    const next = () => {
      if (!alive || k >= order.length) return;
      const i = order[k++];
      const img = new Image();
      img.decoding = 'async';
      img.src = url(i);
      imgs.current[i] = img;
      img
        .decode()
        .then(() => {
          if (!alive) return;
          ready.current[i] = true;
          // repaint if this frame matches the scroll better than what is on screen
          if (drawn.current < 0 || Math.abs(i - want.current) <= Math.abs(drawn.current - want.current) + 1) request();
        })
        .catch(() => undefined)
        .finally(next);
    };
    for (let c = 0; c < 6; c++) next();
    return () => {
      alive = false;
      cancelAnimationFrame(raf.current);
      raf.current = 0;
    };
  }, [armed]); // eslint-disable-line react-hooks/exhaustive-deps

  useMotionValueEvent(t, 'change', (v) => {
    const k = Math.max(0, Math.min(count - 1, v * (count - 1)));
    if (Math.abs(k - want.current) < 0.02) return;
    want.current = k;
    request();
  });

  return <canvas ref={canvas} width={960} height={540} className={className} role="img" aria-label={label} />;
}
