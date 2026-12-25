// Share picture and app icons, cut from the masters with the Chrome already on this PC.  node scripts/images/brand.mjs
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const { chromium } = createRequire(join(root, "web", "package.json"))("playwright-core");
const data = (f, type) => `data:${type};base64,${readFileSync(join(root, "web", "public", f)).toString("base64")}`;
const people = ["locs-w-shoulder", "barber-m-waves", "braids-w-knotless", "wig-w-bob"];
const browser = await chromium.launch({ channel: "chrome", args: ["--disable-extensions"] });
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  await page.setContent(`<body style="margin:0;background:#080706;height:630px;position:relative;overflow:hidden">
    <div style="display:flex;height:500px">${people.map((n) => `<img style="width:300px;height:500px;object-fit:cover;object-position:50% 38%" src="${data(`img/${n}-760.avif`, "image/avif")}">`).join("")}</div>
    <img style="position:absolute;left:50%;bottom:22px;height:120px;transform:translateX(-50%)" src="${data("brand/logo.svg", "image/svg+xml")}"></body>`);
  await page.waitForTimeout(900);
  await page.screenshot({ path: join(root, "web/public/brand/share.jpg"), type: "jpeg", quality: 82 });
  const svg = `data:image/svg+xml;base64,${readFileSync(join(root, "web/src/app/icon.svg")).toString("base64")}`;
  for (const size of [192, 512]) {
    await page.setViewportSize({ width: size, height: size });
    await page.setContent(`<body style="margin:0;background:#080706"><img style="display:block;width:76%;margin:12%" src="${svg}"></body>`);
    await page.waitForTimeout(200);
    await page.screenshot({ path: join(root, `web/public/brand/app-${size}.png`) });
  }
} finally { await browser.close(); }
