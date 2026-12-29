const link = /(?:https?:\/\/|www\.|linkedin\.com\/)\S+/i;

/** Reads a pasted list with one person per line, each with an optional link after the name. */
export function parseNames(text: string): { name: string; linkedin: string }[] {
  return text.split(/\r?\n/).flatMap((line) => {
    const linkedin = line.match(link)?.[0].replace(/[),;>\]]+$/, "") ?? "";
    const name = line
      .replace(link, " ")
      // Bullets and numbers copied along with a list.
      .replace(/^\s*(?:[-*\u2022\u2013]\s*|\d+[.)]\s*)/, "")
      .replace(/\s+/g, " ")
      .replace(/^[\s,;:|(<\u2013-]+|[\s,;:|(<\u2013-]+$/g, "");
    return name ? [{ name, linkedin }] : [];
  });
}
