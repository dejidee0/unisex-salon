// Records each screen, and proves The Strand stays still under reduced motion.
//   node scripts/motion.mjs http://localhost:3000 [widths]     videos go to .local/video
// First time only, with PLAYWRIGHT_SKIP_BROWSER_GC=1 set, or the installer deletes other Playwright browsers on this PC:
//   node web/node_modules/playwright-core/cli.js install ffmpeg
import { createRequire } from "node:module";
import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const { chromium } = createRequire(join(root, "web", "package.json"))("playwright-core");
const [base = "http://localhost:3000", widths = "390,1440"] = process.argv.slice(2);
const SIZES = { 390: [390, 844], 1440: [1440, 900] };
const dir = join(root, ".local", "video");
mkdirSync(dir, { recursive: true });
const browser = await chromium.launch({ channel: "chrome", args: ["--disable-extensions"] });
let failed = 0;
const pixels = (page) => page.evaluate(() => [...document.querySelectorAll("canvas")].map((c) => c.toDataURL()).join("|"));
try {
  const still = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce" });
  for (const d of ["one-light", "the-parting"]) {
    for (const path of ["", "/book", "/passion"]) {
      const page = await still.newPage();
      await page.goto(`${base}/design/${d}${path}`, { waitUntil: "load" });
      await page.waitForTimeout(1200);
      const first = await pixels(page);
      await page.waitForTimeout(900);
      const ok = first === (await pixels(page));
      if (!ok) failed++;
      console.log(ok ? "still " : "MOVES ", d + path, first ? "canvas" : "no canvas");
      await page.close();
    }
  }
  await still.close();
  for (const width of widths.split(",")) {
    const [w, h] = SIZES[width];
    for (const d of ["one-light", "the-parting"]) {
      const context = await browser.newContext({ viewport: { width: w, height: h }, recordVideo: { dir, size: { width: w, height: h } } });
      const page = await context.newPage();
      await page.goto(`${base}/design/${d}`, { waitUntil: "load" });
      await page.waitForTimeout(2500);
      for (let i = 0; i < 40; i++) { await page.mouse.wheel(0, 45); await page.waitForTimeout(45); }
      await page.goto(`${base}/design/${d}/book`, { waitUntil: "load" });
      await page.waitForTimeout(1300);
      await page.getByRole("button", { name: "11:30 am" }).first().click();
      await page.waitForTimeout(1600);
      await page.goto(`${base}/design/${d}/passion`, { waitUntil: "load" });
      await page.waitForTimeout(1300);
      await page.getByRole("button", { name: "I no sure wetin fit me" }).click();
      await page.waitForTimeout(2600);
      await context.close();
      await page.video().saveAs(join(dir, `${d}-${width}.webm`));
      await page.video().delete();
      console.log("recorded", `${d}-${width}.webm`);
    }
  }
} finally {
  await browser.close();
}
process.exitCode = failed ? 1 : 0;
