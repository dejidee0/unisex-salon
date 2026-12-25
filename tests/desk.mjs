// The salon desk in a real browser, with a throwaway owner account. Run while the salon is open (Mon to Sat, 9 to 6 Lagos).
//   node tests/desk.mjs <site>
import { createHmac, randomBytes } from "node:crypto";
import { createRequire } from "node:module";
import { admin, check, cleanUp, finish, testPhone } from "./lib.mjs";
const { chromium } = createRequire(new URL("../web/package.json", import.meta.url))("playwright-core");
const site = process.argv[2] ?? "http://localhost:3000";
const email = `test-desk-${Date.now()}@ladyj.example`;
const password = randomBytes(18).toString("base64url");
/** The same six digits an authenticator app would show. */
const totp = (secret) => {
  const bits = [...secret.replace(/=+$/, "")].map((c) => "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567".indexOf(c).toString(2).padStart(5, "0")).join("");
  const key = Buffer.from(bits.match(/.{8}/g).map((b) => parseInt(b, 2)));
  const t = Buffer.alloc(8);
  t.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30_000)));
  const h = createHmac("sha1", key).update(t).digest();
  return String((h.readUInt32BE(h[19] & 15) & 0x7fffffff) % 1_000_000).padStart(6, "0");
};
const browser = await chromium.launch({ channel: "chrome", args: ["--disable-extensions", ...(process.env.ROUTE ? [`--host-resolver-rules=${process.env.ROUTE}`] : [])] });
let user;
try {
  await cleanUp();
  user = (await admin("/auth/v1/admin/users", { method: "POST", body: { email, password, email_confirm: true } })).data.id;
  await admin("/rest/v1/team_members", { method: "POST", body: { user_id: user, name: "Test desk", role: "owner" } });
  const page = await (await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })).newPage();
  page.setDefaultTimeout(20_000);
  const press = (name) => page.getByRole("button", { name, exact: true }).first().click();
  const signIn = async (pw) => {
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Password").fill(pw);
    await press("Sign in");
  };
  await page.goto(`${site}/admin`);
  await signIn("wrong-password");
  await page.getByText("email or password is not right").waitFor();
  check("a wrong password is refused, in plain words", true);
  await signIn(password);
  await page.getByRole("heading", { name: "Today" }).waitFor();

  await press("Add walk-in");
  await page.getByLabel("Service").selectOption("fade");
  await page.getByLabel("Name").fill("Test Walkin");
  await page.getByLabel("Phone").fill(testPhone(73));
  await press("Put them in a chair");
  const card = page.getByRole("listitem").filter({ hasText: "Test Walkin" });
  await card.waitFor();
  check("a walk-in shows on today's list", /In the chair/.test(await card.innerText()));
  await page.screenshot({ path: ".local/shots/desk-today.jpg", type: "jpeg", quality: 82 });
  await card.getByRole("button", { name: "Done and paid" }).click();
  await card.filter({ hasText: "Done," }).waitFor();
  check("one tap marks it done", true);

  await press("Day after"); await press("Day after"); await press("Day after");
  await press("Block time");
  await page.getByLabel("From").fill("12:00");
  await page.getByLabel("To", { exact: true }).fill("13:00");
  await page.getByLabel("Reason").fill("Test block");
  await press("Block it");
  const row = page.getByRole("listitem").filter({ hasText: "Test block" });
  await row.waitFor();
  check("time can be blocked, at the right Lagos hour", /12:00 pm to 1:00 pm/.test(await row.innerText()), (await row.innerText()).split("\n")[0]);
  await row.getByRole("button", { name: "Open it" }).click();
  await row.waitFor({ state: "detached" });
  check("and opened again", true);

  await press("Sign-in");
  await press("Set it up");
  const secret = (await page.getByText("Or type this key").innerText()).split(": ")[1].trim();
  check("the two-step picture shows", await page.getByAltText(/Scan with/).evaluate((i) => i.decode().then(() => i.naturalWidth > 0, () => false)));
  await page.getByLabel("Six-digit code").fill(totp(secret));
  await press("Turn it on");
  await page.getByText("Two-step sign-in is on.").waitFor();
  await page.getByRole("button", { name: /^Sign out/ }).click();
  await signIn(password);
  await page.getByRole("heading", { name: "Your code" }).waitFor();
  check("after that, a password alone is not enough", true);
  // A code works once, so wait for the next one.
  await page.waitForTimeout(30_500 - (Date.now() % 30_000));
  await page.getByLabel(/Six digits/).fill(totp(secret));
  await press("Continue");
  await page.getByRole("heading", { name: "Today" }).waitFor();
  check("password and code together open the desk", true);
} catch (e) {
  check(`stopped: ${e.message.split("\n")[0]}`, false);
} finally {
  await browser.close();
  if (user) {
    await admin("/rest/v1/resource_claims?reason=eq.Test%20block", { method: "DELETE" });
    await admin(`/rest/v1/team_members?user_id=eq.${user}`, { method: "DELETE" });
    await admin(`/auth/v1/admin/users/${user}`, { method: "DELETE" });
  }
  await cleanUp();
}
finish();
