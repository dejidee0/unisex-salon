import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/database.types";

/** Signed in as a team member. The database checks the role and second factor on every call. */
export const db = createClient<Database>(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!);

export type Me = { name: string; role: "owner" | "stylist" | "front_desk" };
export type Booking = {
  id: string; reference: string; status: "held" | "confirmed" | "arrived" | "completed" | "no_show"; startsAt: string; endsAt: string;
  service: string; addOns: { name: string }[]; client: string; phone: string; visits: number; note: string | null; look: string | null; lookImage: string | null;
  priceKobo: number; paidKobo: number; dueKobo: number; source: string; isDemo: boolean; with: string | null;
};
export type Day = {
  day: string; bookings: Booking[]; depositsKobo: number | null;
  blocks: { id: number; who: string; reason: string | null; from: string; to: string }[];
  refunds: { id: string; amountKobo: number; reason: string; reference: string; client: string }[] | null;
  toMessage: { id: string; kind: string; client: string; phone: string; payload: { service?: string; startsAt?: string } }[];
};
export type Priced = { slug: string; name: string; category: string; priceKobo: number; depositKobo: number; minutes: number; isActive: boolean; isDemo: boolean };

const WORDS: Record<string, string> = {
  not_allowed: "Your account cannot do that.", second_factor_needed: "Enter your six-digit code first.", bad_step: "That booking has already moved on. The list has been refreshed.",
  bad_phone: "That phone number looks short.", bad_name: "Add the client’s name.", closed: "The salon is closed now, or that service would run past closing.",
  nobody_free: "Nobody with that skill is free right now, or no chair is.", has_booking: "There is a booking in that time. Move it first.",
  bad_time: "Check the start and end times.", bad_figures: "The deposit cannot be more than the price, and the time must be sensible.", bad_choice: "Pick a service.",
};
export async function ask<T>(call: PromiseLike<{ data: unknown; error: { message: string } | null }>): Promise<T> {
  const { data, error } = await call;
  const code = error?.message ?? (data as { error?: string } | null)?.error;
  if (code) throw new Error(WORDS[code] ?? "That did not work. Check your network and try again.");
  return data as T;
}
