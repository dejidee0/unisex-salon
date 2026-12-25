// Cuts web sizes from the 4K masters. Never enlarges.
//   node scripts/images/export.mjs [name...]     writes web/public/img and web/src/config/images.json
import { createRequire } from "node:module";
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { shots } from "./shots.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const sharp = createRequire(join(root, "web", "package.json"))("sharp");
sharp.concurrency(3);
const masters = join(root, ".local", "images", "masters");
const out = join(root, "web", "public", "img");
const listFile = join(root, "web", "src", "config", "images.json");
mkdirSync(out, { recursive: true });

// Wide hero frames and spare close-ups stay in the masters folder until a page needs them.
const unused = new Set(["hero-locs", "hero-braids", "hero-fade", "hero-wig", "detail-lace", "detail-fade", "detail-colour", "scene-products"]);
const wanted = process.argv.slice(2);
const names = (wanted.length ? wanted : Object.keys(shots)).filter((n) => !unused.has(n) && existsSync(join(masters, `${n}.webp`)));
const list = existsSync(listFile) ? JSON.parse(readFileSync(listFile, "utf8")) : {};

for (const name of names) {
  const master = join(masters, `${name}.webp`);
  const { width, height } = await sharp(master).metadata();
  const widths = width > height ? [960, 1600, 2560, 3840] : [420, 760, 1200, 2160];
  for (const w of widths) {
    const file = join(out, `${name}-${w}.avif`);
    if (existsSync(file) && statSync(file).mtimeMs > statSync(master).mtimeMs) continue;
    await sharp(master).resize({ width: w }).avif({ quality: w > 2000 ? 52 : 56, effort: 3, chromaSubsampling: "4:4:4" }).toFile(file);
  }
  const plain = join(out, `${name}.webp`); // For the few phones without AVIF.
  if (!existsSync(plain) || statSync(plain).mtimeMs < statSync(master).mtimeMs) {
    await sharp(master).resize({ width: widths[1] }).webp({ quality: 74 }).toFile(plain);
  }
  list[name] = { width, height, widths };
  writeFileSync(listFile, `${JSON.stringify(list, null, 1)}\n`);
  console.log(name, widths.map((w) => `${Math.round(statSync(join(out, `${name}-${w}.avif`)).size / 1024)}KB`).join(" "));
}
