/** Mount path. Must match basePath in next.config.ts. Static assets are prefixed with it. */
export const BASE = "/peek";
export const asset = (p: string) => `${BASE}${p}`;
export const SITE = "https://charandeepkapoor.com/peek";
export const INSTALL = "git clone https://github.com/SirCharan/peek && cd peek && ./install.sh";
export const REPO = "https://github.com/SirCharan/peek";
export const GA_ID = "G-5710J6PDZT";

export function track(name: string) {
  const g = (window as unknown as { gtag?: (...a: unknown[]) => void }).gtag;
  g?.("event", name);
}
