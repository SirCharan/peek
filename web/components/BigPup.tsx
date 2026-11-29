"use client";

import { useEffect, useRef, type RefObject } from "react";
import type { Brain, BrainEvent, Mood } from "@/lib/pupBrain";

// The giant pup: the same drawing as design/mark/*.svg (512 space, ledge at y 362), split into
// parts that move on their own. Expressions swap by cross-fade; motion is springs in one rAF loop
// that writes SVG transforms straight to the parts, so React only re-renders when the brain changes.

export type RigApi = { mouth: () => { x: number; y: number } | null };

type EyeShape = "open" | "wide" | "up" | "down" | "slash" | "squeeze";
type Mouth = "w" | "smile" | "frown" | "o";
type Face = { l: EyeShape; r: EyeShape; mouth: Mouth; tongue: boolean };

const MOOD_FACE: Record<Mood, Face> = {
  idle: { l: "open", r: "up", mouth: "w", tongue: false },
  working: { l: "open", r: "open", mouth: "w", tongue: false },
  needs: { l: "wide", r: "wide", mouth: "w", tongue: false },
  done: { l: "up", r: "up", mouth: "smile", tongue: true },
  failed: { l: "slash", r: "slash", mouth: "frown", tongue: false },
};

function faceOf(b: Brain): Face {
  if (b.behaviour === "napping") return { l: "down", r: "down", mouth: "w", tongue: false };
  if (b.behaviour === "petted") return { l: "up", r: "up", mouth: "smile", tongue: true };
  if (b.behaviour === "booped") return { l: "squeeze", r: "squeeze", mouth: "o", tongue: false };
  return MOOD_FACE[b.mood];
}

const ACCENT: Record<Mood, string> = { idle: "var(--paper)", working: "var(--paper)", needs: "var(--amber)", done: "var(--green)", failed: "var(--red)" };

type Pose = { earA: number; earY: number; headY: number; tilt: number; pawL: number; pawR: number; tail: number; lid: number };
const MOOD_POSE: Record<Mood, Pose> = {
  idle: { earA: 0, earY: 0, headY: 0, tilt: 0, pawL: 0, pawR: 0, tail: 0, lid: 0 },
  working: { earA: 30, earY: -8, headY: -4, tilt: 0, pawL: -14, pawR: 4, tail: 0, lid: 0 },
  needs: { earA: 16, earY: -6, headY: -12, tilt: 0, pawL: -14, pawR: -8, tail: 0, lid: 0 },
  done: { earA: 6, earY: -2, headY: -6, tilt: 0, pawL: -8, pawR: -2, tail: 1, lid: 0 },
  failed: { earA: -7, earY: 16, headY: 6, tilt: -6, pawL: 0, pawR: 0, tail: 0, lid: 0 },
};
const DROWSY: Pose = { earA: -6, earY: 12, headY: 6, tilt: 0, pawL: 4, pawR: 14, tail: 0, lid: 0.5 };
const NAP: Pose = { earA: -10, earY: 18, headY: 20, tilt: 2, pawL: 6, pawR: 16, tail: 0, lid: 0 };
const PET: Pose = { earA: -10, earY: 8, headY: 2, tilt: 0, pawL: 0, pawR: 0, tail: 1, lid: 0 };
const BOOP: Pose = { earA: 22, earY: -6, headY: 0, tilt: 0, pawL: -12, pawR: -12, tail: 0.6, lid: 0 };
const DUCK: Pose = { earA: 10, earY: 0, headY: 250, tilt: 0, pawL: 84, pawR: 84, tail: 0, lid: 0 };

const DROWSY_AFTER = 5000;

class Spring {
  x: number;
  v = 0;
  constructor(x: number, public k: number, public c: number) {
    this.x = x;
  }
  step(target: number, dt: number) {
    this.v += (this.k * (target - this.x) - this.c * this.v) * dt;
    this.x += this.v * dt;
  }
  snap(target: number) {
    this.x = target;
    this.v = 0;
  }
}

const DOME = "M122,364 C112,262 156,178 256,176 C356,176 400,262 390,364 L394,470 L118,470 Z";
const EAR = "M178,194 C140,174 94,206 82,262 C74,302 80,340 104,342 C130,344 150,302 168,262 Z";
const NOSE = "M234,312 Q256,304 278,312 Q278,330 256,338 Q234,330 234,312 Z";
const EYES = { l: { cx: 206, cy: 284 }, r: { cx: 306, cy: 288 } } as const;
const TAIL = "M368,380 C384,346 404,318 436,306";

type Side = "l" | "r";
type Parts = Record<string, SVGGraphicsElement | null>;

function Eye({ side, shape }: { side: Side; shape: EyeShape }) {
  const { cx, cy } = EYES[side];
  const m = side === "l" ? 1 : -1;
  const on = (s: EyeShape) => (shape === s ? "1" : "0");
  const arc = { fill: "none", stroke: "var(--ink)", strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  return (
    <g>
      <g className="bp-x" data-on={on("open")}>
        <g data-part="ball">
          <ellipse cx={cx} cy={cy} rx="27" ry="34" fill="var(--ink)" />
          <g clipPath={`url(#bp-eye-${side})`}>
            <g data-part="shine">
              <circle cx={cx - 5.7} cy={cy - 10.2} r="9.7" fill="var(--paper)" />
              <circle cx={cx + 11.6} cy={cy + 12.2} r="4.3" fill="var(--paper)" />
            </g>
            <path data-part="lid" d={`M${cx - 40},${cy - 140} H${cx + 40} V${cy - 34} Q${cx},${cy - 20} ${cx - 40},${cy - 34} Z`} fill="var(--paper)" stroke="var(--ink)" strokeWidth="10" strokeLinejoin="round" />
          </g>
        </g>
      </g>
      <g className="bp-x" data-on={on("wide")}>
        <ellipse cx={cx} cy={cy} rx="31.9" ry="40.1" fill="var(--ink)" />
        <g clipPath={`url(#bp-wide-${side})`}>
          <g data-part="iris">
            <circle cx={cx} cy={cy} r="27.3" fill="var(--amber)" />
            <circle cx={cx - 7} cy={cy - 11.2} r="7" fill="var(--ink)" />
          </g>
          <path data-part="wlid" d={`M${cx - 44},${cy - 150} H${cx + 44} V${cy - 40} Q${cx},${cy - 26} ${cx - 44},${cy - 40} Z`} fill="var(--paper)" stroke="var(--ink)" strokeWidth="10" strokeLinejoin="round" />
        </g>
      </g>
      <path className="bp-x" data-on={on("up")} d={`M${cx - 28.3},${cy + 8} Q${cx},${cy - 49.3} ${cx + 28.3},${cy + 8}`} strokeWidth="11" {...arc} />
      <path className="bp-x" data-on={on("down")} d={`M${cx - 27},${cy} Q${cx},${cy + 13} ${cx + 27},${cy}`} strokeWidth="10" {...arc} />
      <path className="bp-x" data-on={on("slash")} d={`M${cx - 27},${cy + 4 + 8 * m} L${cx + 27},${cy + 4 - 8 * m}`} strokeWidth="11" {...arc} />
      <path className="bp-x" data-on={on("squeeze")} d={`M${cx - 19 * m},${cy - 16} L${cx + 17 * m},${cy} L${cx - 19 * m},${cy + 16}`} strokeWidth="11" {...arc} />
    </g>
  );
}

export default function BigPup({ brain, send, apiRef }: { brain: Brain; send: (e: BrainEvent) => void; apiRef?: RefObject<RigApi | null> }) {
  const svgRef = useRef<SVGSVGElement>(null);
  const brainRef = useRef(brain);
  const sendRef = useRef(send);
  const noseDown = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    brainRef.current = brain;
    sendRef.current = send;
  }, [brain, send]);

  const face = faceOf(brain);

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const P: Parts = {};
    svg.querySelectorAll<SVGGraphicsElement>("[data-part]").forEach((el) => {
      P[el.dataset.part as string] = el;
    });
    const S = {
      hx: new Spring(0, 120, 16),
      hy: new Spring(0, 170, 20),
      tilt: new Spring(0, 110, 14),
      shake: new Spring(0, 520, 9),
      earL: new Spring(0, 240, 15),
      earR: new Spring(0, 240, 15),
      earY: new Spring(0, 200, 20),
      lid: new Spring(0, 900, 55),
      gx: new Spring(0, 130, 17),
      gy: new Spring(0, 130, 17),
      pawL: new Spring(0, 260, 22),
      pawR: new Spring(0, 260, 22),
      tail: new Spring(0, 120, 16),
      squash: new Spring(0, 700, 16),
      cheek: new Spring(0, 160, 18),
      lean: new Spring(0, 60, 12),
    };
    const ptr = { x: 0, y: 0, has: false, down: false, type: "mouse" };
    const pet = { dir: 0, runFrom: 0, lastX: 0, lean: 0 };
    let lastWoke = brainRef.current.wokeAt;
    let lastBoop = brainRef.current.boopedAt;
    let lastMood = brainRef.current.mood;
    let nextBlink = performance.now() + 2500;
    let blinkUntil = 0;
    let nextFlick = performance.now() + 6000;
    let raf = 0;
    let prev = performance.now();

    const toSvg = (cx: number, cy: number) => {
      const m = svg.getScreenCTM();
      if (!m) return null;
      const p = new DOMPoint(cx, cy).matrixTransform(m.inverse());
      return { x: p.x, y: p.y };
    };
    const tf = (k: string, v: string) => P[k]?.setAttribute("transform", v);

    const onMove = (e: PointerEvent) => {
      ptr.x = e.clientX;
      ptr.y = e.clientY;
      ptr.has = true;
      ptr.type = e.pointerType;
      const b = brainRef.current;
      if (b.reduced && e.pointerType === "mouse") return;
      const p = toSvg(e.clientX, e.clientY);
      if (!p) return;
      const over = ((p.x - 256) / 150) ** 2 + ((p.y - (285 + S.hy.x)) / 112) ** 2 <= 1;
      const pressedEnough = e.pointerType === "mouse" || ptr.down;
      if (!over || !pressedEnough) {
        pet.dir = 0;
        return;
      }
      const dx = p.x - pet.lastX;
      pet.lastX = p.x;
      if (Math.abs(dx) < 0.5) return;
      const dir = Math.sign(dx);
      if (pet.dir === 0) {
        pet.dir = dir;
        pet.runFrom = p.x;
      } else if (dir !== pet.dir) {
        if (Math.abs(p.x - pet.runFrom) >= 14) sendRef.current({ type: "petStroke", now: performance.now() });
        pet.dir = dir;
        pet.runFrom = p.x;
      }
      pet.lean = dir;
    };
    const onDown = (e: PointerEvent) => {
      ptr.down = true;
      onMove(e);
    };
    const onUp = (e: PointerEvent) => {
      ptr.down = false;
      const n = noseDown.current;
      noseDown.current = null;
      if (n && Math.hypot(e.clientX - n.x, e.clientY - n.y) < 12) sendRef.current({ type: "boop", now: performance.now() });
    };

    const frame = (now: number) => {
      const dt = Math.min(0.034, (now - prev) / 1000);
      prev = now;
      const b = brainRef.current;
      const t = now / 1000;
      const napable = b.mood === "idle" || b.mood === "done";
      const drowsy = b.behaviour === "awake" && napable && !b.reduced && now - b.lastInput > DROWSY_AFTER;
      const pose =
        b.behaviour === "ducking" ? DUCK : b.behaviour === "napping" ? NAP : b.behaviour === "petted" ? PET : b.behaviour === "booped" ? BOOP : drowsy ? DROWSY : MOOD_POSE[b.mood];
      const still = b.reduced;

      // Pointer → gaze, tilt and ear perk (in drawing units, relative to the face).
      let gx = 0,
        gy = 0,
        tiltP = 0,
        hxP = 0,
        perk = 0;
      if (ptr.has && !still && b.behaviour !== "napping") {
        const p = toSvg(ptr.x, ptr.y);
        if (p) {
          const dx = p.x - 256,
            dy = p.y - (284 + S.hy.x);
          const d = Math.hypot(dx, dy) || 1;
          const reach = Math.min(1, d / 260);
          gx = (dx / d) * reach * 9;
          gy = (dy / d) * reach * 9;
          tiltP = Math.max(-6, Math.min(6, (dx / 420) * 6));
          hxP = Math.max(-8, Math.min(8, (dx / 420) * 8));
          perk = Math.max(0, 1 - d / 340);
        }
      }
      if (b.mood === "working" && b.behaviour === "awake") {
        gx = gx * 0.4 - 6;
        gy = gy * 0.4 - 4;
      }

      // One-off impulses: waking with a start, the boop hop and shake.
      if (b.wokeAt !== lastWoke) {
        lastWoke = b.wokeAt;
        if (!still) {
          S.hy.v -= 300;
          S.earL.v += 420;
          S.earR.v += 420;
        }
      }
      if (b.boopedAt !== lastBoop) {
        lastBoop = b.boopedAt;
        if (!still) {
          S.hy.v -= 520;
          S.shake.v += 340;
          S.squash.v += 22;
        }
      }
      if (b.mood !== lastMood) {
        lastMood = b.mood;
        if (!still) {
          S.hy.v -= 260;
          S.earL.v += 300;
          S.earR.v += 300;
        }
      }
      if (!still && b.behaviour === "awake" && now > nextBlink) {
        blinkUntil = now + 120;
        nextBlink = now + 2200 + Math.random() * 4200;
      }
      if (!still && b.behaviour === "awake" && now > nextFlick) {
        (Math.random() < 0.5 ? S.earL : S.earR).v += 260;
        nextFlick = now + 5000 + Math.random() * 6000;
      }

      // Targets.
      const petting = b.behaviour === "petted";
      const breathe = b.behaviour === "napping" && !still ? Math.sin((t * Math.PI * 2) / 3.4) * 3.5 : 0;
      const bounce = b.mood === "needs" && b.behaviour === "awake" && !still ? Math.abs(Math.sin(t * 4.2)) * -4 : 0;
      const typing = b.mood === "working" && b.behaviour === "awake" && !still;
      const knead = petting && !still;
      const target = {
        hx: hxP + S.lean.x * 10,
        hy: pose.headY + breathe + bounce,
        tilt: pose.tilt + (petting ? S.lean.x * 8 : tiltP),
        shake: 0,
        earL: pose.earA + perk * 12,
        earR: pose.earA + perk * 12,
        earY: pose.earY,
        lid: Math.max(pose.lid, now < blinkUntil ? 1 : 0),
        gx,
        gy,
        pawL: pose.pawL + (typing ? Math.max(0, Math.sin(t * 15)) * -9 : knead ? Math.sin(t * 9) * 5 : 0),
        pawR: pose.pawR + (typing ? Math.max(0, -Math.sin(t * 15)) * -9 : knead ? -Math.sin(t * 9) * 5 : 0),
        tail: pose.tail,
        squash: 0,
        cheek: petting || b.mood === "done" ? 1 : 0,
        lean: petting ? pet.lean : 0,
      };
      // Ducking drops fast; coming back up is slower, eyes first.
      S.hy.k = b.behaviour === "ducking" ? 320 : S.hy.x > 60 ? 70 : 170;
      S.hy.c = b.behaviour === "ducking" ? 30 : S.hy.x > 60 ? 14 : 20;
      for (const k of Object.keys(S) as (keyof typeof S)[]) {
        if (still) S[k].snap(target[k]);
        else S[k].step(target[k], dt);
      }

      const wag = !still && pose.tail > 0 ? Math.sin(t * (petting ? 14 : 11)) * 16 : 0;
      tf("head", `translate(${S.hx.x.toFixed(2)} ${S.hy.x.toFixed(2)}) rotate(${(S.tilt.x + S.shake.x).toFixed(2)} 256 364)`);
      tf("front", `translate(${S.hx.x.toFixed(2)} ${S.hy.x.toFixed(2)}) rotate(${(S.tilt.x + S.shake.x).toFixed(2)} 256 364)`);
      tf("earL", `translate(0 ${S.earY.x.toFixed(2)}) rotate(${S.earL.x.toFixed(2)} 176 200)`);
      tf("earR", `translate(0 ${S.earY.x.toFixed(2)}) rotate(${S.earR.x.toFixed(2)} 176 200)`);
      for (const s of ["l", "r"]) {
        tf("lid" + s, `translate(0 ${(S.lid.x * 72).toFixed(2)})`);
        tf("wlid" + s, `translate(0 ${(S.lid.x * 84).toFixed(2)})`);
        tf("ball" + s, `translate(${(S.gx.x * 0.4).toFixed(2)} ${(S.gy.x * 0.4).toFixed(2)})`);
        tf("shine" + s, `translate(${(S.gx.x * 0.8).toFixed(2)} ${(S.gy.x * 0.8).toFixed(2)})`);
        tf("iris" + s, `translate(${(S.gx.x * 0.6).toFixed(2)} ${(S.gy.x * 0.6).toFixed(2)})`);
      }
      tf("pawL", `translate(0 ${S.pawL.x.toFixed(2)})`);
      tf("pawR", `translate(0 ${S.pawR.x.toFixed(2)})`);
      tf("tail", `translate(0 ${((1 - S.tail.x) * 90).toFixed(2)}) rotate(${wag.toFixed(2)} 372 376)`);
      const sq = S.squash.x / 100;
      tf("nose", `translate(256 322) scale(${(1 + sq * 1.2).toFixed(3)} ${(1 - sq).toFixed(3)}) translate(-256 -322)`);
      const ck = 1 + S.cheek.x * 0.16;
      tf("cheekL", `translate(166 326) scale(${ck.toFixed(3)}) translate(-166 -326)`);
      tf("cheekR", `translate(346 326) scale(${ck.toFixed(3)}) translate(-346 -326)`);
      raf = requestAnimationFrame(frame);
    };

    if (apiRef)
      apiRef.current = {
        mouth: () => {
          const m = svg.getScreenCTM();
          if (!m) return null;
          const p = new DOMPoint(256, 336 + S.hy.x).matrixTransform(m);
          return { x: p.x, y: p.y };
        },
      };

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true });
    window.addEventListener("pointerup", onUp, { passive: true });
    window.addEventListener("pointercancel", onUp, { passive: true });
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    };
  }, [apiRef]);

  const line = { stroke: "var(--ink)", strokeLinejoin: "round" as const };
  const edge = { fill: "none", stroke: "var(--paper)", strokeLinejoin: "round" as const };
  const accent = ACCENT[brain.mood];
  const paw = (x: number, y: number, k: string) => (
    <g data-part={k}>
      <rect x={x} y={y} width="70" height="58" rx="28" strokeWidth="24" {...edge} />
      <rect x={x} y={y} width="70" height="58" rx="28" fill="var(--paper)" strokeWidth="12" {...line} />
      <path d={`M${x + 24},${y + 32} V${y + 50} M${x + 46},${y + 32} V${y + 50}`} strokeWidth="7" strokeLinecap="round" {...line} />
    </g>
  );

  return (
    <svg ref={svgRef} className="bp-pup" viewBox="0 92 512 320" role="img" aria-label={`Peek the pup, ${brain.behaviour === "awake" ? brain.mood : brain.behaviour}`} data-behaviour={brain.behaviour} data-mood={brain.mood}>
      <defs>
        <clipPath id="bp-above">
          <rect x="-200" y="-400" width="912" height="786" />
        </clipPath>
        <clipPath id="bp-paws">
          <rect x="-200" y="-400" width="912" height="812" />
        </clipPath>
        {(["l", "r"] as const).map((s) => (
          <g key={s}>
            <clipPath id={`bp-eye-${s}`}>
              <ellipse cx={EYES[s].cx} cy={EYES[s].cy} rx="27" ry="34" />
            </clipPath>
            <clipPath id={`bp-wide-${s}`}>
              <ellipse cx={EYES[s].cx} cy={EYES[s].cy} rx="31.9" ry="40.1" />
            </clipPath>
          </g>
        ))}
      </defs>

      <g clipPath="url(#bp-above)">
        <g data-part="tail">
          <path d={TAIL} fill="none" stroke="var(--paper)" strokeWidth="38" strokeLinecap="round" />
          <path d={TAIL} fill="none" stroke="var(--ink)" strokeWidth="28" strokeLinecap="round" />
          <path d={TAIL} fill="none" stroke="var(--paper)" strokeWidth="14" strokeLinecap="round" />
        </g>
        <g data-part="head">
          <path d={DOME} strokeWidth="26" {...edge} />
          <path className="bp-hit" d={DOME} fill="var(--paper)" strokeWidth="14" {...line} />
          <g data-part="earL">
            <path d={EAR} fill="var(--ink)" stroke="var(--paper)" strokeWidth="9" strokeLinejoin="round" />
          </g>
          <g transform="translate(512 0) scale(-1 1)">
            <g data-part="earR">
              <path d={EAR} fill="var(--ink)" stroke="var(--paper)" strokeWidth="9" strokeLinejoin="round" />
            </g>
          </g>
          <ellipse data-part="cheekL" className="bp-cheek" cx="166" cy="326" rx="24" ry="14" fill="var(--blush)" />
          <ellipse data-part="cheekR" className="bp-cheek" cx="346" cy="326" rx="24" ry="14" fill="var(--blush)" />
          <Eye side="l" shape={face.l} />
          <Eye side="r" shape={face.r} />
          <g data-part="nose">
            <path d={NOSE} fill="var(--ink)" />
            <ellipse cx="247" cy="314" rx="7" ry="3.2" fill="var(--paper)" />
          </g>
          <g fill="none" strokeWidth="7" strokeLinecap="round" {...line}>
            <path className="bp-x" data-on={face.mouth === "w" ? "1" : "0"} d="M256,338 V344 M256,346 Q244,356 230,348 M256,346 Q268,356 282,348" />
            <path className="bp-x" data-on={face.mouth === "smile" ? "1" : "0"} d="M222,340 Q256,360 290,340 M256,338 V350" />
            <path className="bp-x" data-on={face.mouth === "frown" ? "1" : "0"} d="M256,338 V344 M256,346 Q244,338 230,350 M256,346 Q268,338 282,350" />
          </g>
          <ellipse className="bp-x" data-on={face.mouth === "o" ? "1" : "0"} cx="256" cy="351" rx="8" ry="9" fill="var(--ink)" />
          <ellipse
            className="bp-nosehit"
            cx="256"
            cy="322"
            rx="40"
            ry="30"
            fill="transparent"
            role="button"
            tabIndex={0}
            aria-label="Boop the nose"
            onPointerDown={(e) => {
              noseDown.current = { x: e.clientX, y: e.clientY };
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                send({ type: "boop", now: performance.now() });
              }
            }}
          />
        </g>
      </g>

      <g className="bp-z" data-on={brain.behaviour === "napping" ? "1" : "0"} aria-hidden="true">
        <text x="388" y="196">z</text>
        <text x="412" y="166">z</text>
        <text x="440" y="134">z</text>
      </g>

      <rect x="44" y="362" width="424" height="36" rx="18" strokeWidth="24" {...edge} />
      <rect className="bp-ledge" x="44" y="362" width="424" height="36" rx="18" style={{ fill: accent }} strokeWidth="12" {...line} />
      <g clipPath="url(#bp-paws)">
        {paw(50, 330, "pawL")}
        {paw(392, 324, "pawR")}
      </g>
      <g clipPath="url(#bp-above)">
        <g data-part="front">
          <g className="bp-x" data-on={face.tongue ? "1" : "0"}>
            <path d="M240,349 H272 V368 Q256,384 240,368 Z" fill="var(--blush)" strokeWidth="7" {...line} />
            <path d="M256,356 V370" strokeWidth="4.5" strokeLinecap="round" {...line} />
          </g>
        </g>
      </g>
    </svg>
  );
}
