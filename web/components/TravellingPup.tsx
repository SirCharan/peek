"use client";

import { useEffect, useRef, useState } from "react";
import BigPup from "./BigPup";
import { usePeek, type Spot } from "./PeekProvider";

// One pup for the whole page. An IntersectionObserver picks the section in view; the pup slips out
// of its edge and peeks back in from the next section's edge. Only transforms change, and only when
// the section changes, so scrolling stays native.

const SPOTS: Spot[] = ["hero", "demo", "moods", "how", "story", "foot"];

export default function TravellingPup() {
  const { brain, think, spot, setSpot, rig } = usePeek();
  const [shown, setShown] = useState<Spot>("hero");
  const [phase, setPhase] = useState<"in" | "out" | "pre">("in");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    // A zero-height line across the middle of the viewport: whichever section crosses it is "here".
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          const s = (e.target as HTMLElement).dataset.spot as Spot | undefined;
          if (e.isIntersecting && s && SPOTS.includes(s)) setSpot(s);
        }
      },
      { rootMargin: "-50% 0px -50% 0px", threshold: 0 },
    );
    document.querySelectorAll("main [data-spot]").forEach((el) => io.observe(el));
    // The footer can never reach the middle line at the bottom of the page, so it counts once mostly visible.
    const foot = document.querySelector("main [data-spot='foot']");
    const io2 = new IntersectionObserver(([e]) => e && e.intersectionRatio >= 0.6 && setSpot("foot"), { threshold: 0.6 });
    if (foot) io2.observe(foot);
    return () => {
      io.disconnect();
      io2.disconnect();
    };
  }, [setSpot]);

  useEffect(() => {
    if (spot === shown) return;
    const still = brain.reduced;
    if (timer.current) clearTimeout(timer.current);
    const out = requestAnimationFrame(() => setPhase(still ? "in" : "out"));
    timer.current = setTimeout(
      () => {
        setShown(spot);
        if (still) return;
        setPhase("pre");
        requestAnimationFrame(() => requestAnimationFrame(() => setPhase("in")));
        think({ type: "input", now: performance.now() });
      },
      still ? 0 : 240,
    );
    return () => {
      cancelAnimationFrame(out);
      if (timer.current) clearTimeout(timer.current);
    };
  }, [spot, shown, brain.reduced, think]);

  return (
    <div className="tp" data-spot={shown} data-phase={phase}>
      <div className="tp-in">
        <BigPup brain={brain} send={think} apiRef={rig} />
      </div>
    </div>
  );
}
