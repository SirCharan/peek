"use client";

import { useCallback, useEffect, useReducer, useRef, useState, type ReactNode } from "react";
import BigPup, { type RigApi } from "./BigPup";
import { initBrain, MOODS, step, T, type Mood, type Toy } from "@/lib/pupBrain";
import { createSounds, type Sounds } from "@/lib/pupSounds";
import { INSTALL } from "@/lib/base";
import { watchFlings } from "@/lib/flings";

const WOBBLE_DOT = "M12,3 C18,2 22,7 21,12 C21,18 16,22 11,21 C5,21 2,16 3,11 C3,6 7,3 12,3 Z";
const DOT_FILL: Record<Mood, string> = { idle: "none", working: "none", needs: "var(--amber)", done: "var(--green)", failed: "var(--red)" };

function Sticker({ d, children, edge = 14, line = 7 }: { d: string; children?: ReactNode; edge?: number; line?: number }) {
  return (
    <>
      <path d={d} fill="none" stroke="var(--paper)" strokeWidth={edge} strokeLinejoin="round" />
      <path d={d} fill="var(--paper)" stroke="var(--ink)" strokeWidth={line} strokeLinejoin="round" />
      {children}
    </>
  );
}

const TOYS: Record<Toy, { label: string; art: ReactNode; vb: string }> = {
  bone: {
    label: "Throw the bone",
    vb: "-8 -6 136 72",
    art: <Sticker d="M26,19 C16,5 -1,15 7,29 C-1,42 15,53 26,41 C44,45 78,46 95,42 C106,54 123,42 115,30 C123,17 106,6 95,19 C78,14 44,14 26,19 Z" />,
  },
  ball: {
    label: "Throw the ball",
    vb: "-6 -6 92 92",
    art: (
      <>
        <path d="M40,9 C58,8 72,22 71,41 C71,59 57,72 39,71 C21,71 8,57 9,39 C10,22 23,10 40,9 Z" fill="none" stroke="var(--paper)" strokeWidth="14" />
        <path d="M40,9 C58,8 72,22 71,41 C71,59 57,72 39,71 C21,71 8,57 9,39 C10,22 23,10 40,9 Z" fill="var(--blush)" stroke="var(--ink)" strokeWidth="7" />
        <path d="M21,17 C35,30 34,52 20,63 M59,16 C46,30 47,51 61,63" fill="none" stroke="var(--ink)" strokeWidth="5" strokeLinecap="round" />
      </>
    ),
  },
  scroll: {
    label: "Throw the scroll",
    vb: "-8 -6 128 92",
    art: (
      <>
        <Sticker d="M20,14 C46,11 72,12 94,15 L92,67 C68,69 44,68 18,66 Z" />
        <Sticker d="M20,14 C9,14 8,40 9,46 C10,60 13,67 20,66 C27,65 28,50 28,40 C28,24 26,14 20,14 Z" />
        <Sticker d="M94,15 C84,15 82,36 83,44 C84,58 86,67 93,67 C101,66 103,52 102,40 C101,26 100,15 94,15 Z" />
        <path d="M38,30 C50,29 62,31 74,30 M38,41 C48,40 60,42 70,41 M38,52 C46,51 54,53 62,52" fill="none" stroke="var(--ink)" strokeWidth="5" strokeLinecap="round" />
      </>
    ),
  },
};

function ToyDoodle({ kind, onCatch, rig, reduced }: { kind: Toy; onCatch: (t: Toy) => void; rig: React.RefObject<RigApi | null>; reduced: boolean }) {
  const outer = useRef<HTMLButtonElement>(null);
  const inner = useRef<HTMLSpanElement>(null);
  const drag = useRef<{ sx: number; sy: number; x: number; y: number; samples: { x: number; y: number; t: number }[] } | null>(null);
  const busy = useRef(false);
  const toy = TOYS[kind];

  const settle = (el: Element) =>
    el.getAnimations().forEach((a) => {
      try {
        a.commitStyles();
      } catch {}
      a.cancel();
    });

  const toss = (x: number, y: number) => {
    const el = outer.current;
    const yEl = inner.current;
    const m = rig.current?.mouth();
    if (!el || !yEl || !m) return;
    busy.current = true;
    const r = el.getBoundingClientRect();
    const tx = m.x - (r.left + r.width / 2 - x);
    const ty = m.y - (r.top + r.height / 2 - y);
    const back = () => {
      el.style.transform = "";
      yEl.style.transform = "";
      el.animate({ opacity: [0, 1], transform: ["scale(0.9)", "scale(1)"] }, { duration: 220, easing: "cubic-bezier(0.23, 1, 0.32, 1)" });
      el.style.opacity = "";
      busy.current = false;
    };
    if (reduced) {
      el.animate({ opacity: [1, 0] }, { duration: 160, fill: "forwards" }).onfinish = () => {
        onCatch(kind);
        el.style.opacity = "0";
        settle(el);
        setTimeout(back, 700);
      };
      return;
    }
    const peak = Math.min(y, ty) - 150;
    const dur = 640;
    el.animate({ transform: [`translate(${x}px, 0px)`, `translate(${tx}px, 0px)`] }, { duration: dur, easing: "linear", fill: "forwards" });
    el.style.transform = "";
    yEl.animate(
      [
        { transform: `translateY(${y}px) rotate(0deg) scale(1)`, easing: "cubic-bezier(0.33, 1, 0.68, 1)" },
        { transform: `translateY(${peak}px) rotate(200deg) scale(1)`, offset: 0.45, easing: "cubic-bezier(0.32, 0, 0.67, 0)" },
        { transform: `translateY(${ty}px) rotate(400deg) scale(0.7)`, opacity: 1, offset: 0.92 },
        { transform: `translateY(${ty + 6}px) rotate(420deg) scale(0.5)`, opacity: 0 },
      ],
      { duration: dur, fill: "forwards" },
    ).onfinish = () => {
      onCatch(kind);
      el.style.opacity = "0";
      settle(el);
      settle(yEl);
      setTimeout(back, 900);
    };
  };

  return (
    <button
      ref={outer}
      type="button"
      className={`bp-toy bp-toy-${kind}`}
      aria-label={toy.label}
      onPointerDown={(e) => {
        if (busy.current) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        settle(e.currentTarget);
        drag.current = { sx: e.clientX, sy: e.clientY, x: 0, y: 0, samples: [{ x: e.clientX, y: e.clientY, t: e.timeStamp }] };
      }}
      onPointerMove={(e) => {
        const d = drag.current;
        if (!d) return;
        d.x = e.clientX - d.sx;
        d.y = e.clientY - d.sy;
        d.samples.push({ x: e.clientX, y: e.clientY, t: e.timeStamp });
        if (d.samples.length > 5) d.samples.shift();
        e.currentTarget.style.transform = `translate(${d.x}px, ${d.y}px) rotate(${Math.max(-25, Math.min(25, d.x * 0.08))}deg)`;
      }}
      onPointerUp={(e) => {
        const d = drag.current;
        drag.current = null;
        if (!d) return;
        const a = d.samples[0];
        const b = d.samples[d.samples.length - 1];
        const speed = Math.hypot(b.x - a.x, b.y - a.y) / Math.max(1, b.t - a.t);
        const moved = Math.hypot(d.x, d.y);
        const pup = document.querySelector(".bp-pup")?.getBoundingClientRect();
        const overPup = !!pup && e.clientX > pup.left && e.clientX < pup.right && e.clientY > pup.top && e.clientY < pup.bottom;
        if (moved < 6 || speed > 0.45 || overPup) {
          toss(d.x, d.y);
        } else {
          const el = e.currentTarget;
          el.style.transform = "";
          el.animate({ transform: [`translate(${d.x}px, ${d.y}px)`, "translate(0px, 0px)"] }, { duration: 420, easing: "cubic-bezier(0.23, 1, 0.32, 1)" });
        }
      }}
      onPointerCancel={() => {
        drag.current = null;
        if (outer.current) outer.current.style.transform = "";
      }}
      onClick={(e) => {
        if (e.detail === 0 && !busy.current) toss(0, 0); // keyboard
      }}
    >
      <span ref={inner} className="bp-toy-in">
        <svg viewBox={toy.vb} aria-hidden="true">
          {toy.art}
        </svg>
      </span>
    </button>
  );
}

function Speaker({ on }: { on: boolean }) {
  return (
    <svg viewBox="0 0 40 32" aria-hidden="true">
      <path d="M5,12 C9,12 11,12 14,11 L23,4 C24,12 24,20 23,28 L14,21 C11,20 8,20 5,20 C4,17 4,15 5,12 Z" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinejoin="round" />
      {on ? (
        <path d="M28,11 C31,14 31,18 28,21 M32,7 C37,12 37,20 32,25" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
      ) : (
        <path d="M29,12 L36,20 M36,12 L29,20" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
      )}
    </svg>
  );
}

export default function PupScene() {
  const [brain, send] = useReducer(step, undefined, () => initBrain(0));
  const rig = useRef<RigApi | null>(null);
  const [soundOn, setSoundOn] = useState(false);
  const [copied, setCopied] = useState(false);
  const sounds = useRef<Sounds | null>(null);
  const prev = useRef(brain);
  const lastPetSound = useRef(0);

  // Clock, input, scroll and reduced motion feed the brain.
  useEffect(() => {
    const id = setInterval(() => send({ type: "tick", now: performance.now() }), 200);
    const input = () => send({ type: "input", now: performance.now() });
    const stopFlings = watchFlings((velocity) => send({ type: "scroll", now: performance.now(), velocity }), T.fastScroll, input);
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onMq = () => send({ type: "reduced", value: mq.matches });
    onMq();
    mq.addEventListener("change", onMq);
    window.addEventListener("pointermove", input, { passive: true });
    window.addEventListener("pointerdown", input, { passive: true });
    window.addEventListener("keydown", input);
    return () => {
      clearInterval(id);
      mq.removeEventListener("change", onMq);
      window.removeEventListener("pointermove", input);
      window.removeEventListener("pointerdown", input);
      window.removeEventListener("keydown", input);
      stopFlings();
    };
  }, []);

  // Sounds follow the brain, only when switched on.
  useEffect(() => {
    const p = prev.current;
    prev.current = brain;
    const s = sounds.current;
    if (!soundOn || !s) return;
    if (brain.mood !== p.mood) {
      if (brain.mood === "needs") s.alert("needs");
      else if (brain.mood === "done") s.alert("done");
      else if (brain.mood === "failed") s.alert("fail");
    }
    if (brain.boopedAt !== p.boopedAt) s.boop();
    const now = performance.now();
    if (brain.strokes > p.strokes && now - lastPetSound.current > 450) {
      lastPetSound.current = now;
      s.pet();
    }
  }, [brain, soundOn]);

  const napping = brain.behaviour === "napping";
  useEffect(() => {
    if (!soundOn || !napping) return;
    sounds.current?.snore();
    const id = setInterval(() => sounds.current?.snore(), 3400);
    return () => clearInterval(id);
  }, [soundOn, napping]);

  const onCatch = useCallback((toy: Toy) => send({ type: "toy", now: performance.now(), toy }), []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(INSTALL);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {}
  };

  return (
    <div className="bp-stage">
      <div className="bp-corner">
        <div className="bp-dots" role="group" aria-label="Pup mood">
          {MOODS.map((m) => (
            <button key={m} type="button" className="bp-dot" aria-label={`${m} mood`} title={m} aria-pressed={brain.mood === m} onClick={() => send({ type: "mood", now: performance.now(), mood: m })}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d={WOBBLE_DOT} fill={DOT_FILL[m]} stroke={m === "idle" || m === "working" ? "var(--paper)" : "none"} strokeWidth="2.2" strokeDasharray={m === "working" ? "3.5 3" : undefined} />
              </svg>
            </button>
          ))}
        </div>
        <button
          type="button"
          className="bp-sound"
          aria-label="Sound"
          aria-pressed={soundOn}
          onClick={() => {
            sounds.current ??= createSounds();
            setSoundOn((v) => !v);
          }}
        >
          <Speaker on={soundOn} />
        </button>
      </div>

      <div className="bp-hello">
        <p className="bp-bubble">
          <svg className="bp-bubble-line" viewBox="0 0 400 140" preserveAspectRatio="none" aria-hidden="true">
            <path d="M30,16 C120,6 282,9 372,19 C392,23 397,40 395,62 C393,86 384,99 360,103 C300,110 250,110 214,108 L196,134 L182,107 C120,106 52,104 22,94 C6,86 5,42 11,30 C15,21 22,17 30,16 Z" />
          </svg>
          hi. i live in your notch.
        </p>
        <p className="bp-what">Peek. A notch pet for Claude Code.</p>
      </div>

      <div className="bp-home">
        <p className="bp-take">
          take me home
          <svg className="bp-arrow" viewBox="0 0 90 70" aria-hidden="true">
            <path d="M6,8 C30,2 62,14 72,50 M58,42 C64,46 70,51 73,56 C77,49 80,42 84,36" />
          </svg>
        </p>
        <button type="button" className="bp-install" onClick={copy} aria-label="Copy the install command">
          <code>{INSTALL}</code>
        </button>
        <span className="bp-copied" data-on={copied ? "1" : "0"} aria-live="polite">
          {copied ? "copied" : ""}
        </span>
      </div>

      <div className="bp-toys">
        <p className="bp-throw">
          throw me one
          <svg className="bp-squiggle" viewBox="0 0 92 24" aria-hidden="true">
            <path d="M4,12 C14,2 22,22 32,12 C42,2 50,22 60,12 C70,2 78,22 88,12" />
          </svg>
        </p>
        <div className="bp-toy-row">
          {(["bone", "ball", "scroll"] as const).map((t) => (
            <ToyDoodle key={t} kind={t} onCatch={onCatch} rig={rig} reduced={brain.reduced} />
          ))}
        </div>
      </div>

      <div className="bp-pupwrap">
        <BigPup brain={brain} send={send} apiRef={rig} />
      </div>
    </div>
  );
}
