"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, useState, type ReactNode } from "react";
import { initial, reduce, urgentState, type Action, type Model } from "@/lib/sandbox";
import { initBrain, step, T, type Brain, type BrainEvent, type Mood } from "@/lib/pupBrain";
import { createSounds, type Sounds } from "@/lib/pupSounds";
import type { RigApi } from "./BigPup";
import { watchFlings } from "@/lib/flings";

// One home for the page's shared state: the notch sandbox (lib/sandbox.ts), the big pup's brain,
// which section the reader is in, and the one sound switch.

export type Spot = "hero" | "demo" | "moods" | "how" | "story" | "foot";

type Ctx = {
  m: Model;
  send: (a: Action) => void;
  brain: Brain;
  think: (e: BrainEvent) => void;
  spot: Spot;
  setSpot: (s: Spot) => void;
  pickMood: (mood: Mood) => void;
  sounds: () => Sounds | null;
  rig: React.RefObject<RigApi | null>;
};

const PeekCtx = createContext<Ctx | null>(null);

export function usePeek() {
  const c = useContext(PeekCtx);
  if (!c) throw new Error("usePeek outside PeekProvider");
  return c;
}

const SECTION_MOOD: Partial<Record<Spot, Mood>> = { how: "working", story: "idle", foot: "idle" };

export default function PeekProvider({ children }: { children: ReactNode }) {
  const [m, send] = useReducer(reduce, initial);
  const [brain, think] = useReducer(step, undefined, () => initBrain(0));
  const [spot, setSpot] = useState<Spot>("hero");
  const [picked, setPicked] = useState<Mood>("idle");
  const sfx = useRef<Sounds | null>(null);
  const rig = useRef<RigApi | null>(null);
  const soundOn = m.soundOn;
  const sounds = useCallback(() => {
    if (!soundOn) return null;
    return (sfx.current ??= createSounds());
  }, [soundOn]);
  const urgent = urgentState(m.sessions);

  // Clock, input, fling-to-duck and reduced motion feed the brain. Native scroll, nothing per frame.
  useEffect(() => {
    const id = setInterval(() => think({ type: "tick", now: performance.now() }), 200);
    const input = () => think({ type: "input", now: performance.now() });
    const stop = watchFlings((velocity) => think({ type: "scroll", now: performance.now(), velocity }), T.fastScroll, input);
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onMq = () => think({ type: "reduced", value: mq.matches });
    onMq();
    mq.addEventListener("change", onMq);
    window.addEventListener("pointermove", input, { passive: true });
    window.addEventListener("pointerdown", input, { passive: true });
    window.addEventListener("keydown", input);
    return () => {
      clearInterval(id);
      stop();
      mq.removeEventListener("change", onMq);
      window.removeEventListener("pointermove", input);
      window.removeEventListener("pointerdown", input);
      window.removeEventListener("keydown", input);
    };
  }, []);

  // The pup acts out the section it is in: the notch's mood up top, the picked mood in Moods.
  const sectionMood: Mood = spot === "hero" || spot === "demo" ? urgent : spot === "moods" ? picked : (SECTION_MOOD[spot] ?? "idle");
  useEffect(() => {
    think({ type: "mood", now: performance.now(), mood: sectionMood });
  }, [sectionMood]);

  // Pup noises, only with sound on. The notch's own alert sounds play from the Notch.
  const prev = useRef(brain);
  const lastPet = useRef(0);
  useEffect(() => {
    const p = prev.current;
    prev.current = brain;
    const s = sounds();
    if (!s) return;
    if (brain.boopedAt !== p.boopedAt) s.boop();
    const now = performance.now();
    if (brain.strokes > p.strokes && now - lastPet.current > 450) {
      lastPet.current = now;
      s.pet();
    }
  }, [brain, sounds]);
  const napping = brain.behaviour === "napping";
  useEffect(() => {
    if (!napping) return;
    sounds()?.snore();
    const id = setInterval(() => sounds()?.snore(), 3400);
    return () => clearInterval(id);
  }, [napping, sounds]);

  const pickMood = useCallback(
    (mood: Mood) => {
      setPicked(mood);
      const s = sounds();
      if (s && mood === "needs") s.alert("needs");
      if (s && mood === "done") s.alert("done");
      if (s && mood === "failed") s.alert("fail");
    },
    [sounds],
  );

  const value = useMemo(() => ({ m, send, brain, think, spot, setSpot, pickMood, sounds, rig }), [m, brain, spot, pickMood, sounds]);
  return <PeekCtx.Provider value={value}>{children}</PeekCtx.Provider>;
}
