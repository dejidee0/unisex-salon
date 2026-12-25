// The whole visit in a real browser, against the development backend. Removes what it creates.
//   node tests/journey.mjs <site> [390|1440] [slow]
import { createRequire } from "node:module";
import { mkdirSync } from "node:fs";
import { admin, check, cleanUp, env_, finish, testPhone } from "./lib.mjs";
const { chromium } = createRequire(new URL("../web/package.json", import.meta.url))("playwright-core");
const [site = "http://localhost:3000", width = "390", speed = ""] = process.argv.slice(2);
const phone = width === "390";
const bypass = process.env.VERCEL_BYPASS;
mkdirSync(".local/shots", { recursive: true });

const browser = await chromium.launch({ channel: "chrome", args: ["--disable-extensions", ...(process.env.ROUTE ? [`--host-resolver-rules=${process.env.ROUTE}`] : [])] });
const context = await browser.newContext({ viewport: phone ? { width: 390, height: 844 } : { width: 1440, height: 900 }, deviceScaleFactor: phone ? 2 : 1, isMobile: phone, hasTouch: phone, timezoneId: "Europe/London", ...(bypass ? { extraHTTPHeaders: { "x-vercel-protection-bypass": bypass } } : {}) });
context.setDefaultTimeout(25_000);
const page = await context.newPage();
const errors = [];
page.on("console", (m) => m.type() === "error" && errors.push(m.text().slice(0, 160)));
page.on("pageerror", (e) => errors.push(e.message.slice(0, 160)));
const shot = (n) => page.screenshot({ path: `.local/shots/j-${n}-${width}.jpg`, type: "jpeg", quality: 82 });
const press = (name, o = {}) => page.getByRole("button", { name, ...o }).first().click();
const phoneNo = testPhone(phone ? 71 : 72);
try {
  await cleanUp();
  // One place sets the network, so "slow" and "offline" cannot cancel each other.
  const cdp = await context.newCDPSession(page);
  await cdp.send("Network.enable");
  const network = (offline) => cdp.send("Network.emulateNetworkConditions", { offline, latency: speed ? 300 : 0, downloadThroughput: speed ? 90_000 : -1, uploadThroughput: speed ? 40_000 : -1 });
  await network(false);
  const start = Date.now();
  await page.goto(`${site}/styles/barrel-back`);
  await page.getByRole("link", { name: "Book this look" }).click();
  await page.getByRole("heading", { name: "Pick a day and time" }).waitFor();
  // Next free days: skip today so the visit can still be moved and cancelled freely.
  await press("Later days");
  const slots = page.locator("section[aria-label] button[aria-pressed]");
  await slots.first().waitFor();
  await slots.nth(2).click();
  await shot("time");
  await press("Continue");
  await page.getByLabel("Your name").fill("Test Client");
  await page.getByLabel("Phone number").fill("12");
  await press(/Pay ₦/);
  await page.getByRole("alert").filter({ hasText: "looks short" }).waitFor();
  check("a bad phone number is explained", true);
  check("typed details survive the error", (await page.getByLabel("Your name").inputValue()) === "Test Client");
  await page.goBack();
  await page.getByRole("heading", { name: "Pick a day and time" }).waitFor();
  check("the phone's back button goes back one step", true);
  await press("Continue");
  await page.getByLabel("Your name").fill("Test Client");
  await page.getByLabel("Phone number").fill(phoneNo);

  await network(true);
  await press(/Pay ₦/);
  await page.getByRole("alert").filter({ hasText: "Nothing was charged" }).waitFor();
  check("a dropped connection is explained", true);
  await network(false);
  await shot("details");
  await press(/Pay ₦/);
  await page.waitForURL(/\/pay\/test/);
  check("payment page returns to this same site", new URL(page.url()).origin === new URL(site).origin, new URL(page.url()).origin);
  await press("Pretend the payment failed");
  await page.getByRole("alert").filter({ hasText: "payment failed" }).waitFor();
  check("a failed payment keeps the chair held", true);
  await press("Pretend to pay");
  await page.getByRole("heading", { name: "You’re booked." }).waitFor();
  check("booked after a paid deposit", true, `${Math.round((Date.now() - start) / 1000)}s in all`);
  await page.waitForTimeout(1200);
  await shot("visit");

  const { data: [client] } = await admin(`/rest/v1/clients?select=id&phone=eq.%2B234${phoneNo.slice(1)}`);
  const own = async () => (await admin(`/rest/v1/bookings?select=status,starts_at,paid_kobo,deposit_kobo,look_slug&client_id=eq.${client.id}`)).data;
  let [b, ...rest] = await own();
  check("exactly one booking, confirmed, deposit paid, look kept", !rest.length && b.status === "confirmed" && b.paid_kobo === b.deposit_kobo && b.look_slug === "barrel-back");

  const desk = await context.newPage();
  desk.on("console", (m) => m.type() === "error" && errors.push(`desk: ${m.text().slice(0, 160)}`));
  await desk.goto(`${site}/admin`);
  await desk.getByLabel("Email").fill(env_.ADMIN_DEMO_EMAIL);
  await desk.getByLabel("Password").fill(env_.ADMIN_DEMO_PASSWORD);
  await desk.getByRole("button", { name: "Sign in", exact: true }).click();
  await desk.getByRole("heading", { name: "Today" }).waitFor();
  const lagos = (d) => new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Lagos" }).format(d);
  for (let d = Date.now(), n = 0; lagos(d) !== lagos(new Date(b.starts_at)) && n < 12; d += 86_400_000, n++) await desk.getByRole("button", { name: "Day after" }).click();
  await desk.getByText("Test Client").first().waitFor();
  check("the salon sees the booking in the admin", true);
  await desk.waitForTimeout(700);
  await desk.screenshot({ path: `.local/shots/j-desk-${width}.jpg`, type: "jpeg", quality: 82 });
  await desk.getByRole("button", { name: "Prices" }).click();
  await desk.getByRole("heading", { name: "Retwist" }).waitFor();
  await desk.screenshot({ path: `.local/shots/j-prices-${width}.jpg`, type: "jpeg", quality: 82 });
  check("the owner can open prices", true);
  await desk.close();

  await press("Move it");
  await slots.first().waitFor();
  await press("Later days");
  await page.waitForTimeout(400);
  await slots.first().waitFor();
  await slots.nth(1).click();
  await press(/^Move to/);
  await page.getByRole("button", { name: "Move it", expanded: false }).waitFor();
  const [moved] = await own();
  check("the client moved it", moved.starts_at !== b.starts_at && moved.status === "confirmed");
  await press("Cancel it");
  await press("Yes, cancel my visit");
  await page.getByRole("heading", { name: "This visit is cancelled." }).waitFor();
  const { data: owed } = await admin(`/rest/v1/refund_tasks?select=amount_kobo,bookings!inner(client_id)&bookings.client_id=eq.${client.id}`);
  check("cancelled, and the refund is on the salon's list", owed.length === 1 && owed[0].amount_kobo === b.paid_kobo);
  await page.goto(`${site}/visit#not-a-real-key`);
  await page.reload();
  await page.getByRole("heading", { name: "We can’t open that." }).waitFor();
  check("a wrong private link shows nothing", true);
  const real = errors.filter((e) => !/ERR_INTERNET_DISCONNECTED|status of 40[49]/.test(e));
  check("no unexpected browser errors", !real.length, real.slice(0, 3).join(" | "));
} catch (e) {
  await shot("stuck").catch(() => {});
  check(`stopped: ${e.message.split("\n")[0]}`, false, page.url().split("#")[0]);
} finally {
  await browser.close();
  await cleanUp();
}
finish();
