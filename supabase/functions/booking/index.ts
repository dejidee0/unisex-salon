// The public door to booking. It limits, checks shape, then lets the database decide.
import { callerIp, json, rpc, serve, sha256 } from "../_shared/core.ts";
import { paymentProvider, type Started } from "../_shared/payments.ts";

const text = (v: unknown, max: number) => (typeof v === "string" ? v.slice(0, max) : undefined);
type Reply = { error?: string; [k: string]: unknown };

/** Only our own pages may be the return address, so the link cannot send a client elsewhere. */
function returnAddress(origin: string | null) {
  const o = origin ?? "";
  const allowed = (Deno.env.get("SITE_ORIGINS") ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  const preview = Deno.env.get("PREVIEW_HOST_PATTERN");
  if (allowed.includes(o)) return o;
  if (preview && /^https:\/\//.test(o) && new RegExp(preview).test(new URL(o).hostname)) return o;
  return allowed[0];
}

serve("booking", async (req) => {
  const who = (await sha256(`ip:${callerIp(req)}`)).slice(0, 24); // The address itself is never stored.
  if (!(await rpc<boolean>("allow_request", { p_key: `booking:${who}`, p_max: 60, p_window_seconds: 600 }))) return json({ error: "slow_down" }, 429);
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") return json({ error: "bad_request" }, 400);
  const token = text(body.token, 64) ?? "";
  const answer = (r: Reply) => json(r, r.error ? (r.error === "not_found" ? 404 : 409) : 200);

  switch (body.action) {
    case "hold": {
      const phone = (text(body.phone, 30) ?? "").replace(/\D/g, "").slice(-10);
      const limits = await Promise.all([
        rpc<boolean>("allow_request", { p_key: `hold:${who}`, p_max: 12, p_window_seconds: 3600 }),
        rpc<boolean>("allow_request", { p_key: `hold-phone:${(await sha256(phone)).slice(0, 24)}`, p_max: 8, p_window_seconds: 3600 }),
      ]);
      if (limits.includes(false)) return json({ error: "slow_down" }, 429);
      return answer(await rpc<Reply>("create_hold", {
        p: {
          service: text(body.service, 60), look: text(body.look, 60), startsAt: text(body.startsAt, 40),
          addOns: Array.isArray(body.addOns) ? body.addOns.slice(0, 10).map((a: unknown) => text(a, 60)).filter(Boolean) : [],
          name: text(body.name, 80), phone: text(body.phone, 30), email: text(body.email, 200), note: text(body.note, 500),
          idempotencyKey: text(body.idempotencyKey, 100),
          ...(typeof body.reminders === "boolean" ? { reminders: body.reminders, remindersWording: text(body.remindersWording, 300) } : {}),
        },
      }));
    }
    case "pay": {
      const provider = paymentProvider();
      const started = await rpc<Started & Reply>("start_payment", { p_token: token, p_provider: provider.name });
      if (started.error) return answer(started);
      const site = returnAddress(req.headers.get("origin"));
      return json({ url: await provider.checkoutUrl(started, `${site}/visit#${token}`), test: provider.name === "fake" });
    }
    case "get":
      return answer(await rpc<Reply>("booking_by_token", { p_token: token }));
    case "cancel":
      return answer(await rpc<Reply>("cancel_by_token", { p_token: token }));
    case "move": {
      const start = text(body.startsAt, 40) ?? "";
      if (Number.isNaN(Date.parse(start))) return json({ error: "bad_time" }, 400);
      return answer(await rpc<Reply>("move_by_token", { p_token: token, p_start: start }));
    }
    default:
      return json({ error: "bad_request" }, 400);
  }
});
