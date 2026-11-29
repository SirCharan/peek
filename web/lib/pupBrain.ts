// The big pup's behaviour, as one pure reducer. No React, no DOM: time comes in on events.

export type Behaviour = "awake" | "petted" | "booped" | "napping" | "ducking";
export type Mood = "idle" | "working" | "needs" | "done" | "failed";
export type Toy = "bone" | "ball" | "scroll";

export const MOODS: Mood[] = ["idle", "working", "needs", "done", "failed"];

export const T = {
  napAfter: 8000, // ms without input before it dozes off
  boop: 750, // how long a boop reaction lasts
  petIdle: 700, // petting ends this long after the last stroke
  petStrokes: 2, // back-and-forth reversals needed to count as petting
  duck: 900, // stays down this long after the last fast scroll
  fastScroll: 4, // px per ms, averaged over ~120 ms: a deliberate fling, not reading
  ballDone: 2600, // ball: working, then done after this long
};

export interface Brain {
  behaviour: Behaviour;
  mood: Mood;
  reduced: boolean;
  lastInput: number;
  lastPet: number;
  strokes: number;
  until: number;
  wokeAt: number;
  boopedAt: number;
  pending: { mood: Mood; at: number } | null;
}

export type BrainEvent =
  | { type: "tick"; now: number }
  | { type: "input"; now: number }
  | { type: "petStroke"; now: number }
  | { type: "boop"; now: number }
  | { type: "scroll"; now: number; velocity: number }
  | { type: "mood"; now: number; mood: Mood }
  | { type: "toy"; now: number; toy: Toy }
  | { type: "reduced"; value: boolean };

export function initBrain(now = 0, reduced = false): Brain {
  return { behaviour: "awake", mood: "idle", reduced, lastInput: now, lastPet: -Infinity, strokes: 0, until: 0, wokeAt: -Infinity, boopedAt: -Infinity, pending: null };
}

/** It dozes only when nothing needs it: never while Claude is working or asking. */
const canNap = (s: Brain) => !s.reduced && (s.mood === "idle" || s.mood === "done");

function wake(s: Brain, now: number): Brain {
  return s.behaviour === "napping" ? { ...s, behaviour: "awake", wokeAt: now, lastInput: now } : { ...s, lastInput: now };
}

export function step(s: Brain, e: BrainEvent): Brain {
  switch (e.type) {
    case "tick": {
      let n = s;
      if (n.pending && e.now >= n.pending.at) n = { ...n, mood: n.pending.mood, pending: null };
      if ((n.behaviour === "booped" || n.behaviour === "ducking") && e.now >= n.until) return { ...n, behaviour: "awake", lastInput: e.now };
      if (n.strokes > 0 && e.now - n.lastPet >= T.petIdle) n = { ...n, strokes: 0, behaviour: n.behaviour === "petted" ? "awake" : n.behaviour, lastInput: n.behaviour === "petted" ? e.now : n.lastInput };
      if (n.behaviour === "awake" && canNap(n) && e.now - n.lastInput >= T.napAfter) return { ...n, behaviour: "napping" };
      return n;
    }
    case "input":
      if (s.behaviour !== "napping" && e.now - s.lastInput < 250) return s; // keep re-renders rare
      return wake(s, e.now);
    case "petStroke": {
      if (s.behaviour === "ducking" || s.behaviour === "booped") return { ...s, lastInput: e.now };
      const strokes = s.strokes + 1;
      const behaviour = strokes >= T.petStrokes ? "petted" : s.behaviour === "napping" ? "awake" : s.behaviour;
      return { ...s, behaviour, strokes, lastPet: e.now, lastInput: e.now };
    }
    case "boop":
      return { ...s, behaviour: "booped", until: e.now + T.boop, boopedAt: e.now, lastInput: e.now, strokes: 0 };
    case "scroll":
      if (!s.reduced && Math.abs(e.velocity) >= T.fastScroll) return { ...s, behaviour: "ducking", until: e.now + T.duck, lastInput: e.now, strokes: 0 };
      if (s.behaviour === "ducking") return s; // let it come back up on its own
      return wake(s, e.now);
    case "mood":
      return { ...wake(s, e.now), mood: e.mood, pending: null };
    case "toy": {
      const w = wake(s, e.now);
      if (e.toy === "ball") return { ...w, mood: "working", pending: { mood: "done", at: e.now + T.ballDone } };
      return { ...w, mood: "needs", pending: null };
    }
    case "reduced": {
      const calm = e.value && (s.behaviour === "napping" || s.behaviour === "ducking");
      return { ...s, reduced: e.value, behaviour: calm ? "awake" : s.behaviour };
    }
  }
}
