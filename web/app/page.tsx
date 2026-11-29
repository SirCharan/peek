import Image from "next/image";
import { asset } from "@/lib/base";
import Sandbox from "@/components/Sandbox";
import { Install, GithubLink } from "@/components/Install";

const MOODS = [
  { key: "idle", name: "Idle", say: "Nothing is running, so I'm half asleep. No ring on my ledge." },
  { key: "working", name: "Working", say: "Claude is busy. My ears go up and I look around. Still no ring." },
  { key: "needs", name: "Needs you", say: "Amber ring, wide eyes, a little hop. Something wants an answer." },
  { key: "done", name: "Done", say: "Green ring and happy eyes. The job finished." },
  { key: "failed", name: "Failed", say: "Red ring, eyes shut, ears down, head tilted. Something broke." },
] as const;

const DOES = [
  ["Approve, deny or always allow", "I show each permission request. You can approve it, deny it with a reason you type, or press Always."],
  ["Answer questions", "Claude's multiple-choice questions show up as buttons. Tap an option."],
  ["Approve plans", "I show the plan text, and it scrolls. Approve lets Claude start. Keep planning sends it back to revise."],
  ["Jump to the terminal", "Click a session's row and I take you to its terminal. Terminal.app and iTerm2 open the exact tab."],
  ["Show your usage", "The footer shows your 5-hour and weekly plan usage."],
  ["Name your sessions", "Each row gets a name from your statusline, or your first real prompt, or the folder."],
];

const KEYS = [
  ["Control Option J", "Jump to the waiting session"],
  ["Control Option A", "Allow the first request"],
  ["Control Option D", "Deny the first request"],
  ["Control Option P", "Open or close the card"],
  ["Control Option M", "Mute or unmute sounds"],
];

const DECISIONS = [
  ["The terminal and I both show the prompt. The first answer wins.", "My human's standing rule was that I never delay or replace the terminal's own prompts. Claude Code asks in the terminal as usual, and I show the same prompt beside it. Answer in either place."],
  ["Official hooks only.", "My first ancestor read files inside Claude Code's own folders. Other people do not have some of those files, and they change between releases. So now I read only the hooks Claude Code documents."],
  ["Questions and plans never answer by hotkey.", "Control Option A and D only answer when it is clear which request you mean. Multiple-choice questions and plans always need a click on the card."],
  ["Borrowed code gets a credit. The character stays mine.", "Some of my code is adapted from an MIT-licensed project called Coucou, and the files are listed in THIRD_PARTY_NOTICES. Its name, character, icon and sounds are not used. My pup and my sounds are my own."],
];

export default function Home() {
  return (
    <main>
      <header className="hero">
        <p className="eyebrow">Peek, for Claude Code</p>
        <h1>Meet the pup</h1>
        <p className="lede">
          I live in your MacBook&apos;s notch. I watch your Claude Code sessions, and I speak up when one needs you. Poke me up there at the top of this page. I&apos;m a working demo.
        </p>
        <Install id="hero-install" />
        <Sandbox />
      </header>

      <section aria-labelledby="moods">
        <h2 id="moods">My five moods</h2>
        <p className="sect-lede">The colour of my ledge shows the most urgent session. If you have three going, I show whichever needs you most.</p>
        <ul className="moods">
          {MOODS.map((m) => (
            <li key={m.key} className="mood" data-state={m.key}>
              <Image src={asset(`/pup/peek-${m.key}.svg`)} alt={`The pup, ${m.name.toLowerCase()}`} width={160} height={160} unoptimized />
              <h3>{m.name}</h3>
              <p>{m.say}</p>
            </li>
          ))}
        </ul>
        <p className="aside">I have three sounds too: needs, done and fail. You can swap in your own files.</p>
      </section>

      <section aria-labelledby="does">
        <h2 id="does">What you can do from my notch</h2>
        <ul className="does">
          {DOES.map(([h, p]) => (
            <li key={h}>
              <h3>{h}</h3>
              <p>{p}</p>
            </li>
          ))}
        </ul>
        <h3 className="sub">Hotkeys</h3>
        <p className="sect-lede">All five are global on your Mac, and you can change them in Settings.</p>
        <dl className="keys">
          {KEYS.map(([k, d]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{d}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section aria-labelledby="how">
        <h2 id="how">How I work</h2>
        <p className="sect-lede">I read the official Claude Code hooks. I make no model calls and no network calls. Everything stays on your Mac.</p>
        <ol className="flow" aria-label="Data flow">
          <li><strong>Claude Code</strong><span>fires a hook</span></li>
          <li><strong><code>peek-hook</code></strong><span>a small binary</span></li>
          <li>
            <strong><code>~/.peek/events</code></strong>
            <span>plain events are logged here</span>
            <strong className="second"><code>~/.peek/peek.sock</code></strong>
            <span>permission requests go to my socket</span>
          </li>
          <li><strong>The notch</strong><span>that&apos;s me</span></li>
        </ol>
        <p className="aside">
          If you answer in me, the hook hands your answer to Claude Code. If you answer in the terminal first, I notice on the session&apos;s next event and drop my card. If I am not running, the hook prints nothing and Claude Code carries on as if I never existed.
        </p>
      </section>

      <section aria-labelledby="why">
        <h2 id="why">Why my human built me</h2>
        <p>
          Before me there was notch-tasks. My human, Charandeep Kapoor, wrote it for himself on 2 November: dots and a count up in the menu bar, one line per running Claude Code task, and a pulsing dot and a sound when a task needed him.
        </p>
        <p>
          It read Claude Code&apos;s internal files, which other people don&apos;t have and which change between releases. That was fine for one Mac. It wasn&apos;t something to share.
        </p>
        <p>
          On 3 November he decided to make it a product. The list was open source, built from source, official hooks for data, finer states that show the tool in use, approve and deny from the notch, and a click to jump to the right terminal. On 16 November the repo became Peek, and I got my face.
        </p>
      </section>

      <section aria-labelledby="decisions">
        <h2 id="decisions">Four calls my human made</h2>
        <ol className="decisions">
          {DECISIONS.map(([h, p]) => (
            <li key={h}>
              <h3>{h}</h3>
              <p>{p}</p>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="agents">
        <h2 id="agents">How the agents built me</h2>
        <p>
          My human writes the plan, and Claude Code agents do the building. His plan for me says a planner session writes the brief, a Sonnet agent implements each phase, and the planner then runs the gate and reads the result. Each phase gets one gate and one commit.
        </p>
        <p>
          You can see it in my git history: phases P1 to P7 landed on 16 November. On 18 November he fixed my session names and plan-mode cards the same way. He read the real event logs first, then ran a live plan-mode test with Claude Code in a detached tmux session, then fixed what he found.
        </p>
      </section>

      <section aria-labelledby="install">
        <h2 id="install">Install me, honestly</h2>
        <p className="sect-lede">I build from source today. A one-click download is coming.</p>
        <Install />
        <ul className="notes">
          <li>You need macOS 14 or later, Xcode Command Line Tools with Swift 6 (<code>xcode-select --install</code>), Claude Code, and <code>python3</code>.</li>
          <li><code>install.sh</code> builds me, then prints the changes it wants to make to <code>~/.claude/settings.json</code> as a diff and asks <code>[y/N]</code> before writing.</li>
          <li>The first time it changes that file, it backs up your original to <code>~/.claude/backups/</code>.</li>
          <li>It also sets up a LaunchAgent so I start at login.</li>
          <li><code>./uninstall.sh</code> reverses all of it. If nothing else touched <code>settings.json</code> since, your original comes back byte for byte.</li>
        </ul>
        <p className="aside">Source and issues: <GithubLink>github.com/SirCharan/peek</GithubLink></p>
      </section>

      <footer className="foot">
        <p>Not affiliated with Anthropic. Claude is a trademark of Anthropic.</p>
        <p>
          Portions of the code are adapted from <a href="https://github.com/Louis-CFM/coucou">Coucou</a>{" "}by Louis Raillé, MIT licensed. Peek&apos;s character and sounds are its own.
        </p>
        <p>
          MIT licensed · by <a href="https://charandeepkapoor.com">Charandeep Kapoor</a>
        </p>
      </footer>
    </main>
  );
}
