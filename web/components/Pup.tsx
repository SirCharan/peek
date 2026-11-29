import type { PupState } from "@/lib/sandbox";

// A port of the in-app drawing (Sources/Peek/Mascot.swift) in its 22x16 box.
// Mark coordinates (x 256 = centre, y 364 = ledge) map to points the same way the app does.
type Pose = { lift: number; open: number; happy: boolean; tilt: number; ear: number; wink: boolean };

const POSES: Record<PupState, Pose> = {
  idle: { lift: 0.55, open: 0.7, happy: false, tilt: 0, ear: -0.15, wink: true },
  working: { lift: 1, open: 1, happy: false, tilt: 0, ear: 1, wink: true },
  needs: { lift: 1, open: 1.2, happy: false, tilt: 0, ear: 0.45, wink: false },
  done: { lift: 1, open: 0, happy: true, tilt: 0, ear: 0.2, wink: true },
  failed: { lift: 1, open: 0, happy: false, tilt: 2.5, ear: -0.9, wink: true },
};

const ACCENT: Record<PupState, string | null> = {
  idle: null,
  working: null,
  needs: "var(--amber)",
  done: "var(--green)",
  failed: "var(--red)",
};

export function ringColor(s: PupState) {
  return ACCENT[s];
}

export default function Pup({ state, size = 2.6 }: { state: PupState; size?: number }) {
  const p = POSES[state];
  const baseY = 15 + (1 - p.lift) * 7;
  const m = (x: number, y: number, flip = false): [number, number] => [11 + (flip ? -1 : 1) * (x - 256) * 0.05, baseY + (y - 364) * 0.062];
  const pt = (q: [number, number]) => `${q[0].toFixed(2)},${q[1].toFixed(2)}`;
  const ears = [false, true].map((flip) => {
    const d = `M${pt(m(178, 194, flip))} C${pt(m(140, 174, flip))} ${pt(m(94, 206, flip))} ${pt(m(82, 262, flip))} C${pt(m(74, 302, flip))} ${pt(m(80, 340, flip))} ${pt(m(104, 342, flip))} C${pt(m(130, 344, flip))} ${pt(m(150, 302, flip))} ${pt(m(168, 262, flip))} Z`;
    const pv = m(176, 200, flip);
    const a = p.ear * (p.ear < 0 ? 14 : 15) * (flip ? -1 : 1);
    return { d, tf: `translate(${pv[0]} ${pv[1] + Math.max(0, -p.ear) * 1.4}) rotate(${a}) translate(${-pv[0]} ${-pv[1]})` };
  });
  const dome = `M${pt(m(122, 364))} C${pt(m(112, 262))} ${pt(m(156, 178))} ${pt(m(256, 176))} C${pt(m(356, 176))} ${pt(m(400, 262))} ${pt(m(390, 364))} Z`;
  const ey = baseY - 4.9;
  const ex = [8.4, 13.6];
  const arc = (x: number, lift: number) => `M${x - 1.8} ${ey + 0.7} Q${x} ${ey + 0.7 - lift} ${x + 1.8} ${ey + 0.7}`;
  const wide = p.open > 1;
  const rx = wide ? 2.3 : 1.9;
  const ry = 2.4 * p.open;
  const eyeCy = ey + (1 - Math.min(p.open, 1)) * 0.9;
  const ring = ACCENT[state];

  const eye = (x: number, key: string) => (
    <g key={key} className="pup-eye">
      <ellipse cx={x} cy={eyeCy} rx={rx} ry={ry} fill="var(--ink)" />
      <circle cx={x - 0.7 - rx * 0.25 + 0.8} cy={eyeCy - ry * 0.3} r={0.8} fill="var(--paper)" />
    </g>
  );

  return (
    <svg
      className="pup"
      viewBox="0 0 22 16"
      width={22 * size}
      height={16 * size}
      aria-hidden="true"
      focusable="false"
    >
      <rect x="0" y="15" width="22" height="1" fill={ring ?? "var(--ring-idle)"} />
      <clipPath id="pup-clip">
        <rect x="0" y="0" width="22" height="15" />
      </clipPath>
      <g clipPath="url(#pup-clip)">
        <g transform={`rotate(${p.tilt} 11 ${baseY})`}>
          {ears.map((e, i) => (
            <path key={i} d={e.d} transform={e.tf} fill="var(--surface-2)" stroke="var(--paper)" strokeWidth="0.6" strokeLinejoin="round" />
          ))}
          <path d={dome} fill="var(--paper)" />
          {[6.6, 15.4].map((x) => (
            <ellipse key={x} cx={x} cy={baseY - 1.8} rx="1.2" ry="0.7" fill="var(--blush)" />
          ))}
          {p.happy ? (
            <>
              <path d={arc(ex[0], 2.8)} fill="none" stroke="var(--ink)" strokeWidth="1.2" strokeLinecap="round" />
              <path d={arc(ex[1], 2.8)} fill="none" stroke="var(--ink)" strokeWidth="1.2" strokeLinecap="round" />
            </>
          ) : p.open === 0 ? (
            <>
              <path d={`M${ex[0] - 1.8} ${ey + 0.4} L${ex[0] + 1.8} ${ey - 0.4}`} stroke="var(--ink)" strokeWidth="1.2" strokeLinecap="round" />
              <path d={`M${ex[1] - 1.8} ${ey - 0.4} L${ex[1] + 1.8} ${ey + 0.4}`} stroke="var(--ink)" strokeWidth="1.2" strokeLinecap="round" />
            </>
          ) : (
            <>
              <g className="pup-gaze">{eye(ex[0], "l")}</g>
              {p.wink ? (
                <path d={arc(ex[1], p.open < 0.9 ? 1 : 2.8)} fill="none" stroke="var(--ink)" strokeWidth="1.2" strokeLinecap="round" />
              ) : (
                <g className="pup-gaze">{eye(ex[1], "r")}</g>
              )}
            </>
          )}
          <ellipse cx="11" cy={baseY - 2.1} rx="1.4" ry="1" fill="var(--ink)" />
        </g>
      </g>
      {[1.5, 17.2].map((x) => (
        <rect key={x} x={x} y="11.6" width="3.4" height="3.6" rx="1.6" fill="var(--paper)" stroke="var(--ink)" strokeWidth="0.5" />
      ))}
    </svg>
  );
}
