import type { CSSProperties } from "react";

/**
 * A heading whose words rise out of the line they stand on. The text is plain text for
 * search engines, screen readers and browsers without JavaScript. "load" plays when the page
 * opens; without it the words wait for the section to scroll in (see reveal.tsx).
 */
export function Words({ text, load = false, from = 0 }: { text: string; load?: boolean; from?: number }) {
  return text.split(/(\s+)/).map((word, i) =>
    word.trim() ? (
      <span key={i} className={`word ${load ? "is-load" : ""}`}>
        <span style={{ "--i": Math.min(12, from + i / 2) } as CSSProperties}>{word}</span>
      </span>
    ) : (
      word
    ),
  );
}
