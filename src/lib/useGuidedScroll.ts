import { animate } from 'framer-motion';
import { useEffect } from 'react';

type Stop = { t: number; d?: number; auto?: number };

declare global {
  interface Window {
    __guidedScroll?: boolean;
  }
  interface WindowEventMap {
    'guide:cancel': Event;
  }
}

const DOWN_KEYS = ['ArrowDown', 'PageDown', ' ', 'Spacebar'];
const UP_KEYS = ['ArrowUp', 'PageUp', 'Home'];

/** stops of every guided zone, measured from the [data-guide] markers */
export function guideZones() {
  const y0 = window.scrollY;
  const map = new Map<string, Stop[]>();
  document.querySelectorAll<HTMLElement>('[data-guide]').forEach((el) => {
    const t = Math.round(el.getBoundingClientRect().top + y0);
    const d = Number(el.dataset.guideDuration);
    const auto = Number(el.dataset.guideAuto); // ms: after landing here, play on to the next stop by itself
    // an element can end one zone and start the next: data-guide="intro route"
    for (const z of el.dataset.guide!.split(/\s+/)) {
      map.set(z, [...(map.get(z) ?? []), { t, d: Number.isFinite(d) && d > 0 ? d : undefined, auto: Number.isFinite(auto) && auto >= 0 ? auto : undefined }]);
    }
  });
  return [...map.values()].map((v) => v.sort((a, b) => a.t - b.t));
}

/** true while y lies strictly between two stops of a guided zone (a film is mid-play there) */
export function inGuideZone(y: number) {
  return guideZones().some((s) => s.some((a, i) => i > 0 && y > s[i - 1].t + 4 && y < a.t - 4));
}

/**
 * Guided scroll for the scroll-driven films. Inside a zone (elements sharing a
 * [data-guide="zone"] value mark its stops), one downward gesture plays the
 * scene by itself to the next stop.
 * - Scrolling the other way pauses the glide right where it is; from there the reader
 *   scrolls freely, and the next downward gesture resumes play to the next stop.
 * - Trackpad momentum after a glide is swallowed only while it is fading out, and never
 *   longer than MAX_HOLD, so a new gesture is always recognised.
 */
export function useGuidedScroll({ pace = 0.55, min = 0.8, max = 3.2 } = {}) {
  useEffect(() => {
    const MAX_HOLD = 900; // ms
    let anim: ReturnType<typeof animate> | null = null;
    let holdUntil = 0; // swallow fading momentum until this time
    let lastAbs = 0; // |deltaY| of the previous swallowed event
    let lastT = 0;
    let touchY = 0;
    let autoTimer = 0;
    const clearAuto = () => {
      window.clearTimeout(autoTimer);
      autoTimer = 0;
    };

    const nextStop = (y: number) => {
      for (const stops of guideZones()) {
        if (y >= stops[0].t - 4 && y < stops[stops.length - 1].t - 4) {
          const i = stops.findIndex((s) => s.t > y + 4);
          return i < 0 ? null : { stop: stops[i], from: stops[i - 1]?.t ?? y };
        }
      }
      return null;
    };

    const stop = () => {
      clearAuto();
      anim?.stop();
      anim = null;
      holdUntil = 0;
      window.__guidedScroll = false;
    };

    const glide = ({ stop: { t: target, d, auto }, from }: { stop: Stop; from: number }) => {
      clearAuto();
      const y = window.scrollY;
      const vh = window.innerHeight;
      // films play at a set speed: after a pause only the remaining share of the film is played
      const share = Math.min(1, Math.max(0.1, (target - y) / Math.max(1, target - from)));
      const duration = d ? Math.max(0.5, d * share) : Math.min(max, Math.max(min, 0.5 + (Math.abs(target - y) / vh) * pace));
      window.__guidedScroll = true;
      anim = animate(y, target, {
        duration,
        ease: d ? (share < 0.98 ? [0.2, 0, 0.75, 1] : [0.3, 0, 0.75, 1]) : [0.45, 0, 0.2, 1],
        onUpdate: (v) => window.scrollTo(0, v),
        onComplete: () => {
          anim = null;
          window.__guidedScroll = false;
          holdUntil = performance.now() + MAX_HOLD;
          lastAbs = Infinity;
          // an auto stop: hold a moment, then play on to the next stop without any input
          if (auto !== undefined) {
            autoTimer = window.setTimeout(() => {
              autoTimer = 0;
              const next = nextStop(window.scrollY);
              if (next) glide(next);
            }, auto);
          }
        },
      });
    };

    // is this downward wheel event still the fading tail of the previous gesture?
    const isMomentum = (abs: number) => {
      const now = performance.now();
      if (now > holdUntil) return false;
      const fresh = now - lastT > 180 || abs > lastAbs * 1.4 + 2; // a pause, or a new push
      lastT = now;
      lastAbs = abs;
      if (fresh) holdUntil = 0;
      return !fresh;
    };

    // returns true when the down gesture was taken over
    const down = (e: Event, abs: number) => {
      if (document.body.style.overflow === 'hidden') return false; // modal open
      if (anim || isMomentum(abs)) {
        e.preventDefault();
        return true;
      }
      const next = nextStop(window.scrollY);
      if (next === null) return false;
      e.preventDefault();
      glide(next);
      return true;
    };

    // reverse input: pause the glide where it is (that one event does not move the page)
    const up = (e: Event) => {
      holdUntil = 0;
      clearAuto();
      if (!anim) return;
      e.preventDefault();
      stop();
    };

    const onWheel = (e: WheelEvent) => {
      if (e.deltaY < 0) up(e);
      else if (e.deltaY > 0) down(e, Math.abs(e.deltaY));
    };
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.isContentEditable || ['INPUT', 'TEXTAREA', 'BUTTON'].includes(t.tagName))) return;
      if (UP_KEYS.includes(e.key)) up(e);
      else if (DOWN_KEYS.includes(e.key)) {
        holdUntil = 0;
        down(e, 100);
      }
    };
    const onTouchStart = (e: TouchEvent) => {
      touchY = e.touches[0]?.clientY ?? 0;
      holdUntil = 0;
    };
    const onTouchMove = (e: TouchEvent) => {
      const dy = touchY - (e.touches[0]?.clientY ?? touchY);
      if (dy < -6) up(e);
      else if (dy > 6) down(e, 100);
    };
    const onCancel = () => stop();

    window.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('keydown', onKey);
    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: false });
    window.addEventListener('guide:cancel', onCancel);
    return () => {
      stop();
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('guide:cancel', onCancel);
    };
  }, [pace, min, max]);
}
