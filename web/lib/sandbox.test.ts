import { describe, expect, it } from "vitest";
import { initial, pending, reduce, urgentState, type Action, type Model } from "./sandbox";

const run = (acts: Action[], m: Model = initial) => acts.reduce(reduce, m);

describe("script", () => {
  it("plays start, edit, permission, approve, finish, then loops", () => {
    let m = initial;
    m = reduce(m, { type: "script" });
    expect(m.sessions[0].state).toBe("working");
    m = reduce(m, { type: "script" });
    expect(m.sessions[0].activity).toContain("+12");
    m = reduce(m, { type: "script" });
    expect(m.sessions[0].state).toBe("needs");
    expect(m.sessions[0].request?.kind).toBe("permission");
    m = reduce(m, { type: "script" });
    expect(m.sessions[0].state).toBe("working");
    expect(m.sessions[0].request).toBeUndefined();
    m = reduce(m, { type: "script" });
    expect(m.sessions[0].state).toBe("done");
    m = reduce(m, { type: "script" });
    expect(m.sessions).toHaveLength(0);
    expect(m.paused).toBe(false);
  });

  it("stops for good once the reader acts", () => {
    const m = run([{ type: "script" }, { type: "start" }, { type: "script" }]);
    expect(m.paused).toBe(true);
    expect(m.sessions).toHaveLength(2);
  });
});

describe("permissions", () => {
  const asked = () => run([{ type: "start" }, { type: "permission" }]);

  it("approve returns the session to working", () => {
    const m = reduce(asked(), { type: "approve" });
    expect(m.sessions[0].state).toBe("working");
    expect(pending(m.sessions)).toHaveLength(0);
  });

  it("deny keeps the typed reason", () => {
    const m = reduce(asked(), { type: "deny", reason: "use a mock" });
    expect(m.sessions[0].state).toBe("working");
    expect(m.sessions[0].activity).toBe("Denied: use a mock");
  });

  it("always approves and lets later permissions through", () => {
    let m = reduce(asked(), { type: "always" });
    expect(m.always).toBe(true);
    m = reduce(m, { type: "permission" });
    expect(m.sessions[0].state).toBe("working");
    expect(pending(m.sessions)).toHaveLength(0);
  });
});

describe("questions and plans", () => {
  it("answering a question resumes work", () => {
    let m = run([{ type: "start" }, { type: "question" }]);
    expect(m.sessions[0].request?.kind).toBe("question");
    m = reduce(m, { type: "answer", id: m.sessions[0].id, option: "Vitest" });
    expect(m.sessions[0].state).toBe("working");
    expect(m.sessions[0].activity).toBe("Picked Vitest");
  });

  it("approving a plan starts work, keep planning sends it back", () => {
    const base = run([{ type: "start" }, { type: "plan" }]);
    const id = base.sessions[0].id;
    expect(base.sessions[0].request?.kind).toBe("plan");
    expect(reduce(base, { type: "planApprove", id }).sessions[0].activity).toBe("Building the plan");
    expect(reduce(base, { type: "planKeep", id }).sessions[0].activity).toBe("Revising the plan");
  });
});

describe("finish, fail and urgency", () => {
  it("finish and fail set the state and a sound cue", () => {
    const done = run([{ type: "start" }, { type: "finish" }]);
    expect(done.sessions[0].state).toBe("done");
    expect(done.cue?.kind).toBe("done");
    const failed = run([{ type: "start" }, { type: "fail" }]);
    expect(failed.sessions[0].state).toBe("failed");
    expect(failed.cue?.kind).toBe("fail");
  });

  it("picks the most urgent state: needs > failed > done > working > idle", () => {
    expect(urgentState([])).toBe("idle");
    const m = run([{ type: "start" }, { type: "start" }, { type: "start" }, { type: "fail" }, { type: "finish" }]);
    expect(m.sessions.map((s) => s.state)).toEqual(["working", "done", "failed"]);
    expect(urgentState(m.sessions)).toBe("failed");
    expect(urgentState(reduce(m, { type: "question" }).sessions)).toBe("needs");
    expect(urgentState(m.sessions.slice(0, 1))).toBe("working");
  });

  it("reset clears everything", () => {
    expect(run([{ type: "start" }, { type: "reset" }]).sessions).toHaveLength(0);
  });
});
