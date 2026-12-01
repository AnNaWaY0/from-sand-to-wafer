import { useMotionValueEvent, type MotionValue } from 'framer-motion';
import { useEffect, useRef } from 'react';
import { FrameStore } from '../../lib/frameStore';

type Props = { count: number; url: (i: number) => string; t: MotionValue<number>; armed: boolean; className?: string; label: string };

/**
 * Scroll-scrubbed image sequence (Blender render). Frames start downloading only once
 * `armed` (the section is near), and only the frames around the playhead are decoded.
 */
export default function FrameCanvas({ count, url, t, armed, className, label }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const store = useRef<FrameStore | null>(null);
  const want = useRef(0);
  const drawn = useRef(-1);
  const raf = useRef(0);

  const paint = () => {
    raf.current = 0;
    const st = store.current;
    const c = canvas.current;
    if (!st || !c) return;
    const hit = st.nearest(want.current);
    if (!hit || hit.index === drawn.current) return;
    if (c.width !== hit.bmp.width) {
      c.width = hit.bmp.width;
      c.height = hit.bmp.height;
    }
    c.getContext('2d', { alpha: false })?.drawImage(hit.bmp, 0, 0);
    drawn.current = hit.index;
  };
  const request = () => {
    if (!raf.current) raf.current = requestAnimationFrame(paint);
  };

  useEffect(() => {
    if (!armed || store.current) return;
    const st = new FrameStore(count, url);
    store.current = st;
    st.onReady = (i) => {
      if (Math.abs(i - want.current) < 8) request();
    };
    st.focus(0, 1);
    st.load(Array.from({ length: count }, (_, i) => i), 4);
    return () => {
      cancelAnimationFrame(raf.current);
      st.dispose();
      store.current = null;
    };
  }, [armed]); // eslint-disable-line react-hooks/exhaustive-deps

  useMotionValueEvent(t, 'change', (v) => {
    const k = Math.max(0, Math.min(count - 1, Math.round(v * (count - 1))));
    if (k === want.current) return;
    const dir = k > want.current ? 1 : -1;
    want.current = k;
    store.current?.focus(k, dir);
    request();
  });

  return <canvas ref={canvas} width={960} height={540} className={className} role="img" aria-label={label} />;
}
