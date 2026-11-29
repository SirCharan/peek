import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import Home from "./page";

/** Visible words on the page: markup stripped, screen-reader-only text and the footer legal lines left out. */
function visibleWords(html: string) {
  const text = html
    .replace(/<(\w+)[^>]*\b(data-legal|aria-hidden="true")[^>]*>[\s\S]*?<\/\1>/g, " ")
    .replace(/<(\w+)[^>]*class="sr-only"[^>]*>[\s\S]*?<\/\1>/g, " ")
    .replace(/<title>[\s\S]*?<\/title>/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&[a-z#0-9]+;/g, " ");
  return text.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w));
}

describe("landing page", () => {
  it("stays under 250 visible words", () => {
    const words = visibleWords(renderToStaticMarkup(<Home />));
    console.log(`visible words: ${words.length}`);
    expect(words.length).toBeGreaterThan(40);
    expect(words.length).toBeLessThanOrEqual(250);
  });
});
