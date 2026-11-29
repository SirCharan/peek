import PeekProvider from "@/components/PeekProvider";
import Notch from "@/components/Sandbox";
import TravellingPup from "@/components/TravellingPup";
import Toys from "@/components/Toys";
import { Install } from "@/components/Install";
import { MoodPicker, SoundToggle } from "@/components/Pokers";
import { Bubble, HowDoodle, Panel1, Panel2, Panel3, Panel4, Squiggle } from "@/components/Doodles";

const STORY = [
  { art: <Panel1 />, say: "first, notch-tasks. just for me." },
  { art: <Panel2 />, say: "then: share it. official hooks only." },
  { art: <Panel3 />, say: "notch or terminal. first answer wins." },
  { art: <Panel4 />, say: "my human plans. agents build." },
];

export default function Home() {
  return (
    <PeekProvider>
      <Notch />
      <SoundToggle />
      <TravellingPup />
      <main>
        <section className="hero" data-spot="hero" aria-labelledby="hello">
          <div className="hello">
            <h1 id="hello" className="bubble hand">
              <Bubble />
              hi.
              <br />i live in your notch.
            </h1>
            <p className="what">Peek. A notch pet for Claude Code.</p>
          </div>
          <Install />
        </section>

        <section className="demo" data-spot="demo" aria-labelledby="throw">
          <h2 id="throw" className="hand say">
            throw me a toy.
            <Squiggle className="squiggle" />
          </h2>
          <Toys />
          <p className="hand toy-words" aria-hidden="true">
            <span>may i?</span>
            <span>which one?</span>
            <span>a plan</span>
          </p>
          <p className="hand say small">answer me up top.</p>
          <p className="legend desk-only" aria-label="Hotkeys: Control Option J, A, D, P, M">
            <kbd>⌃</kbd>
            <kbd>⌥</kbd> + <kbd>J</kbd> <kbd>A</kbd> <kbd>D</kbd> <kbd>P</kbd> <kbd>M</kbd>
          </p>
        </section>

        <section className="moods-sec" data-spot="moods" aria-labelledby="poke">
          <h2 id="poke" className="hand say">poke a mood.</h2>
          <MoodPicker />
        </section>

        <section className="how" data-spot="how" aria-labelledby="barks">
          <HowDoodle />
          <h2 id="barks" className="hand say">claude barks. i listen.</h2>
          <p className="hand say">nothing leaves your mac.</p>
        </section>

        <section className="story" data-spot="story" aria-label="How Peek came to be">
          <ol className="strip">
            {STORY.map((p) => (
              <li key={p.say}>
                {p.art}
                <p className="hand">{p.say}</p>
              </li>
            ))}
          </ol>
        </section>

        <footer className="foot" data-spot="foot">
          <p data-legal>Not affiliated with Anthropic. Claude is a trademark of Anthropic.</p>
          <p data-legal>
            Portions of the code are adapted from <a href="https://github.com/Louis-CFM/coucou">Coucou</a>{" "}by Louis Raillé, MIT licensed. Peek&apos;s character and sounds are its own.
          </p>
          <p>
            MIT · by <a href="https://charandeepkapoor.com">Charandeep Kapoor</a>
          </p>
        </footer>
      </main>
    </PeekProvider>
  );
}
