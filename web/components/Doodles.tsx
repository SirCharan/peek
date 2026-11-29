// Doodles drawn in code, in the pup's line style: round caps, a little wobble, paper on ink.

const HEAD = "M122,364 C112,262 156,178 256,176 C356,176 400,262 390,364 Z";
const EAR = "M178,194 C140,174 94,206 82,262 C74,302 80,340 104,342 C130,344 150,302 168,262 Z";

/** The pup's head at small size: one open eye, one wink. x, y is the middle of its chin. */
export function MiniPup({ x, y, s = 0.16 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s}) translate(-256 -364)`} className="mini">
      <path d={HEAD} fill="var(--paper)" stroke="var(--ink)" strokeWidth="14" strokeLinejoin="round" />
      <path d={EAR} fill="var(--ink)" stroke="var(--paper)" strokeWidth="12" strokeLinejoin="round" />
      <path d={EAR} transform="translate(512 0) scale(-1 1)" fill="var(--ink)" stroke="var(--paper)" strokeWidth="12" strokeLinejoin="round" />
      <ellipse cx="206" cy="284" rx="27" ry="34" fill="var(--ink)" />
      <circle cx="200" cy="274" r="10" fill="var(--paper)" />
      <path d="M277.6,296 Q306,238.7 334.4,296" fill="none" stroke="var(--ink)" strokeWidth="14" strokeLinecap="round" />
      <path d="M234,312 Q256,304 278,312 Q278,330 256,338 Q234,330 234,312 Z" fill="var(--ink)" />
      <ellipse cx="166" cy="324" rx="24" ry="14" fill="var(--blush)" />
      <ellipse cx="346" cy="324" rx="24" ry="14" fill="var(--blush)" />
    </g>
  );
}

export function Bubble() {
  return (
    <svg className="bubble-line" viewBox="0 0 400 200" preserveAspectRatio="none" aria-hidden="true">
      <path d="M34,14 C120,6 280,8 368,18 C390,22 396,44 394,90 C392,130 386,150 360,156 C320,162 300,163 290,163 L330,196 L250,162 C170,162 70,160 26,150 C8,142 5,98 8,52 C10,26 18,16 34,14 Z" />
    </svg>
  );
}

export function Squiggle({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 92 24" aria-hidden="true">
      <path d="M4,12 C14,2 22,22 32,12 C42,2 50,22 60,12 C70,2 78,22 88,12" />
    </svg>
  );
}

/** Claude Code fires a hook, the pup hears it. */
export function HowDoodle() {
  return (
    <svg className="doodle how-doodle" viewBox="0 0 340 130" role="img" aria-label="A terminal sends a hook to the pup">
      <path d="M14,24 C60,20 110,22 132,25 C135,56 134,88 131,108 C92,111 52,110 15,106 C12,80 12,50 14,24 Z" />
      <path d="M14,40 C54,38 96,40 132,41" />
      <path d="M32,62 L46,72 L32,82 M54,84 C62,83 70,84 78,84" />
      <path d="M150,66 C176,50 196,82 220,64 C232,56 240,60 248,66 M234,52 C242,58 247,63 250,67 C244,71 238,75 232,82" />
      <MiniPup x={296} y={110} s={0.2} />
      <path d="M264,108 C284,106 312,107 330,108" />
    </svg>
  );
}

const frame = "M8,10 C70,6 140,8 192,11 C195,50 194,96 191,130 C130,134 66,133 9,129 C6,92 6,46 8,10 Z";

export function Panel1() {
  // notch-tasks: dots and a count in the menu bar, one Mac.
  return (
    <svg className="doodle" viewBox="0 0 200 140" aria-hidden="true">
      <path d={frame} />
      <path d="M20,34 C80,32 120,35 180,33" />
      <path className="ink" d="M66,34 C66,52 70,58 82,58 L118,58 C130,58 134,52 134,34" />
      <circle className="dot-fill" cx="86" cy="46" r="3.5" />
      <circle className="dot-fill" cx="98" cy="46" r="3.5" />
      <circle className="dot-amber" cx="110" cy="46" r="3.5" />
      <path d="M78,86 C96,84 120,85 134,86 C133,98 132,108 130,114 C112,116 94,116 78,114 C76,104 76,94 78,86 Z M70,120 C96,121 122,121 142,120" />
    </svg>
  );
}

export function Panel2() {
  // the idea: share it, built on official hooks.
  return (
    <svg className="doodle" viewBox="0 0 200 140" aria-hidden="true">
      <path d={frame} />
      <path d="M100,26 C84,26 74,38 76,52 C77,62 86,66 88,76 L112,76 C114,66 123,62 124,52 C126,38 116,26 100,26 Z M90,84 C96,85 104,85 110,84 M92,92 C97,93 103,93 108,92" />
      <path d="M62,40 L52,36 M138,40 L148,36 M60,58 L48,60 M140,58 L152,60" />
      <MiniPup x={100} y={128} s={0.12} />
    </svg>
  );
}

export function Panel3() {
  // first answer wins: notch card and terminal, one tick.
  return (
    <svg className="doodle" viewBox="0 0 200 140" aria-hidden="true">
      <path d={frame} />
      <path d="M22,30 C46,29 70,30 86,31 C87,54 86,74 85,86 C64,88 42,88 23,86 C21,68 21,48 22,30 Z" />
      <path className="ink-amber" d="M34,56 L46,68 L72,42" />
      <path d="M114,30 C140,29 164,30 180,31 C181,54 180,74 179,86 C158,88 136,88 115,86 C113,68 113,48 114,30 Z M124,52 L134,58 L124,64 M140,66 C146,65 152,66 158,66" />
      <path d="M54,94 C60,108 80,116 100,118 C120,116 140,108 146,94" />
    </svg>
  );
}

export function Panel4() {
  // built with agents: a plan, then a phase at a time, each one checked.
  return (
    <svg className="doodle" viewBox="0 0 200 140" aria-hidden="true">
      <path d={frame} />
      <path d="M56,24 C82,23 112,24 132,25 C133,62 132,98 131,120 C106,122 80,122 57,120 C55,88 55,52 56,24 Z" />
      <path className="ink-green" d="M66,46 L72,52 L82,40 M66,72 L72,78 L82,66 M66,98 L72,104 L82,92" />
      <path d="M90,47 C102,46 112,47 120,47 M90,73 C100,72 110,73 120,73 M90,99 C98,98 106,99 114,99" />
      <path d="M150,104 L172,40 C175,34 182,36 181,42 L160,108 L150,114 Z" />
    </svg>
  );
}
