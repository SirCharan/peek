import { describe, expect, it } from "vitest";
import { initBrain, step, T, type Brain, type BrainEvent } from "./pupBrain";

const run = (s: Brain, ...es: BrainEvent[]) => es.reduce(step, s);

describe("pup brain", () => {
  it("naps after the idle timeout, not before", () => {
    const s = initBrain(0);
    expect(step(s, { type: "tick", now: T.napAfter - 1 }).behaviour).toBe("awake");
    expect(step(s, { type: "tick", now: T.napAfter }).behaviour).toBe("napping");
  });

  it("stays awake while working or needing you", () => {
    for (const mood of ["working", "needs"] as const) {
      const s = run(initBrain(0), { type: "mood", now: 0, mood }, { type: "tick", now: T.napAfter * 3 });
      expect(s.behaviour).toBe("awake");
    }
  });

  it("any input wakes it with a start", () => {
    const napping = step(initBrain(0), { type: "tick", now: 9000 });
    const s = step(napping, { type: "input", now: 9500 });
    expect(s.behaviour).toBe("awake");
    expect(s.wokeAt).toBe(9500);
    expect(step(s, { type: "tick", now: 9500 + T.napAfter - 1 }).behaviour).toBe("awake");
  });

  it("boop reacts, then settles back to awake", () => {
    const s = step(initBrain(0), { type: "boop", now: 100 });
    expect(s.behaviour).toBe("booped");
    expect(s.boopedAt).toBe(100);
    expect(step(s, { type: "tick", now: 100 + T.boop - 1 }).behaviour).toBe("booped");
    expect(step(s, { type: "tick", now: 100 + T.boop }).behaviour).toBe("awake");
  });

  it("boop wakes a napping pup", () => {
    const s = run(initBrain(0), { type: "tick", now: 9000 }, { type: "boop", now: 9100 });
    expect(s.behaviour).toBe("booped");
  });

  it("petting starts after a couple of strokes and stops gently", () => {
    let s = step(initBrain(0), { type: "petStroke", now: 100 });
    expect(s.behaviour).toBe("awake");
    s = step(s, { type: "petStroke", now: 300 });
    expect(s.behaviour).toBe("petted");
    s = step(s, { type: "tick", now: 300 + T.petIdle - 1 });
    expect(s.behaviour).toBe("petted");
    s = step(s, { type: "tick", now: 300 + T.petIdle });
    expect(s.behaviour).toBe("awake");
    expect(s.strokes).toBe(0);
  });

  it("ducks on a fast scroll and comes back up", () => {
    let s = step(initBrain(0), { type: "scroll", now: 100, velocity: 0.4 });
    expect(s.behaviour).toBe("awake");
    s = step(s, { type: "scroll", now: 200, velocity: -T.fastScroll * 2 });
    expect(s.behaviour).toBe("ducking");
    s = step(s, { type: "scroll", now: 300, velocity: 0.2 });
    expect(s.behaviour).toBe("ducking");
    expect(step(s, { type: "tick", now: 200 + T.duck }).behaviour).toBe("awake");
  });

  it("changes mood directly and through toys", () => {
    expect(step(initBrain(0), { type: "mood", now: 0, mood: "failed" }).mood).toBe("failed");
    expect(step(initBrain(0), { type: "toy", now: 0, toy: "bone" }).mood).toBe("needs");
    expect(step(initBrain(0), { type: "toy", now: 0, toy: "scroll" }).mood).toBe("needs");
    const ball = step(initBrain(0), { type: "toy", now: 0, toy: "ball" });
    expect(ball.mood).toBe("working");
    expect(step(ball, { type: "tick", now: T.ballDone }).mood).toBe("done");
  });

  it("a mood change cancels the ball's pending done", () => {
    const s = run(initBrain(0), { type: "toy", now: 0, toy: "ball" }, { type: "mood", now: 10, mood: "failed" }, { type: "tick", now: T.ballDone });
    expect(s.mood).toBe("failed");
  });

  it("reduced motion: no nap, no duck, and it calms a napping pup", () => {
    const r = step(initBrain(0), { type: "reduced", value: true });
    expect(r.reduced).toBe(true);
    expect(step(r, { type: "tick", now: T.napAfter * 2 }).behaviour).toBe("awake");
    expect(step(r, { type: "scroll", now: 10, velocity: 10 }).behaviour).toBe("awake");
    const napping = step(initBrain(0), { type: "tick", now: 9000 });
    expect(step(napping, { type: "reduced", value: true }).behaviour).toBe("awake");
  });
});
