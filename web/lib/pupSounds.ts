import { asset } from "./base";

// Soft pup noises from a few oscillators, plus the app's real alert wavs. Created on first use,
// which is always after the reader turns sound on (a user gesture), so nothing autoplays.

type Alert = "needs" | "done" | "fail";

export function createSounds() {
  let ctx: AudioContext | null = null;
  const wavs: Partial<Record<Alert, HTMLAudioElement>> = {};
  const ac = () => (ctx ??= new AudioContext());

  function tone(type: OscillatorType, from: number, to: number, dur: number, peak: number, at = 0) {
    const c = ac();
    const t = c.currentTime + at;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(from, t);
    o.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(c.destination);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  return {
    boop: () => tone("sine", 620, 1240, 0.14, 0.18),
    pet: () => {
      tone("triangle", 330, 392, 0.16, 0.06);
      tone("triangle", 392, 349, 0.18, 0.05, 0.12);
    },
    snore: () => {
      const c = ac();
      const t = c.currentTime;
      const len = 1.4;
      const buf = c.createBuffer(1, Math.floor(c.sampleRate * len), c.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const src = c.createBufferSource();
      const lp = c.createBiquadFilter();
      const g = c.createGain();
      src.buffer = buf;
      lp.type = "lowpass";
      lp.frequency.setValueAtTime(260, t);
      lp.frequency.linearRampToValueAtTime(520, t + len * 0.6);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.07, t + len * 0.55);
      g.gain.linearRampToValueAtTime(0.0001, t + len);
      src.connect(lp).connect(g).connect(c.destination);
      src.start(t);
    },
    alert: (name: Alert) => {
      const a = (wavs[name] ??= new Audio(asset(`/sounds/${name}.wav`)));
      a.currentTime = 0;
      void a.play().catch(() => {});
    },
  };
}

export type Sounds = ReturnType<typeof createSounds>;
