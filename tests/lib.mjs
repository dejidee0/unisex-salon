// Shared by the backend tests. Runs against the DEVELOPMENT project only, and removes what it creates.
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const env = Object.fromEntries(
  readFileSync(join(dirname(fileURLToPath(import.meta.url)), "..", ".env"), "utf8")
    .split(/\r?\n/).map((l) => l.match(/^([A-Z_0-9]+)=(.*)$/)).filter(Boolean)
    .map((m) => [m[1], m[2].trim().replace(/^["']|["']$/g, "")]),
);
export const url = env.SUPABASE_URL.replace(/\/$/, "");
export const publishable = env.SUPABASE_PUBLISHABLE_KEY;
const secret = env.SUPABASE_SECRET_KEY;
export const env_ = env;

export async function rest(path, { key = publishable, token, method = "GET", body, headers = {} } = {}) {
  const send = () => fetch(`${url}${path}`, {
    method,
    headers: { apikey: key, ...(token ? { authorization: `Bearer ${token}` } : {}), "content-type": "application/json", ...headers },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  // This line drops often; reads and deletes are safe to repeat.
  const res = await send().catch((e) => (method === "GET" || method === "DELETE" ? send() : Promise.reject(e)));
  const text = await res.text();
  let data;
  try { data = text ? JSON.parse(text) : null; } catch { data = text; }
  return { status: res.status, data };
}
export const admin = (path, o = {}) => rest(path, { ...o, key: secret });
export const rpc = (name, body, o = {}) => rest(`/rest/v1/rpc/${name}`, { method: "POST", body, ...o });
export const adminRpc = (name, body) => rpc(name, body, { key: secret });

let passed = 0;
const failed = [];
export function check(name, ok, detail = "") {
  if (ok) passed++;
  else failed.push(name);
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `  (${detail})` : ""}`);
}
export function finish() {
  console.log(`\n${passed} passed, ${failed.length} failed`);
  process.exitCode = failed.length ? 1 : 0;
}
/** Test phones are 0900 100 00xx, a block the tests own, so clean-up cannot touch anyone else. */
export const testPhone = (n) => `0900${String(1_000_000 + n).slice(-7)}`;
export async function cleanUp() {
  await admin("/rest/v1/payment_events?event_key=like.test-*", { method: "DELETE" });
  const { data } = await admin("/rest/v1/clients?select=id&phone=like.%2B23490010000*");
  if (!data?.length) return;
  const ids = `(${data.map((c) => c.id).join(",")})`;
  const b = (await admin(`/rest/v1/bookings?select=id&client_id=in.${ids}`)).data ?? [];
  const bookings = `(${b.map((x) => x.id).join(",")})`;
  if (b.length) {
    await admin(`/rest/v1/refund_tasks?booking_id=in.${bookings}`, { method: "DELETE" });
    await admin(`/rest/v1/payments?booking_id=in.${bookings}`, { method: "DELETE" });
    await admin(`/rest/v1/bookings?id=in.${bookings}`, { method: "DELETE" });
  }
  await admin("/rest/v1/payment_events?event_key=like.test-*", { method: "DELETE" });
  await admin(`/rest/v1/clients?id=in.${ids}`, { method: "DELETE" });
}
export async function freeSlots(service, days = 14) {
  const { data } = await rpc("get_availability", { p_service: service, p_days: days });
  return data.map((s) => s.starts_at);
}
