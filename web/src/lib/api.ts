/** The browser's only two doors: free times, and the booking function. It sends choices and never a price. */
const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
const apikey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;

export type Visit = {
  reference: string; status: "held" | "confirmed" | "arrived" | "completed" | "no_show" | "cancelled" | "expired";
  service: string; addOns: { name: string; priceKobo: number }[]; look: string | null;
  startsAt: string; endsAt: string; priceKobo: number; depositKobo: number; paidKobo: number;
  holdExpiresAt: string | null; freeChangeUntil: string; token?: string;
};
export type Slot = { day: string; starts_at: string };

const WORDS: Record<string, string> = {
  bad_phone: "That phone number looks short. Use a Nigerian number, like 0803 000 0000.",
  bad_name: "Please tell us your name.",
  bad_email: "That email does not look right. You can also leave it empty.",
  not_offered: "That time is no longer offered. Pick another one.",
  slot_taken: "Somebody took that time a moment ago. Pick another one.",
  too_many_holds: "You already have two chairs held. Pay for one, or wait ten minutes.",
  slow_down: "Too many tries from this connection. Wait a few minutes, or message us on WhatsApp.",
  hold_ended: "Your ten minutes ran out and the chair was released. Pick a time again.",
  too_late: "It is too close to your visit to change this here. Message us on WhatsApp.",
  not_found: "We could not find that booking. Check the link, or message us on WhatsApp.",
};
export class ApiError extends Error {
  constructor(public code: string) {
    super(WORDS[code] ?? "We could not reach the salon. Check your network and try again. Nothing was charged.");
  }
}

async function send<T>(path: string, body: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${base}${path}`, { method: "POST", headers: { apikey, "content-type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(25_000) });
  } catch {
    throw new ApiError("network");
  }
  const data = await res.json().catch(() => null);
  if (!res.ok || !data || data.error) throw new ApiError(data?.error ?? "network");
  return data as T;
}

export const freeTimes = (service: string, from: string, days: number, addOns: string[]) =>
  send<Slot[]>("/rest/v1/rpc/get_availability", { p_service: service, p_from: from, p_days: days, p_add_ons: addOns });
export const booking = <T = Visit>(body: { action: string; [k: string]: unknown }) => send<T>("/functions/v1/booking", body);
export const fakePay = (body: { reference: string; amountKobo: number; succeed: boolean }) => send("/functions/v1/fake-pay", body);
export const say = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong. Try again.");
