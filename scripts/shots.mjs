// Screenshots plus basic checks, using the Chrome already on this PC.
//   node scripts/shots.mjs http://localhost:3000 [page names, e.g. home,book] [widths, e.g. 390,1440]
import { createRequire } from "node:module";
import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const { chromium } = createRequire(join(root, "web", "package.json"))("playwright-core");
const [base = "http://localhost:3000", filter = "", widths = "390,1440"] = process.argv.slice(2);
const out = join(root, ".local", "shots");
mkdirSync(out, { recursive: true });

const PAGES = [
  { name: "home", path: "/", full: true },
  { name: "services", path: "/services", full: true },
  { name: "locs", path: "/services/locs", full: true },
  { name: "barbing", path: "/services/barbing", full: true },
  { name: "styles", path: "/styles", full: true },
  { name: "look", path: "/styles/barrel-back" },
  { name: "book", path: "/book", act: (p) => p.getByRole("button", { name: /Retwist/ }).click(), after: "times", settle: 4500 },
  { name: "passion", path: "/passion", act: (p) => p.getByRole("button", { name: "My retwist is due" }).click(), after: "speaking" },
  { name: "policies", path: "/policies" },
  { name: "admin", path: "/admin" },
  { name: "lost", path: "/nothing-here", expect: 404 },
];
const SIZES = { 390: [390, 844, 2], 1440: [1440, 900, 1], 3840: [3840, 2160, 1] };

const browser = await chromium.launch({ channel: "chrome", args: ["--disable-extensions", ...(process.env.ROUTE ? [`--host-resolver-rules=${process.env.ROUTE}`] : [])] });
let problems = 0;
try {
  for (const width of widths.split(",")) {
    const [w, h, dpr] = SIZES[width];
    const context = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, hasTouch: w < 800, isMobile: w < 800 });
    for (const item of PAGES.filter((p) => !filter || filter.split(",").includes(p.name))) {
      const page = await context.newPage();
      const errors = [];
      page.on("console", (m) => m.type() === "error" && !(item.expect && /404/.test(m.text())) && errors.push(m.text().slice(0, 200)));
      page.on("pageerror", (e) => errors.push(e.message.slice(0, 200)));
      await page.goto(base + item.path, { waitUntil: "load" });
      await page.waitForTimeout(2200);
      const file = (s) => join(out, `${item.name}-${width}${s}.jpg`);
      await page.screenshot({ path: file(""), type: "jpeg", quality: 82 });
      const facts = await page.evaluate(() => {
        const vw = document.documentElement.clientWidth;
        const small = [...document.querySelectorAll("a,button,select,input")]
          .filter((e) => e.checkVisibility() && !e.classList.contains("sr-only") && !e.closest("label") && !(e.tagName === "A" && e.closest("p")))
          .map((e) => [e, e.getBoundingClientRect()])
          .filter(([, b]) => b.height < 43.5 || b.width < 43.5)
          .map(([e, b]) => `${(e.getAttribute("aria-label") ?? e.textContent ?? "").trim().slice(0, 30)} ${Math.round(b.width)}x${Math.round(b.height)}`);
        const broken = [...document.images].filter((i) => i.complete && !i.naturalWidth).map((i) => i.currentSrc);
        return { sideways: document.documentElement.scrollWidth - vw, small, broken };
      });
      if (item.full) {
        // Walk down the page first so lazy pictures load.
        await page.evaluate(async () => {
          for (let y = 0; y < document.body.scrollHeight; y += innerHeight * 0.7) {
            scrollTo(0, y);
            await new Promise((r) => setTimeout(r, 120));
          }
        });
        await page.waitForTimeout(600);
        await page.screenshot({ path: file("-full"), type: "jpeg", quality: 76, fullPage: true });
      }
      if (item.act) {
        await item.act(page);
        await page.waitForTimeout(item.settle ?? 1500);
        await page.screenshot({ path: file(`-${item.after}`), type: "jpeg", quality: 82 });
      }
      const bad = errors.length || facts.sideways > 0 || facts.small.length || facts.broken.length;
      if (bad) problems++;
      console.log(`${bad ? "CHECK" : "ok   "} ${item.name} ${width}px`, bad ? JSON.stringify({ errors, ...facts }) : "");
      await page.close();
    }
    await context.close();
  }
} finally {
  await browser.close();
}
process.exitCode = problems ? 1 : 0;
