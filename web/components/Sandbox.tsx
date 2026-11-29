"use client";

import { useCallback, useEffect, useReducer, useRef, useState } from "react";
import { asset } from "@/lib/base";
import { initial, pending, reduce, urgentState, type Action, type PupState, type Session } from "@/lib/sandbox";
import Pup, { ringColor } from "./Pup";

const WORD: Record<PupState, string> = { idle: "idle", working: "working", needs: "needs you", done: "done", failed: "failed" };

const HOTKEYS: Record<string, [string, Action | "card" | "sound"]> = {
  KeyJ: ["J", { type: "jump" }],
  KeyA: ["A", { type: "approve" }],
  KeyD: ["D", { type: "deny" }],
  KeyP: ["P", "card"],
  KeyM: ["M", "sound"],
};

function Dot({ state }: { state: PupState }) {
  const c = ringColor(state);
  return <span className="dot" style={c ? { boxShadow: `0 0 0 1.5px var(--notch), 0 0 0 3px ${c}` } : undefined} aria-hidden="true" />;
}

function Request({ s, send }: { s: Session; send: (a: Action) => void }) {
  const [reason, setReason] = useState("");
  const r = s.request;
  if (!r) return null;
  if (r.kind === "permission") {
    return (
      <div className="req">
        <p className="req-text">
          Run <code>{r.detail}</code>?
        </p>
        <div className="btns">
          <button className="btn solid" onClick={() => send({ type: "approve", id: s.id })}>Approve</button>
          <button className="btn" onClick={() => send({ type: "always", id: s.id })}>Always</button>
        </div>
        <form
          className="deny"
          onSubmit={(e) => {
            e.preventDefault();
            send({ type: "deny", id: s.id, reason });
            setReason("");
          }}
        >
          <label className="sr-only" htmlFor={`why-${s.id}`}>Reason for denying</label>
          <input id={`why-${s.id}`} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Reason (optional)" maxLength={60} />
          <button className="btn danger" type="submit">Deny</button>
        </form>
      </div>
    );
  }
  if (r.kind === "question") {
    return (
      <div className="req">
        <p className="req-text">{r.question}</p>
        <div className="btns">
          {r.options.map((o) => (
            <button key={o} className="btn" onClick={() => send({ type: "answer", id: s.id, option: o })}>{o}</button>
          ))}
        </div>
      </div>
    );
  }
  return (
    <div className="req">
      <pre className="plan">{r.plan}</pre>
      <div className="btns">
        <button className="btn solid" onClick={() => send({ type: "planApprove", id: s.id })}>Approve</button>
        <button className="btn" onClick={() => send({ type: "planKeep", id: s.id })}>Keep planning</button>
      </div>
    </div>
  );
}

export default function Sandbox() {
  const [m, dispatch] = useReducer(reduce, initial);
  const pupRef = useRef<HTMLSpanElement>(null);
  const pointer = useRef<string>("mouse");
  const audio = useRef<Record<string, HTMLAudioElement>>({});

  const send = useCallback((a: Action) => dispatch(a), []);
  const urgent = urgentState(m.sessions);

  // Scripted loop. Reduced motion shows a still frame instead of looping.
  useEffect(() => {
    if (m.paused) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (still) {
      if (m.scriptStep === 0) for (let i = 0; i < 3; i++) dispatch({ type: "script" });
      return;
    }
    const t = setTimeout(() => dispatch({ type: "script" }), m.scriptStep === 0 ? 900 : 2300);
    return () => clearTimeout(t);
  }, [m.paused, m.scriptStep]);

  // Sounds for needs / done / fail, only when the reader switched them on.
  useEffect(() => {
    if (!m.cue || !m.soundOn) return;
    const k = m.cue.kind;
    const a = (audio.current[k] ??= new Audio(asset(`/sounds/${k}.wav`)));
    a.currentTime = 0;
    a.play().catch(() => {});
  }, [m.cue, m.soundOn]);

  // Hotkeys: Control+Option+J/A/D/P/M. Esc closes the card.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") return dispatch({ type: "close" });
      if (!e.ctrlKey || !e.altKey) return;
      const hit = HOTKEYS[e.code];
      if (!hit) return;
      e.preventDefault();
      const act = hit[1];
      dispatch(act === "card" ? { type: "toggleCard" } : act === "sound" ? { type: "toggleSound" } : act);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // The open eye follows the cursor. Full deflection from 200px away.
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const el = pupRef.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width / 2);
      const dy = e.clientY - (r.top + r.height / 2);
      const d = Math.hypot(dx, dy) || 1;
      const k = Math.min(1, d / 200);
      el.style.setProperty("--gx", String((dx / d) * k));
      el.style.setProperty("--gy", String((-dy / d) * k));
    };
    window.addEventListener("pointermove", onMove);
    return () => window.removeEventListener("pointermove", onMove);
  }, []);

  const shown = m.sessions.slice(0, 5);
  const alerts = pending(m.sessions).length;

  return (
    <>
      <div
        className={`notch ${m.open ? "open" : ""}`}
        data-state={urgent}
        onPointerEnter={(e) => e.pointerType === "mouse" && dispatch({ type: "open" })}
        onPointerLeave={(e) => e.pointerType === "mouse" && dispatch({ type: "close" })}
      >
        <button
          className="notch-bar"
          aria-expanded={m.open}
          aria-controls="notch-card"
          aria-label={`Peek: ${m.sessions.length} sessions, pup is ${WORD[urgent]}. ${m.open ? "Close" : "Open"} the card`}
          onPointerDown={(e) => (pointer.current = e.pointerType)}
          onClick={(e) => {
            // A mouse already opened it on hover, so a click keeps it open. Keyboard and touch toggle.
            if (pointer.current === "mouse" && e.detail > 0) dispatch({ type: "open" });
            else dispatch({ type: "toggleCard" });
            pointer.current = "key";
          }}
        >
          <span className="pup-wrap" ref={pupRef}>
            <Pup state={urgent} />
          </span>
          <span className="bar-right">
            {m.sessions.slice(0, 4).map((s) => (
              <Dot key={s.id} state={s.state} />
            ))}
            <span className="count">{m.sessions.length}</span>
          </span>
        </button>

        {m.open && (
          <div id="notch-card" className="card" role="region" aria-label="Peek sessions">
            {shown.length === 0 && <p className="empty">No sessions. I&apos;m napping. Start one from the buttons below.</p>}
            {shown.map((s) => (
              <div key={s.id} className={`row ${m.focusId === s.id ? "focused" : ""}`}>
                <button className="row-main" onClick={() => send({ type: "jump", id: s.id })} aria-label={`Jump to the terminal for ${s.title}`}>
                  <Dot state={s.state} />
                  <span className="row-title">{s.title}</span>
                  <span className="row-state" data-state={s.state}>{WORD[s.state]}</span>
                  <span className="row-act">{s.activity}</span>
                  <span className="row-ctx">{s.ctx}%</span>
                </button>
                <Request s={s} send={send} />
              </div>
            ))}
            <div className="card-foot">
              <span>5-hour 42% · week 18% (demo numbers)</span>
              <button className="link" onClick={() => send({ type: "toggleCard" })}>Close</button>
            </div>
          </div>
        )}
      </div>

      <div className="controls" role="group" aria-label="Notch sandbox controls">
        <p className="say" role="status" aria-live="polite">
          <span className="say-who">Pup:</span> {m.say}
          {alerts > 0 && <span className="sr-only"> {alerts} waiting.</span>}
        </p>
        <div className="ctl-row">
          <button className="btn" onClick={() => send({ type: "start" })}>Start a session</button>
          <button className="btn" onClick={() => send({ type: "permission" })}>Ask permission</button>
          <button className="btn" onClick={() => send({ type: "question" })}>Ask a question</button>
          <button className="btn" onClick={() => send({ type: "plan" })}>Show a plan</button>
          <button className="btn" onClick={() => send({ type: "finish" })}>Finish one</button>
          <button className="btn" onClick={() => send({ type: "fail" })}>Fail one</button>
          <button className="btn ghost" onClick={() => send({ type: "reset" })}>Reset</button>
          <button className="btn ghost" onClick={() => send({ type: "replay" })}>Replay show</button>
          <button className="btn ghost" aria-pressed={m.soundOn} onClick={() => send({ type: "toggleSound" })}>
            Sound: {m.soundOn ? "on" : "off"}
          </button>
        </div>
        <p className="legend" aria-label="Hotkeys">
          <span className="legend-lead">Hotkeys, while this page has focus:</span>
          <span><kbd>Ctrl</kbd> <kbd>Opt</kbd> <kbd>J</kbd> jump</span>
          <span><kbd>A</kbd> allow</span>
          <span><kbd>D</kbd> deny</span>
          <span><kbd>P</kbd> card</span>
          <span><kbd>M</kbd> mute</span>
        </p>
      </div>
    </>
  );
}
