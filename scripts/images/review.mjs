// Contact sheets and 100% crops, for judging pictures by eye.
//   node scripts/images/review.mjs sheet out.jpg name...      small copies side by side
//   node scripts/images/review.mjs zoom out.jpg name x y      a 1400x1000 crop at 100%, x and y from 0 to 1
import { createRequire } from "node:module";
import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const sharp = createRequire(join(root, "web", "package.json"))("sharp");
sharp.concurrency(2);
const masters = join(root, ".local", "images", "masters");
const outDir = join(root, ".local", "images", "review");
mkdirSync(outDir, { recursive: true });
const [mode, out, ...rest] = process.argv.slice(2);

if (mode === "sheet") {
  const H = 640;
  const tiles = [];
  for (const n of rest) tiles.push(await sharp(join(masters, `${n}.webp`)).resize({ height: H }).toBuffer({ resolveWithObject: true }));
  const width = tiles.reduce((w, t) => w + t.info.width + 8, 0);
  let left = 0;
  const layers = tiles.map((t) => {
    const layer = { input: t.data, left, top: 0 };
    left += t.info.width + 8;
    return layer;
  });
  await sharp({ create: { width, height: H, channels: 3, background: "#555" } }).composite(layers).jpeg({ quality: 88 }).toFile(join(outDir, out));
} else {
  const [name, x, y] = rest;
  const img = sharp(join(masters, `${name}.webp`));
  const { width, height } = await img.metadata();
  const w = Math.min(1400, width);
  const h = Math.min(1000, height);
  await img
    .extract({ left: Math.round((width - w) * Number(x)), top: Math.round((height - h) * Number(y)), width: w, height: h })
    .jpeg({ quality: 90 })
    .toFile(join(outDir, out));
}
console.log(join(".local/images/review", out));
