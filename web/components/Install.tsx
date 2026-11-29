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

export function Install({ id }: { id?: string }) {
  const [msg, setMsg] = useState("");
  const [sent, setSent] = useState("");
  const body = `Peek, the notch pup for Claude Code: ${SITE}\n\nInstall on my Mac:\n${INSTALL}\n`;
  const mailto = `mailto:?subject=${encodeURIComponent("Peek for my Mac")}&body=${encodeURIComponent(body)}`;

  return (
    <div className="install" id={id}>
      <div className="install-line">
        <code>{INSTALL}</code>
        <button
          className="btn solid desk-only"
          onClick={async () => {
            track("install_copy");
            setMsg((await copy(INSTALL)) ? "Copied. Paste it in Terminal." : "Copy failed. Select the line and copy it.");
          }}
        >
          Copy
        </button>
      </div>
      <div className="touch-only send">
        <button
          className="btn solid"
          onClick={async () => {
            track("send_to_mac");
            setSent((await copy(SITE)) ? "Link copied." : "Copy failed.");
          }}
        >
          Send to my Mac: copy link
        </button>
        <a className="btn" href={mailto} onClick={() => track("send_to_mac")}>Email it to myself</a>
      </div>
      <p className="note" role="status">{msg || sent}</p>
      <p className="status">v0.1.0 · early · macOS 14+ · MIT</p>
      <a className="gh" href={REPO} onClick={() => track("github_click")}>github.com/SirCharan/peek</a>
    </div>
  );
}

export function GithubLink({ children }: { children: React.ReactNode }) {
  return <a href={REPO} onClick={() => track("github_click")}>{children}</a>;
}
