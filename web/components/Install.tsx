"use client";

import { useState } from "react";
import { INSTALL, REPO, SITE, track } from "@/lib/base";

async function copy(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

export function Arrow({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 90 70" aria-hidden="true">
      <path d="M6,8 C30,2 62,14 72,50 M58,42 C64,46 70,51 73,56 C77,49 80,42 84,36" />
    </svg>
  );
}

export function Install() {
  const [note, setNote] = useState("");
  const body = `Peek, the notch pup for Claude Code: ${SITE}\n\nInstall on my Mac:\n${INSTALL}\n`;
  const mailto = `mailto:?subject=${encodeURIComponent("Peek for my Mac")}&body=${encodeURIComponent(body)}`;
  const flash = (t: string) => {
    setNote(t);
    setTimeout(() => setNote(""), 1800);
  };

  return (
    <div className="home">
      <p className="hand take desk-only">
        take me home
        <Arrow className="take-arrow" />
      </p>
      <button
        type="button"
        className="install desk-only"
        aria-label="Copy the install command"
        onClick={async () => {
          track("install_copy");
          flash((await copy(INSTALL)) ? "copied" : "select and copy");
        }}
      >
        <code>{INSTALL}</code>
      </button>
      <button
        type="button"
        className="hand copy desk-only"
        onClick={async () => {
          track("install_copy");
          flash((await copy(INSTALL)) ? "copied" : "select and copy");
        }}
      >
        copy it
      </button>
      <div className="touch-only send">
        <p className="hand take">send to my mac</p>
        <button
          type="button"
          className="hand-link"
          onClick={async () => {
            track("send_to_mac");
            flash((await copy(SITE)) ? "link copied" : "copy failed");
          }}
        >
          copy link
        </button>
        <a className="hand-link" href={mailto} onClick={() => track("send_to_mac")}>
          email it
        </a>
      </div>
      <p className="hand note" role="status">
        {note}
      </p>
      <p className="fine">
        <a href={`${REPO}#install`} onClick={() => track("github_click")}>
          needs xcode tools. shows you every change first. undo any time.
        </a>
      </p>
      <p className="fine ver">v0.1.0 · early</p>
    </div>
  );
}
