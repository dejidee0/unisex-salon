export type Point = { x: number; y: number };

/** Smooth, evenly spaced points through a few control points (Catmull-Rom). */
export function smooth(nodes: Point[], spacing: number): Point[] {
  const out: Point[] = [];
  let carry = 0;
  let prev = nodes[0];
  if (!prev) return out;
  out.push(prev);
  for (let i = 0; i < nodes.length - 1; i++) {
    const p1 = nodes[i]!;
    const p2 = nodes[i + 1]!;
    const p0 = nodes[i - 1] ?? p1;
    const p3 = nodes[i + 2] ?? p2;
    const steps = 14;
    for (let s = 1; s <= steps; s++) {
      const t = s / steps;
      const t2 = t * t;
      const t3 = t2 * t;
      const at = (a: number, b: number, c: number, d: number) =>
        0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (3 * b - a - 3 * c + d) * t3);
      const p = { x: at(p0.x, p1.x, p2.x, p3.x), y: at(p0.y, p1.y, p2.y, p3.y) };
      let dx = p.x - prev.x;
      let dy = p.y - prev.y;
      let d = Math.hypot(dx, dy);
      while (carry + d >= spacing) {
        const k = (spacing - carry) / d;
        prev = { x: prev.x + dx * k, y: prev.y + dy * k };
        out.push(prev);
        dx = p.x - prev.x;
        dy = p.y - prev.y;
        d = Math.hypot(dx, dy);
        carry = 0;
      }
      carry += d;
      prev = p;
    }
  }
  return out;
}

/** Lays the loc image along a path in thin slices, so it bends without stretching. */
export function drape(ctx: CanvasRenderingContext2D, image: HTMLCanvasElement, path: Point[], width: number, spacing: number, tip: boolean) {
  const scale = width / image.width;
  const slice = spacing / scale;
  const last = image.height - slice * 1.7;
  // Long paths run back and forth over the picture, so there is never a seam.
  const body = image.height * 0.9;
  const fold = (d: number) => {
    const m = d % (body * 2);
    return m < body ? m : body * 2 - m;
  };
  for (let i = 0; i < path.length - 1; i++) {
    const a = path[i]!;
    const b = path[i + 1]!;
    // With a tip, the end of the picture lands on the end of the path.
    // Where the picture runs backwards, slices barely overlap, or the weave would show.
    const travelled = (tip ? path.length - 2 - i : i) * slice;
    const lap = travelled % (body * 2) < body ? 1.7 : 1.12;
    const sy = tip ? last - fold((path.length - 2 - i) * slice) : fold(i * slice);
    ctx.save();
    ctx.translate(a.x, a.y);
    ctx.rotate(Math.atan2(b.y - a.y, b.x - a.x) - Math.PI / 2);
    ctx.drawImage(image, 0, Math.max(0, sy), image.width, slice * lap, -width / 2, 0, width, spacing * lap);
    ctx.restore();
  }
}

/** A copy of the picture, darkened once, so locs behind never need see-through slices. */
export function dimmed(source: HTMLImageElement, light: number): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = source.naturalWidth;
  canvas.height = source.naturalHeight;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  ctx.drawImage(source, 0, 0);
  if (light < 1) {
    ctx.globalCompositeOperation = "source-atop";
    ctx.fillStyle = `rgb(8 7 6 / ${1 - light})`;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  return canvas;
}
