// The only way a deposit is confirmed. Signature first, then the provider's own word, then the database.
import { hmac512, json, rpc, same, serve } from "../_shared/core.ts";
import { paymentProvider } from "../_shared/payments.ts";

serve("pay-webhook", async (req) => {
  const raw = await req.text(); // The signature covers these exact bytes.
  const provider = paymentProvider();
  const given = req.headers.get("x-paystack-signature") ?? "";
  if (!same(given, await hmac512(provider.webhookSecret, raw))) return json({ error: "bad_signature" }, 401);

  const event = JSON.parse(raw);
  const type = String(event.event ?? "");
  const d = event.data ?? {};
  if (!["charge.success", "charge.failed"].includes(type)) return json({ ok: true, ignored: type });

  let amount = Number(d.amount);
  let currency = String(d.currency ?? "");
  if (type === "charge.success") {
    const truth = await provider.confirm(String(d.reference));
    if (truth) {
      if (!truth.paid) return json({ error: "not_paid" }, 409);
      amount = truth.amountKobo;
      currency = truth.currency;
    }
  }
  const outcome = await rpc<string>("record_payment", {
    p_provider: provider.name,
    p_event_key: `${type}:${d.id ?? d.reference}`,
    p_type: type,
    p_reference: String(d.reference ?? ""),
    p_amount_kobo: Number.isSafeInteger(amount) ? amount : null,
    p_currency: currency,
    // Kept short on purpose: no card details, no email.
    p_payload: { id: d.id ?? null, status: d.status ?? null, channel: d.channel ?? null, paid_at: d.paid_at ?? null },
  });
  return json({ ok: true, outcome });
});
