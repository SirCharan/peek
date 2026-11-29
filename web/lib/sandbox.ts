// Pure state reducer for the notch sandbox. No React, no DOM, no timers.

export type PupState = "idle" | "working" | "needs" | "done" | "failed";

export type Request =
  | { kind: "permission"; tool: string; detail: string }
  | { kind: "question"; question: string; options: string[] }
  | { kind: "plan"; plan: string };

export type Session = {
  id: number;
  title: string;
  state: PupState;
  /** Current tool or latest edit, e.g. "Bash npm test" or "auth.ts +12 −3". */
  activity: string;
  ctx: number;
  request?: Request;
};

export type Cue = { kind: "needs" | "done" | "fail"; n: number };

export type Model = {
  sessions: Session[];
  nextId: number;
  /** True once the reader pressed Always: later permissions are allowed on arrival. */
  always: boolean;
  open: boolean;
  soundOn: boolean;
  /** The scripted loop stops for good once the reader touches anything. */
  paused: boolean;
  scriptStep: number;
  cue: Cue | null;
  /** Row the reader jumped to (pretend terminal jump). */
  focusId: number | null;
  /** What the pup says about the latest change; read out through an aria-live region. */
  say: string;
};

export type Action =
  | { type: "script" }
  | { type: "replay" }
  | { type: "start" }
  | { type: "permission" }
  | { type: "question" }
  | { type: "plan" }
  | { type: "finish" }
  | { type: "fail" }
  | { type: "reset" }
  | { type: "approve"; id?: number }
  | { type: "deny"; id?: number; reason?: string }
  | { type: "always"; id?: number }
  | { type: "answer"; id: number; option: string }
  | { type: "planApprove"; id: number }
  | { type: "planKeep"; id: number }
  | { type: "jump"; id?: number }
  | { type: "open" }
  | { type: "close" }
  | { type: "toggleCard" }
  | { type: "toggleSound" };

export const initial: Model = {
  sessions: [],
  nextId: 1,
  always: false,
  open: false,
  soundOn: false,
  paused: false,
  scriptStep: 0,
  cue: null,
  focusId: null,
  say: "Nothing is running. I'm napping.",
};

const TITLES = ["Fix login redirect", "Add dark mode toggle", "Refactor billing hooks", "Write release notes", "Trim the bundle"];
const EDITS = ["auth.ts +12 −3", "theme.css +24 −0", "billing.ts +8 −21", "NOTES.md +14 −2", "vite.config.ts +3 −1"];
const TOOLS = ["Read auth.ts", "Grep useTheme", "Bash npm test", "Edit billing.ts", "Read package.json"];

const URGENCY: Record<PupState, number> = { needs: 4, failed: 3, done: 2, working: 1, idle: 0 };

/** The state the pup and the ledge show: the most urgent one across sessions. */
export function urgentState(sessions: Session[]): PupState {
  let best: PupState = "idle";
  for (const s of sessions) if (URGENCY[s.state] > URGENCY[best]) best = s.state;
  return best;
}

/** Sessions with a pending request, oldest first. */
export function pending(sessions: Session[]): Session[] {
  return sessions.filter((s) => s.request);
}

function patch(m: Model, id: number, p: Partial<Session>): Session[] {
  return m.sessions.map((s) => (s.id === id ? { ...s, ...p } : s));
}

function cue(m: Model, kind: Cue["kind"]): Cue {
  return { kind, n: (m.cue?.n ?? 0) + 1 };
}

function addSession(m: Model): Model {
  const i = (m.nextId - 1) % TITLES.length;
  const s: Session = { id: m.nextId, title: TITLES[i], state: "working", activity: TOOLS[i], ctx: 18 + ((m.nextId * 13) % 40) };
  return { ...m, sessions: [...m.sessions, s], nextId: m.nextId + 1, say: `A new session, "${s.title}". I'm on it.` };
}

/** The session a finish/fail/request applies to: newest one still going, else none. */
function target(m: Model, want: (s: Session) => boolean): Session | undefined {
  for (let i = m.sessions.length - 1; i >= 0; i--) if (want(m.sessions[i])) return m.sessions[i];
  return undefined;
}

function request(m: Model, req: Request, say: string): Model {
  let t = target(m, (s) => s.state === "working" && !s.request);
  if (!t) {
    m = addSession(m);
    t = m.sessions[m.sessions.length - 1];
  }
  if (req.kind === "permission" && m.always) {
    return { ...m, sessions: patch(m, t.id, { activity: req.detail }), say: `You said Always, so I let "${req.detail}" through.` };
  }
  return {
    ...m,
    sessions: patch(m, t.id, { state: "needs", request: req }),
    open: true,
    cue: cue(m, "needs"),
    say,
  };
}

function resolve(m: Model, id: number, activity: string, say: string): Model {
  return { ...m, sessions: patch(m, id, { state: "working", request: undefined, activity }), say };
}

function firstPermission(m: Model, id?: number): Session | undefined {
  return m.sessions.find((s) => s.request?.kind === "permission" && (id === undefined || s.id === id));
}

/** The loop the page plays until the reader takes over. Step numbers wrap. */
const SCRIPT: Array<(m: Model) => Model> = [
  (m) => addSession(m),
  (m) => ({ ...m, sessions: patch(m, m.sessions[0]?.id ?? 0, { activity: EDITS[0], ctx: 31 }), say: "I'm editing auth.ts." }),
  (m) => request(m, { kind: "permission", tool: "Bash", detail: "Bash npm test" }, 'I need a yes or no: run "npm test"?'),
  (m) => ({ ...reduce(m, { type: "approve" }), open: false }),
  (m) => reduce(m, { type: "finish" }),
  () => initial,
];

export function reduce(m: Model, a: Action): Model {
  switch (a.type) {
    case "script": {
      if (m.paused) return m;
      const step = m.scriptStep % SCRIPT.length;
      const keep = { soundOn: m.soundOn, open: m.open };
      const next = SCRIPT[step](m);
      return { ...next, ...(step === SCRIPT.length - 1 ? keep : {}), paused: false, scriptStep: step + 1 };
    }
    case "replay":
      return { ...initial, soundOn: m.soundOn, say: "Replaying my little show." };
    case "toggleSound":
      return { ...m, soundOn: !m.soundOn, say: m.soundOn ? "Sounds off." : "Sounds on. I'll chime for needs and done." };
    case "open":
      return { ...m, open: true };
    case "close":
      return pending(m.sessions).length ? m : { ...m, open: false };
    default:
      break;
  }

  // Everything below is a reader action, so the script hands over.
  m = { ...m, paused: true };
  switch (a.type) {
    case "start":
      return addSession(m);
    case "permission": {
      const n = m.nextId;
      return request(m, { kind: "permission", tool: "Bash", detail: n % 2 ? "Bash npm test" : "Edit billing.ts" }, "I need a yes or no on a permission.");
    }
    case "question":
      return request(
        m,
        { kind: "question", question: "Which test runner should I set up?", options: ["Vitest", "Jest", "Node's built-in"] },
        "I have a multiple-choice question for you.",
      );
    case "plan":
      return request(
        m,
        { kind: "plan", plan: "1. Move the redirect into one helper.\n2. Cover it with two tests.\n3. Delete the old copy." },
        "I wrote a plan. Approve it or send me back to think.",
      );
    case "finish": {
      const t = target(m, (s) => s.state === "working" || s.state === "needs");
      if (!t) return { ...m, say: "Nothing to finish yet. Start a session." };
      return { ...m, sessions: patch(m, t.id, { state: "done", request: undefined, activity: EDITS[(t.id - 1) % EDITS.length] }), cue: cue(m, "done"), say: `"${t.title}" is done.` };
    }
    case "fail": {
      const t = target(m, (s) => s.state === "working" || s.state === "needs");
      if (!t) return { ...m, say: "Nothing to fail yet. Start a session." };
      return { ...m, sessions: patch(m, t.id, { state: "failed", request: undefined, activity: "Bash npm test exited 1" }), cue: cue(m, "fail"), say: `"${t.title}" failed. Ouch.` };
    }
    case "reset":
      return { ...initial, soundOn: m.soundOn, paused: true, say: "Cleared. Nothing is running." };
    case "approve": {
      const t = firstPermission(m, a.id);
      return t ? resolve(m, t.id, (t.request as { detail: string }).detail, "Approved. Back to work.") : m;
    }
    case "deny": {
      const t = firstPermission(m, a.id);
      if (!t) return m;
      const why = a.reason?.trim();
      return resolve(m, t.id, why ? `Denied: ${why}` : "Denied", why ? `Denied. I'll remember: ${why}` : "Denied. I'll find another way.");
    }
    case "always": {
      const t = firstPermission(m, a.id);
      if (!t) return m;
      return { ...resolve(m, t.id, (t.request as { detail: string }).detail, "Always allowed. I won't ask again."), always: true };
    }
    case "answer": {
      const t = m.sessions.find((s) => s.id === a.id && s.request?.kind === "question");
      return t ? resolve(m, t.id, `Picked ${a.option}`, `You picked ${a.option}.`) : m;
    }
    case "planApprove": {
      const t = m.sessions.find((s) => s.id === a.id && s.request?.kind === "plan");
      return t ? resolve(m, t.id, "Building the plan", "Plan approved. Starting now.") : m;
    }
    case "planKeep": {
      const t = m.sessions.find((s) => s.id === a.id && s.request?.kind === "plan");
      return t ? resolve(m, t.id, "Revising the plan", "Sent back to keep planning.") : m;
    }
    case "jump": {
      const t = a.id !== undefined ? m.sessions.find((s) => s.id === a.id) : (m.sessions.find((s) => s.request) ?? m.sessions[m.sessions.length - 1]);
      if (!t) return { ...m, say: "No session to jump to." };
      return { ...m, open: true, focusId: t.id, say: `Jumped to the terminal for "${t.title}". (Pretend, this is a demo.)` };
    }
    case "toggleCard":
      return { ...m, open: !m.open };
    default:
      return m;
  }
}
