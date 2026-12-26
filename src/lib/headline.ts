// Fits the headline to the page width without waiting for JavaScript.
// The numbers are the letter widths of Hanken Grotesk Medium, in thousandths
// of the font size, for the characters from space (32) to tilde (126).
const WIDTHS = [
  260, 244, 347, 697, 560, 743, 691, 180, 240, 240, 398, 560, 240, 327, 240, 419, 560, 560, 560, 560, 560, 560, 560, 560,
  560, 560, 240, 240, 560, 560, 560, 516, 874, 649, 604, 706, 679, 583, 563, 732, 683, 252, 553, 644, 498, 845, 680, 748,
  557, 778, 603, 568, 586, 656, 661, 964, 651, 610, 590, 272, 454, 272, 577, 434, 299, 542, 583, 519, 583, 540, 339, 517,
  553, 232, 232, 541, 269, 833, 553, 575, 583, 583, 413, 471, 353, 553, 526, 750, 527, 526, 472, 254, 262, 254, 560,
];
const TRACKING = -0.035; // matches letter-spacing in globals.css
const SAFETY = 0.985;
const SMALLEST_LINE = 4.6; // below this, in percent of the page width, use one more line

function width(text: string): number {
  let total = 0;
  for (const char of text) {
    const known = WIDTHS[char.codePointAt(0)! - 32];
    total += (known ?? (/\p{Script=Latin}|\p{P}/u.test(char) ? 620 : 1000)) / 1000 + TRACKING;
  }
  return total;
}

/** Splits words into exactly n lines so the widest line is as short as possible. */
function split(words: string[], n: number): string[] {
  if (n === 1) return [words.join(" ")];
  let best: string[] = [words.join(" ")];
  let bestWidth = Infinity;
  for (let i = 1; i <= words.length - (n - 1); i++) {
    const lines = [words.slice(0, i).join(" "), ...split(words.slice(i), n - 1)];
    const widest = Math.max(...lines.map(width));
    if (widest < bestWidth) [best, bestWidth] = [lines, widest];
  }
  return best;
}

export function fitHeadline(text: string) {
  const words = text.trim().split(/\s+/);
  let lines: string[] = [];
  let size = 0;
  for (let n = 1; n <= Math.min(3, words.length); n++) {
    lines = split(words, n);
    size = (100 / Math.max(...lines.map(width))) * SAFETY;
    if (size >= SMALLEST_LINE) break;
  }
  const longestWord = Math.max(...words.map(width));
  return {
    lines,
    /** Font sizes in percent of the available width. */
    wide: Math.min(size, 15),
    phone: Math.max(7, Math.min(14.5, (100 / longestWord) * SAFETY)),
  };
}
