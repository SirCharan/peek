"use client";

import type { Mood } from "@/lib/pupBrain";
import { usePeek } from "./PeekProvider";
import { Speaker } from "./Toys";

const WOBBLE_DOT = "M12,3 C18,2 22,7 21,12 C21,18 16,22 11,21 C5,21 2,16 3,11 C3,6 7,3 12,3 Z";
const MOODS: [Mood, string][] = [
  ["idle", "idle"],
  ["working", "working"],
  ["needs", "needs you"],
  ["done", "done"],
  ["failed", "failed"],
];

export function MoodPicker() {
  const { brain, spot, pickMood } = usePeek();
  return (
    <div className="moods" role="group" aria-label="Pup moods">
      {MOODS.map(([m, word]) => (
        <button key={m} type="button" className="mood hand" data-mood={m} aria-pressed={spot === "moods" && brain.mood === m} onClick={() => pickMood(m)}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d={WOBBLE_DOT} />
          </svg>
          {word}
        </button>
      ))}
    </div>
  );
}

export function SoundToggle() {
  const { m, send } = usePeek();
  return (
    <button type="button" className="sound" aria-label="Sound" aria-pressed={m.soundOn} onClick={() => send({ type: "toggleSound" })}>
      <Speaker on={m.soundOn} />
    </button>
  );
}
