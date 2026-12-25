import { isProduction } from "./core.ts";

export type Started = { reference: string; amountKobo: number; email: string | null; booking: string };
export interface PaymentProvider {
  name: "paystack" | "fake";
  webhookSecret: string;
  /** Returns the page where the client pays. */
  checkoutUrl(p: Started, returnTo: string): Promise<string>;
  /** Asks the provider directly, so a leaked webhook secret alone is not enough. */
  confirm(reference: string): Promise<{ paid: boolean; amountKobo: number; currency: string } | null>;
}

function paystack(key: string): PaymentProvider {
  const call = async (path: string, init?: RequestInit) => {
    const res = await fetch(`https://api.paystack.co${path}`, {
      ...init,
      headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
      signal: AbortSignal.timeout(15_000),
    });
    if (!res.ok) throw new Error(`paystack ${res.status}`);
    return (await res.json()).data;
  };
  return {
    name: "paystack",
    webhookSecret: key,
    async checkoutUrl(p, returnTo) {
      const email = p.email ?? Deno.env.get("PAYMENT_FALLBACK_EMAIL"); // Paystack insists on one; guests may have none.
      if (!email) throw new Error("PAYMENT_FALLBACK_EMAIL is not set");
      const data = await call("/transaction/initialize", {
        method: "POST",
        body: JSON.stringify({ email, amount: p.amountKobo, currency: "NGN", reference: p.reference, callback_url: returnTo, metadata: { booking: p.booking } }),
      });
      return data.authorization_url;
    },
    async confirm(reference) {
      const d = await call(`/transaction/verify/${encodeURIComponent(reference)}`);
      return { paid: d.status === "success", amountKobo: d.amount, currency: d.currency };
    },
  };
}

/** LOCAL FAKE. No money moves. It signs its events like the real one, so the same webhook code is exercised. */
function fake(secret: string): PaymentProvider {
  return {
    name: "fake",
    webhookSecret: secret,
    checkoutUrl: (p, returnTo) => {
      const page = new URL("/pay/test", returnTo);
      page.searchParams.set("ref", p.reference);
      page.searchParams.set("amount", String(p.amountKobo));
      page.hash = new URL(returnTo).hash;
      return Promise.resolve(page.href);
    },
    confirm: () => Promise.resolve(null),
  };
}

export function paymentProvider(): PaymentProvider {
  const key = Deno.env.get("PAYSTACK_SECRET_KEY");
  if (key) {
    if (!isProduction && key.startsWith("sk_live_")) throw new Error("A live Paystack key must never be used outside production");
    if (isProduction && !key.startsWith("sk_live_")) throw new Error("Production needs a live Paystack key");
    return paystack(key);
  }
  const secret = Deno.env.get("FAKE_PAY_SECRET");
  if (isProduction || !secret) throw new Error("No payment provider. The fake one refuses to start in production");
  return fake(secret);
}
