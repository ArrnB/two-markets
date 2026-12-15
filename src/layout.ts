// Geometry helpers for the charts.

/** Round tick values covering [min, max]. */
export function ticks(min: number, max: number, count: number): number[] {
  const raw = (max - min) / count;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 5, 10].map((m) => m * mag).find((s) => s >= raw)!;
  const from = Math.floor(min / step);
  const to = Math.ceil(max / step);
  return Array.from({ length: to - from + 1 }, (_, i) => +((from + i) * step).toPrecision(12));
}

export const scale = (d0: number, d1: number, r0: number, r1: number) => (v: number) => r0 + ((v - d0) / (d1 - d0)) * (r1 - r0);

interface Box {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
}
export interface Label {
  x: number;
  y: number;
  anchor: "start" | "end" | "middle";
}

const hit = (a: Box, b: Box) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;

/**
 * A spot for each point's name that covers no other name or dot and stays inside
 * the plot. null where there is none; the tooltip and table still name the point.
 */
export function placeLabels(points: { x: number; y: number; width: number }[], plot: Box, r = 6, h = 16): (Label | null)[] {
  const taken: Box[] = points.map((p) => ({ x0: p.x - r, x1: p.x + r, y0: p.y - r, y1: p.y + r }));
  return points.map(({ x, y, width: w }) => {
    const gap = r + 5;
    const options: [Label, Box][] = [
      [{ x: x + gap, y, anchor: "start" }, { x0: x + gap, x1: x + gap + w, y0: y - h / 2, y1: y + h / 2 }],
      [{ x: x - gap, y, anchor: "end" }, { x0: x - gap - w, x1: x - gap, y0: y - h / 2, y1: y + h / 2 }],
      [{ x, y: y - gap - h / 2, anchor: "middle" }, { x0: x - w / 2, x1: x + w / 2, y0: y - gap - h, y1: y - gap }],
      [{ x, y: y + gap + h / 2, anchor: "middle" }, { x0: x - w / 2, x1: x + w / 2, y0: y + gap, y1: y + gap + h }],
    ];
    for (const [label, box] of options) {
      const inside = box.x0 >= plot.x0 && box.x1 <= plot.x1 && box.y0 >= plot.y0 && box.y1 <= plot.y1;
      if (inside && !taken.some((t) => hit(t, box))) {
        taken.push(box);
        return label;
      }
    }
    return null;
  });
}
