// Renders the code-drawn loc artwork with the Chrome already on this PC.
//   node scripts/art/render.mjs draft [name...]   small previews in .local/art
//   node scripts/art/render.mjs final [name...]   web files plus 3840px masters in .local/art/masters
import { createRequire } from "node:module";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..", "..");
const { chromium } = createRequire(join(root, "web", "package.json"))("playwright-core");

const [mode = "draft", ...only] = process.argv.slice(2);
const LOOKS = ["small", "medium", "thick", "honey", "twist", "cuffs"];
const LOCS = {
  strand: [{ width: 260, length: 4200, seed: 3 }, [130, 220]],
  "loc-1": [{ width: 170, length: 2600, seed: 41 }, [90, 150]],
  "loc-2": [{ width: 170, length: 2600, seed: 52, honeyFrom: 0.62 }, [90, 150]],
  "loc-3": [{ width: 170, length: 2600, seed: 67 }, [90, 150]],
};
const local = join(root, ".local", "art");
const web = join(root, "web", "public", "art");
const masters = join(local, "masters");
for (const d of [local, web, masters]) mkdirSync(d, { recursive: true });

const wanted = (n) => !only.length || only.includes(n);
const save = (path, b64) => {
  const buf = Buffer.from(b64, "base64");
  writeFileSync(path, buf);
  console.log(`${path.slice(root.length + 1)}  ${Math.round(buf.length / 1024)} KB`);
};

const browser = await chromium.launch({ channel: "chrome", args: ["--disable-gpu", "--disable-extensions"] });
try {
  const page = await browser.newPage();
  await page.goto(pathToFileURL(join(here, "render.html")).href);
  for (const [name, [opts, sizes]] of Object.entries(LOCS)) {
    if (!wanted(name)) continue;
    const files = await page.evaluate(([o, s]) => window.art.strand(o, s, 0.72), [opts, sizes]);
    for (const [w, b64] of Object.entries(files)) save(join(mode === "final" ? web : local, `${name}-${w}.webp`), b64);
  }
  for (const name of LOOKS) {
    if (!wanted(name)) continue;
    const started = Date.now();
    const [W, H] = mode === "final" ? [3072, 3840] : [768, 960];
    await page.evaluate(([n, w, h]) => window.art.drawLook(n, w, h), [name, W, H]);
    if (mode === "final") {
      save(join(masters, `look-${name}-3840.webp`), await page.evaluate(() => window.art.take(0, 0.92)));
      for (const w of [480, 960, 1600]) {
        save(join(web, `look-${name}-${w}.webp`), await page.evaluate((x) => window.art.take(x, 0.74), w));
      }
    } else save(join(local, `look-${name}.webp`), await page.evaluate(() => window.art.take(0, 0.86)));
    await page.evaluate(() => window.art.drop());
    console.log(`  ${name}: ${((Date.now() - started) / 1000).toFixed(1)}s`);
  }
} finally {
  await browser.close();
}
