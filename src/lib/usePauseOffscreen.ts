import { useEffect, type RefObject } from 'react';

/** Plays a muted looping video only while it is on screen, so hidden videos don't keep decoding. */
export function usePauseOffscreen(ref: RefObject<HTMLVideoElement | null>) {
  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) v.play().catch(() => {});
        else v.pause();
      },
      { rootMargin: '200px 0px' },
    );
    io.observe(v);
    return () => io.disconnect();
  }, [ref]);
}
