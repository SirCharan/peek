// Spots a clearly fast scroll flick without doing work per scroll event: the passive listener
// only wakes one rAF loop, which averages speed over ~120 ms and stops when scrolling stops.
// Hysteresis: once fired it re-arms only after the speed drops below half the threshold.

export function watchFlings(onFling: (velocity: number) => void, threshold: number, onScroll?: () => void) {
  let samples: { t: number; y: number }[] = [];
  let raf = 0;
  let lastEvent = 0;
  let armed = true;

  const frame = (t: number) => {
    samples.push({ t, y: window.scrollY });
    while (samples.length > 2 && t - samples[0].t > 120) samples.shift();
    const a = samples[0];
    const span = t - a.t;
    if (span >= 60) {
      const v = (window.scrollY - a.y) / span;
      if (armed && Math.abs(v) >= threshold) {
        armed = false;
        onFling(v);
      } else if (!armed && Math.abs(v) < threshold / 2) armed = true;
    }
    if (t - lastEvent < 160) raf = requestAnimationFrame(frame);
    else {
      raf = 0;
      samples = [];
      armed = true;
    }
  };
  const listener = () => {
    lastEvent = performance.now();
    onScroll?.();
    if (!raf) raf = requestAnimationFrame(frame);
  };
  window.addEventListener("scroll", listener, { passive: true });
  return () => {
    window.removeEventListener("scroll", listener);
    cancelAnimationFrame(raf);
  };
}
