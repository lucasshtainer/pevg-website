// The J-curve behind the deal journey. x and y both run from 0 to 1, y downwards.
export const WIDTH = 1000;
export const HEIGHT = 200;
const POINTS = [
  [0, 0.42],
  [0.2, 0.56],
  [0.4, 0.86],
  [0.6, 0.7],
  [0.8, 0.36],
  [1, 0.04],
] as const;
export const LEVEL = POINTS[0][1];

/** Height of the line at each of the five stages. */
export const stagePoints = POINTS.slice(0, 5).map(([x, y]) => ({ x, y }));

/** A smooth path through the points (Catmull-Rom as Bezier curves). */
export const curve = POINTS.slice(1).reduce((d, [x, y], i) => {
  const p0 = POINTS[Math.max(0, i - 1)]!;
  const p1 = POINTS[i]!;
  const p3 = POINTS[Math.min(POINTS.length - 1, i + 2)]!;
  const at = (px: number, py: number) => `${(px * WIDTH).toFixed(1)} ${(py * HEIGHT).toFixed(1)}`;
  return `${d}C${at(p1[0] + (x - p0[0]) / 6, p1[1] + (y - p0[1]) / 6)} ${at(x - (p3[0] - p1[0]) / 6, y - (p3[1] - p1[1]) / 6)} ${at(x, y)}`;
}, `M0 ${LEVEL * HEIGHT}`);
