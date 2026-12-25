// Lab check on a slow phone: 4x slower CPU, 1.6 Mbps, 150ms delay. Not a substitute for a real Android.
//   node scripts/perf.mjs http://localhost:3000 /design/one-light /design/the-parting
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const { chromium } = createRequire(join(root, "web", "package.json"))("playwright-core");
const [base, ...paths] = process.argv.slice(2);
const browser = await chromium.launch({ channel: "chrome", args: ["--disable-extensions"] });
try {
  for (const path of paths) {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    const page = await context.newPage();
    const cdp = await context.newCDPSession(page);
    await cdp.send("Network.enable");
    await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: 150, downloadThroughput: 200_000, uploadThroughput: 93_750 });
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
    let bytes = 0;
    let js = 0;
    const scripts = new Set();
    cdp.on("Network.responseReceived", (e) => e.type === "Script" && scripts.add(e.requestId));
    cdp.on("Network.loadingFinished", (e) => {
      bytes += e.encodedDataLength;
      if (scripts.has(e.requestId)) js += e.encodedDataLength;
    });
    await page.addInitScript(() => {
      window.__m = { lcp: 0, what: "", cls: 0 };
      new PerformanceObserver((l) => l.getEntries().forEach((e) => { window.__m.lcp = e.startTime; window.__m.what = e.element?.tagName ?? ""; })).observe({ type: "largest-contentful-paint", buffered: true });
      new PerformanceObserver((l) => l.getEntries().forEach((e) => { if (!e.hadRecentInput) window.__m.cls += e.value; })).observe({ type: "layout-shift", buffered: true });
    });
    const open = () => page.goto(base + path, { waitUntil: "load", timeout: 40_000 });
    await open().catch(open); // This line drops often.
    await page.waitForTimeout(4000);
    const m = await page.evaluate(() => ({ ...window.__m, ttfb: performance.getEntriesByType("navigation")[0].responseStart }));
    const frames = await page.evaluate(() => new Promise((done) => {
      const gaps = []; let last = performance.now(); const start = last;
      const step = (t) => { gaps.push(t - last); last = t; window.scrollBy(0, 6); t - start < 2500 ? requestAnimationFrame(step) : done(gaps.slice(2)); };
      requestAnimationFrame(step);
    }));
    frames.sort((a, b) => a - b);
    console.log(path, `LCP ${(m.lcp / 1000).toFixed(2)}s (${m.what}), of which waiting for the first byte ${(m.ttfb / 1000).toFixed(2)}s`, `CLS ${m.cls.toFixed(3)}`, `sent ${Math.round(bytes / 1024)}KB, JS ${Math.round(js / 1024)}KB`, `scroll median ${frames[frames.length >> 1].toFixed(1)}ms, worst 5% ${frames[Math.floor(frames.length * 0.95)].toFixed(1)}ms`);
    await context.close();
  }
} finally { await browser.close(); }
