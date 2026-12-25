// LOCAL FAKE of Paystack's side. Refuses to run in production, or once a real key exists.
import { hmac512, isProduction, json, serve } from "../_shared/core.ts";
import { paymentProvider } from "../_shared/payments.ts";

serve("fake-pay", async (req) => {
  if (isProduction || Deno.env.get("PAYSTACK_SECRET_KEY")) return json({ error: "off" }, 404);
  const provider = paymentProvider();
  const { reference, amountKobo, succeed } = await req.json();
  if (!/^ljh-[0-9a-f]{24}$/.test(reference) || !Number.isSafeInteger(amountKobo)) return json({ error: "bad_request" }, 400);
  const raw = JSON.stringify({
    event: succeed ? "charge.success" : "charge.failed",
    data: { id: `fake-${crypto.randomUUID()}`, reference, amount: amountKobo, currency: "NGN", status: succeed ? "success" : "failed", channel: "test" },
  });
  const res = await fetch(`${Deno.env.get("SUPABASE_URL")}/functions/v1/pay-webhook`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-paystack-signature": await hmac512(provider.webhookSecret, raw) },
    body: raw,
  });
  return json(await res.json(), res.status);
});
