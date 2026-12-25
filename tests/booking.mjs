// Booking, money and permission rules, tested against the real development database.
//   node tests/booking.mjs
import { admin, adminRpc, check, cleanUp, finish, freeSlots, rest, rpc, testPhone } from "./lib.mjs";
const hold = (n, startsAt, more = {}) =>
  adminRpc("create_hold", { p: { service: "fade", phone: testPhone(n), name: `Test ${n}`, startsAt, ...more } }).then((r) => r.data);
const pay = (key, ref, amount, type = "charge.success", currency = "NGN") =>
  adminRpc("record_payment", { p_provider: "fake", p_event_key: `test-${RUN}-${key}`, p_type: type, p_reference: ref, p_amount_kobo: amount, p_currency: currency, p_payload: {} }).then((r) => r.data);
const RUN = Date.now();
const begin = (token) => adminRpc("start_payment", { p_token: token, p_provider: "fake" }).then((r) => r.data);
const booking = async (ref) => (await admin(`/rest/v1/bookings?reference=eq.${ref}`)).data[0];

await cleanUp();
try {
  // 1. Double booking. Only one demo stylist cuts hair, so one slot can hold one person.
  let slots = await freeSlots("fade");
  check("free times are offered", slots.length > 10, `${slots.length} slots in 14 days`);
  const target = slots.at(-1);
  const t = Date.now();
  const race = await Promise.all(Array.from({ length: 50 }, (_, i) => hold(i, target)));
  const won = race.filter((r) => r?.reference);
  check("50 requests at one slot give exactly one booking", won.length === 1, `${won.length} won, ${race.filter((r) => r?.error === "slot_taken").length} told it was taken, ${Date.now() - t}ms`);
  check("the slot is gone from the calendar", !(await freeSlots("fade")).includes(target));
  const mine = await booking(won[0].reference);
  const claims = (await admin(`/rest/v1/resource_claims?booking_id=eq.${mine.id}`)).data;
  const dup = await admin("/rest/v1/resource_claims", { method: "POST", body: { resource_id: claims[0].resource_id, period: claims[0].period, reason: "test" } });
  check("the database itself refuses an overlap, with no app code involved", dup.status >= 400 && dup.data.code === "23P01", dup.data?.message);

  // 2. The server decides the price.
  slots = (await freeSlots("fade")).slice(-40);
  const cheat = await hold(60, slots[0], { priceKobo: 1, depositKobo: 1, price_kobo: 1, addOns: ["beard-add", "nail-art"] });
  check("a tampered price is ignored, and foreign add-ons are dropped", cheat.priceKobo === 700000 && cheat.depositKobo === 200000 && cheat.addOns.length === 1, `total ${cheat.priceKobo}, deposit ${cheat.depositKobo}`);
  check("a time off the grid is refused", (await hold(61, new Date(Date.parse(slots[4]) + 7 * 60000).toISOString())).error === "not_offered");
  check("a time in the past is refused", (await hold(61, "2020-01-06T10:00:00Z")).error === "not_offered");
  check("a bad phone is refused", (await adminRpc("create_hold", { p: { service: "fade", phone: "12", name: "x", startsAt: slots[4] } })).data.error === "bad_phone");
  const same = { idempotencyKey: `test-key-${Date.now()}` };
  const [k1, k2] = [await hold(62, slots[6], same), await hold(62, slots[6], same)];
  check("the same tap sent twice makes one booking", k1.reference === k2.reference && k2.repeated === true);

  // 3. Deposits.
  const p1 = await begin(cheat.token);
  check("the wrong amount never confirms", (await pay("wrong", p1.reference, 100)) === "amount_mismatch" && (await booking(cheat.reference)).status === "held");
  const p2 = await begin(k2.token);
  check("a paid deposit confirms", (await pay("ok", p2.reference, p2.amountKobo)) === "confirmed" && (await booking(k1.reference)).status === "confirmed");
  check("the same event again changes nothing", (await pay("ok", p2.reference, p2.amountKobo)) === "duplicate" && (await booking(k1.reference)).paid_kobo === p2.amountKobo);
  check("a second event for a paid deposit changes nothing", (await pay("ok2", p2.reference, p2.amountKobo)) === "already_paid" && (await booking(k1.reference)).paid_kobo === p2.amountKobo);
  check("an unknown payment is recorded and ignored", (await pay("ghost", "nope", 5)) === "unknown_reference");
  const queued = (await admin(`/rest/v1/outbox?select=kind,channel&booking_id=eq.${(await booking(k1.reference)).id}`)).data;
  check("confirming queues the messages once", queued.length === 3 && new Set(queued.map((q) => q.kind)).size === 3, queued.map((q) => `${q.kind}/${q.channel}`).join(", "));

  // 4. Paying after the ten minutes.
  const expire = (ref) => admin(`/rest/v1/bookings?reference=eq.${ref}`, { method: "PATCH", body: { hold_expires_at: "2020-01-01T00:00:00Z" } });
  const late = await hold(63, slots[10]);
  const p3 = await begin(late.token);
  await expire(late.reference);
  const taker = await hold(64, slots[10]);
  check("a hold that ran out frees the slot for the next person", Boolean(taker.reference), JSON.stringify(taker).slice(0, 90));
  check("late money for a slot that is gone becomes a refund, not a double booking", (await pay("late", p3.reference, p3.amountKobo)) === "refund_due" && (await booking(late.reference)).status === "expired");
  const late2 = await hold(65, slots[14]);
  const p4 = await begin(late2.token);
  await expire(late2.reference);
  await hold(66, slots[20]); // sweeps the expired hold away
  check("late money for a slot still free is honoured", (await pay("late2", p4.reference, p4.amountKobo)) === "confirmed_late");

  // 5. Private link: move and cancel.
  const moved = (await adminRpc("move_by_token", { p_token: k2.token, p_start: slots[24] })).data;
  check("a client can move their visit", Date.parse(moved.startsAt) === Date.parse(slots[24]) && (await freeSlots("fade")).some((s) => s === slots[6]));
  const blocked = (await adminRpc("move_by_token", { p_token: k2.token, p_start: slots[14] })).data;
  check("moving onto a taken time fails and keeps the old one", blocked.error === "slot_taken" && Date.parse((await booking(k1.reference)).starts_at) === Date.parse(slots[24]));
  const gone = (await adminRpc("cancel_by_token", { p_token: k2.token })).data;
  check("cancelling in time opens a refund", gone.status === "cancelled" && gone.refundDue === true);
  check("a guessed link finds nothing", (await adminRpc("booking_by_token", { p_token: "0".repeat(64) })).data.error === "not_found");

  // 6. What a stranger with the public key can do: read the catalogue and free times, nothing else.
  const open = [];
  for (const table of ["clients", "bookings", "payments", "payment_events", "refund_tasks", "outbox", "audit_log", "consents", "team_members", "resources", "resource_claims", "stylist_hours"]) {
    const r = await rest(`/rest/v1/${table}?select=*&limit=1`);
    if (r.status === 200) open.push(table);
  }
  check("private tables are closed to the public key", !open.length, open.join(", ") || "12 tables refused");
  const fns = [["create_hold", { p: {} }], ["record_payment", { p_provider: "fake", p_event_key: "test-x", p_type: "charge.success", p_reference: "x", p_amount_kobo: 1, p_currency: "NGN", p_payload: {} }], ["start_payment", { p_token: "x", p_provider: "fake" }], ["booking_by_token", { p_token: "x" }], ["cancel_by_token", { p_token: "x" }], ["allow_request", { p_key: "x", p_max: 1, p_window_seconds: 1 }], ["admin_day", {}], ["admin_services", {}], ["demo_records", {}]];
  const callable = [];
  for (const [f, b] of fns) if ((await rpc(f, b)).status < 400) callable.push(f);
  check("private functions are closed to the public key", !callable.length, callable.join(", ") || `${fns.length} functions refused`);
  const exposed = (await adminRpc("exposed_functions", {})).data;
  const list = (role) => exposed.filter((e) => e.role_name === role).map((e) => e.function_name).sort().join(",");
  check("only one function is open to the public", list("anon") === "get_availability", list("anon"));
  check("signed-in users reach only the role-checked admin functions", list("authenticated").split(",").every((f) => f === "get_availability" || f.startsWith("admin_")), `${list("authenticated").split(",").length} functions`);
  const write = await rest("/rest/v1/services?slug=eq.fade", { method: "PATCH", body: { price_kobo: 1 } });
  check("the public key cannot change a price", write.status >= 400 && (await rest("/rest/v1/services?slug=eq.fade")).data[0].price_kobo === 500000, `HTTP ${write.status}`);
} finally {
  await cleanUp();
}
finish();
