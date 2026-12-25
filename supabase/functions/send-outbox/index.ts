// Sends due emails. Called every minute by the database, with a shared secret. WhatsApp ones wait for a person.
import { isProduction, json, rpc, same, serve } from "../_shared/core.ts";

type Message = { id: string; dedupe_key: string; kind: string; booking_id: string; payload: { reference: string; service: string; startsAt: string; paidKobo: number; dueKobo: number } };
const naira = (k: number) => `₦${(k / 100).toLocaleString("en-NG")}`;
const when = (iso: string) => new Intl.DateTimeFormat("en-NG", { timeZone: "Africa/Lagos", weekday: "long", day: "numeric", month: "long", hour: "numeric", minute: "2-digit" }).format(new Date(iso));

function write(m: Message) {
  const p = m.payload;
  const facts = `${p.service}\n${when(p.startsAt)}, Lagos time\nPaid: ${naira(p.paidKobo)}. To pay at the salon: ${naira(p.dueKobo)}\nReference: ${p.reference}`;
  if (m.kind === "booking_confirmed") return { subject: `You are booked: ${when(p.startsAt)}`, text: `Your chair is saved.\n\n${facts}\n\nTo move or cancel, use the private link you were shown after paying, or message us on WhatsApp: +234 905 593 2407.` };
  if (m.kind === "reminder_24h") return { subject: "See you tomorrow", text: `A quick reminder.\n\n${facts}\n\nCannot make it? Tell us on WhatsApp: +234 905 593 2407.` };
  return { subject: "See you in two hours", text: `Nearly time.\n\n${facts}` };
}

interface EmailChannel { name: string; send(to: string, subject: string, text: string, key: string): Promise<void> }
function channel(): EmailChannel {
  const key = Deno.env.get("BREVO_API_KEY");
  const from = Deno.env.get("EMAIL_FROM");
  if (key && from) {
    return {
      name: "brevo",
      async send(to, subject, textContent, dedupe) {
        const res = await fetch("https://api.brevo.com/v3/smtp/email", {
          method: "POST",
          headers: { "api-key": key, "content-type": "application/json" },
          body: JSON.stringify({ sender: { email: from, name: "Lady J Hairmpire Studio" }, to: [{ email: to }], subject, textContent, headers: { "X-Dedupe": dedupe } }),
          signal: AbortSignal.timeout(15_000),
        });
        if (!res.ok) throw new Error(`brevo ${res.status}`);
      },
    };
  }
  if (isProduction) throw new Error("No email provider. The fake one refuses to start in production");
  return { name: "fake-email", send: () => Promise.resolve() }; // LOCAL FAKE: nothing leaves.
}

serve("send-outbox", async (req) => {
  const expected = Deno.env.get("JOB_SECRET") ?? "";
  if (expected.length < 32 || !same(req.headers.get("x-job-secret") ?? "", expected)) return json({ error: "not_allowed" }, 401);
  const out = channel();
  const due = await rpc<(Message & { to_email: string })[]>("take_outbox", { p_limit: 20 });
  let sent = 0;
  for (const m of due) {
    let ok = true;
    try {
      const { subject, text } = write(m);
      await out.send(m.to_email, subject, text, m.dedupe_key);
      sent++;
    } catch (e) {
      ok = false;
      console.error("send-outbox", e instanceof Error ? e.message : "failed"); // No address in the log.
    }
    await rpc("finish_outbox", { p_id: m.id, p_ok: ok, p_via: out.name });
  }
  return json({ due: due.length, sent, via: out.name });
});
