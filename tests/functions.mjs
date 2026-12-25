// The deployed functions, from outside, as a phone or an attacker would reach them.
//   node tests/functions.mjs
import { createHmac, randomBytes } from "node:crypto";
import { admin, check, cleanUp, env_, finish, freeSlots, publishable, rest, rpc, testPhone, url } from "./lib.mjs";
const fn = async (name, body, headers = {}) => {
  const res = await fetch(`${url}/functions/v1/${name}`, { method: "POST", headers: { "content-type": "application/json", ...headers }, body: typeof body === "string" ? body : JSON.stringify(body) });
  return { status: res.status, data: await res.json().catch(() => null) };
};
const sign = (raw, key = env_.FAKE_PAY_SECRET) => createHmac("sha512", key).update(raw).digest("hex");
const signIn = async (email, password) => (await rest("/auth/v1/token?grant_type=password", { method: "POST", body: { email, password } })).data.access_token;
const users = [];
const makeUser = async (label) => {
  const email = `test-${label}-${Date.now()}@ladyj.example`;
  const password = randomBytes(12).toString("hex");
  const { data } = await admin("/auth/v1/admin/users", { method: "POST", body: { email, password, email_confirm: true } });
  users.push(data.id);
  return { id: data.id, token: await signIn(email, password) };
};

await cleanUp();
try {
  const slots = await freeSlots("retwist");
  const at = slots[Math.floor(slots.length / 2)];

  // The whole journey: hold, pay on the test page, confirmed by the signed webhook.
  const held = await fn("booking", { action: "hold", service: "retwist", look: "side-swept-locs", addOns: ["loc-steam"], startsAt: at, name: "Test Ada", phone: testPhone(80), email: "test@ladyj.example", reminders: true, remindersWording: "Remind me before my visit" });
  check("a phone can hold a slot", held.status === 200 && held.data.priceKobo === 1900000, `${held.data?.reference}, total ${held.data?.priceKobo}`);
  const token = held.data.token;
  const pay = await fn("booking", { action: "pay", token }, { origin: "https://evil.example" });
  check("the pay link never returns to a stranger's site", pay.status === 200 && new URL(pay.data.url).origin !== "https://evil.example", new URL(pay.data.url).origin);
  const reference = new URL(pay.data.url).searchParams.get("ref");

  const forged = JSON.stringify({ event: "charge.success", data: { id: "forged", reference, amount: 500000, currency: "NGN" } });
  check("a webhook with no signature is refused", (await fn("pay-webhook", forged)).status === 401);
  check("a webhook signed with the wrong key is refused", (await fn("pay-webhook", forged, { "x-paystack-signature": sign(forged, "guess") })).status === 401);
  const tampered = forged.replace("500000", "1");
  check("changing one byte after signing is refused", (await fn("pay-webhook", tampered, { "x-paystack-signature": sign(forged) })).status === 401);
  check("still unpaid after the forgeries", (await fn("booking", { action: "get", token })).data.status === "held");

  const no = await fn("fake-pay", { reference, amountKobo: 500000, succeed: false });
  check("a failed payment leaves the hold in place", no.data.outcome === "failed" && (await fn("booking", { action: "get", token })).data.status === "held");
  const again = await fn("booking", { action: "pay", token });
  const ref2 = new URL(again.data.url).searchParams.get("ref");
  const yes = await fn("fake-pay", { reference: ref2, amountKobo: 500000, succeed: true });
  check("paying again confirms the booking", yes.data.outcome === "confirmed" && (await fn("booking", { action: "get", token })).data.status === "confirmed");
  const replay = JSON.stringify({ event: "charge.success", data: { id: "test-replay", reference: ref2, amount: 500000, currency: "NGN" } });
  await fn("pay-webhook", replay, { "x-paystack-signature": sign(replay) });
  const twice = await fn("pay-webhook", replay, { "x-paystack-signature": sign(replay) });
  check("the same webhook twice changes nothing", twice.data.outcome === "duplicate" && (await fn("booking", { action: "get", token })).data.paidKobo === 500000);

  // Messages.
  check("the email worker refuses callers without the secret", (await fn("send-outbox", {})).status === 401);
  const work = await fn("send-outbox", {}, { "x-job-secret": env_.JOB_SECRET });
  const mail = (await admin("/rest/v1/outbox?select=kind,status,sent_via,bookings!inner(contact_email)&bookings.contact_email=eq.test@ladyj.example&kind=eq.booking_confirmed")).data[0];
  check("the confirmation email leaves the queue once", work.status === 200 && mail.status === "sent", `${mail.status} via ${mail.sent_via}`);

  // Two signed-in clients, and one owner.
  const [ada, bola] = [await makeUser("ada"), await makeUser("bola")];
  const clientId = (await admin(`/rest/v1/bookings?reference=eq.${held.data.reference}&select=client_id,id`)).data[0];
  await admin(`/rest/v1/clients?id=eq.${clientId.client_id}`, { method: "PATCH", body: { user_id: ada.id } });
  const see = async (u, table) => (await rest(`/rest/v1/${table}?select=id`, { token: u.token })).data;
  check("Ada sees her own booking and record", (await see(ada, "bookings")).length === 1 && (await see(ada, "clients")).length === 1);
  check("Bola sees nobody's", (await see(bola, "bookings")).length === 0 && (await see(bola, "clients")).length === 0);
  const hidden = await rest("/rest/v1/bookings?select=manage_token_hash", { token: ada.token });
  check("even Ada cannot read the private-link hash", hidden.status >= 400, `HTTP ${hidden.status}`);
  const edit = await rest(`/rest/v1/bookings?id=eq.${clientId.id}`, { token: ada.token, method: "PATCH", body: { price_kobo: 1 } });
  check("Ada cannot change her own price", edit.status >= 400, `HTTP ${edit.status}`);
  const tries = await Promise.all([["admin_day", {}], ["admin_services", {}], ["admin_edit_service", { p_slug: "fade", p_price_kobo: 1, p_deposit_kobo: 1, p_minutes: 30, p_active: true }], ["admin_set_status", { p_booking: clientId.id, p_status: "completed" }]].map(([f, b]) => rpc(f, b, { token: bola.token })));
  check("a signed-in client cannot use any admin function", tries.every((r) => r.status === 403), tries.map((r) => r.status).join(","));

  const owner = await signIn(env_.ADMIN_DEMO_EMAIL, env_.ADMIN_DEMO_PASSWORD);
  const lagosDay = new Date(Date.parse(at) + 3600_000).toISOString().slice(0, 10);
  const day = (await rpc("admin_day", { p_day: lagosDay }, { token: owner })).data;
  const card = day.bookings.find((b) => b.reference === held.data.reference);
  check("the owner sees the visit, the look and the balance", card?.client === "Test Ada" && card.look === "Side-swept locs" && card.dueKobo === 1400000, `due ${card?.dueKobo}`);
  await admin("/rest/v1/team_members", { method: "POST", body: { user_id: bola.id, name: "Test stylist", role: "stylist" } });
  const asStylist = (await rpc("admin_day", { p_day: lagosDay }, { token: bola.token })).data;
  check("a stylist sees the day but not the money, and cannot edit prices", asStylist.bookings.length > 0 && asStylist.depositsKobo === null && (await rpc("admin_services", {}, { token: bola.token })).status === 403);
  await rpc("admin_set_status", { p_booking: clientId.id, p_status: "arrived" }, { token: owner });
  const jump = await rpc("admin_set_status", { p_booking: clientId.id, p_status: "cancelled" }, { token: owner });
  check("a visit cannot skip steps", jump.status >= 400);
  const log = (await admin(`/rest/v1/audit_log?target=eq.${held.data.reference}&select=action`)).data;
  check("the change is in the audit log", log.some((l) => l.action === "booking.arrived"));

  // Flooding, last because it uses up this address's allowance.
  const flood = await Promise.all(Array.from({ length: 70 }, () => fn("booking", { action: "get", token: "0".repeat(64) })));
  check("a flood is slowed down", flood.some((r) => r.status === 429), `${flood.filter((r) => r.status === 429).length} of 70 refused`);
} finally {
  for (const id of users) await admin(`/auth/v1/admin/users/${id}`, { method: "DELETE" });
  await cleanUp();
}
finish();
void publishable;
