/** Draws the headline and the drawing of the home page onto a canvas, exactly where they are on the screen. */

/** The headline, letter by letter. The browser says where every letter is, so wrapped phone headlines match too. */
export function drawHeadline(g: CanvasRenderingContext2D, dx = 0, dy = 0) {
  const h1 = document.querySelector<HTMLElement>("#headline");
  if (!h1) return;
  const style = getComputedStyle(h1);
  g.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
  g.textBaseline = "alphabetic";
  const m = g.measureText("x");
  const drop = (m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2;
  const range = document.createRange();
  const texts = document.createTreeWalker(h1, NodeFilter.SHOW_TEXT);
  while (texts.nextNode()) {
    const node = texts.currentNode as Text;
    for (let i = 0; i < node.length; i++) {
      range.setStart(node, i);
      range.setEnd(node, i + 1);
      const r = range.getBoundingClientRect();
      if (r.width && node.data[i]!.trim()) g.fillText(node.data[i]!, r.left + dx, r.top + r.height / 2 + drop + dy);
    }
  }
}

/** Every layer of the drawing as a picture, in order. Moving figures are left out: they appear on landing. */
export async function skylineLayers() {
  const area = document.getElementById("skyline");
  if (!area) return [];
  const style = getComputedStyle(area);
  return Promise.all(
    [...area.querySelectorAll<SVGElement>(".layer:not(.is-life)")].map(async (svg) => {
      const at = svg.getBoundingClientRect();
      const copy = svg.cloneNode(true) as SVGElement;
      copy.setAttribute("xmlns", "http://www.w3.org/2000/svg");
      copy.setAttribute("width", String(at.width));
      copy.setAttribute("height", String(at.height));
      copy.querySelectorAll(".lights-far").forEach((el) => el.remove());
      const text = new XMLSerializer().serializeToString(copy).replace(/var\((--[a-z-]+)\)/g, (_, name) => style.getPropertyValue(name).trim());
      const image = new Image();
      image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(text)}`;
      await image.decode();
      return { image, at };
    }),
  );
}
