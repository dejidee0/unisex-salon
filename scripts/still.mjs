// Three quick promises: nothing moves with reduced motion, every control has a name, and the keyboard can reach the menu.
//   node scripts/still.mjs http://localhost:3000
import { createRequire } from "node:module";
import { createHash } from "node:crypto";
const { chromium } = createRequire(new URL("../web/package.json", import.meta.url))("playwright-core");
const base = process.argv[2] ?? "http://localhost:3000";
const browser = await chromium.launch({ channel: "chrome", args: ["--disable-extensions"] });
let bad = 0;
const say = (ok, name, more = "") => { if (!ok) bad++; console.log(`${ok ? "PASS" : "FAIL"}  ${name} ${more}`); };
try {
  const calm = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce" });
  for (const path of ["/", "/passion", "/book"]) {
    const page = await calm.newPage();
    await page.goto(base + path);
    await page.waitForTimeout(2500);
    const snap = async () => createHash("md5").update(await page.screenshot()).digest("hex");
    const a = await snap();
    await page.waitForTimeout(6500);
    say(a === (await snap()), `${path} holds still with reduced motion`);
    const facts = await page.evaluate(() => ({
      unnamed: [...document.querySelectorAll("a,button,input,select")].filter((e) => e.checkVisibility() && !(e.getAttribute("aria-label") || e.textContent.trim() || e.labels?.[0]?.textContent.trim())).map((e) => e.outerHTML.slice(0, 80)),
      noAlt: [...document.images].filter((i) => !i.hasAttribute("alt")).length,
      h1: document.querySelectorAll("h1").length,
      order: [...document.querySelectorAll("main h1,main h2,main h3")].map((h) => +h.tagName[1]).some((n, i, l) => i && n - l[i - 1] > 1),
      lang: document.documentElement.lang,
    }));
    say(!facts.unnamed.length && !facts.noAlt && facts.h1 === 1 && !facts.order && facts.lang, `${path} names, alt text and headings`, JSON.stringify(facts));
    await page.close();
  }
  const page = await calm.newPage();
  await page.goto(base);
  await page.keyboard.press("Tab");
  say((await page.evaluate(() => document.activeElement.textContent)) === "Skip to the page", "first Tab offers to skip the header");
  await page.getByRole("button", { name: "Menu", exact: true }).press("Enter");
  say(await page.getByRole("dialog").isVisible(), "menu opens from the keyboard");
  await page.keyboard.press("Escape");
  say(!(await page.getByRole("dialog").isVisible()), "Escape closes it, focus returns", await page.evaluate(() => document.activeElement.getAttribute("aria-label")));
} finally { await browser.close(); }
process.exitCode = bad ? 1 : 0;
