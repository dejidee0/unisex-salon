import { cacheLife, cacheTag } from "next/cache";
import type { Database } from "./database.types";

type Row<T extends keyof Database["public"]["Tables"]> = Database["public"]["Tables"][T]["Row"];
export type Service = Row<"services">;
export type Category = Row<"service_categories">;
export type AddOn = Row<"add_ons">;
export type Look = Omit<Row<"looks">, "audience" | "length"> & { audience: "women" | "men"; length: "short" | "medium" | "long" };
export type Hours = Row<"opening_hours">;
export type Catalogue = { categories: Category[]; services: Service[]; addOns: AddOn[]; looks: Look[]; hours: Hours[]; settings: Row<"salon_settings"> | null };

async function read<T>(path: string): Promise<T[]> {
  const res = await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/${path}`, {
    headers: { apikey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY! },
    signal: AbortSignal.timeout(20_000),
  });
  if (!res.ok) throw new Error(`catalogue: ${res.status}`);
  return res.json();
}

/** Everything the public may see, cached at the edge. A price change shows within about a minute. */
export async function catalogue(): Promise<Catalogue> {
  "use cache";
  cacheLife({ stale: 60, revalidate: 60, expire: 86_400 });
  cacheTag("catalogue");
  const [categories, services, addOns, looks, hours, settings] = await Promise.all([
    read<Category>("service_categories?order=sort"),
    read<Service>("services?order=sort"),
    read<AddOn>("add_ons?order=price_kobo.desc"),
    read<Look>("looks?order=sort"),
    read<Hours>("opening_hours?order=weekday"),
    read<Row<"salon_settings">>("salon_settings"),
  ]);
  return { categories, services, addOns, looks, hours, settings: settings[0] ?? null };
}

export const fromPrice = (services: Service[], category: string) => {
  const prices = services.filter((s) => s.category === category).map((s) => s.price_kobo);
  return prices.length ? Math.min(...prices) : null;
};
