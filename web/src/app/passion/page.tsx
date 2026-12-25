import type { Metadata } from "next";
import { catalogue } from "@/lib/catalogue";
import { Passion } from "./Passion";

export const metadata: Metadata = { title: "Passion, our assistant", description: "Tell Passion about your hair and get a style, a price and a time." };

export default async function Page() {
  const { services, looks } = await catalogue();
  return (
    <Passion
      services={services.map(({ slug, category, name, price_kobo, price_from, duration_min, upkeep }) => ({ slug, category, name, price_kobo, price_from, duration_min, upkeep }))}
      looks={looks.map(({ slug, name, image, note, audience, length, service_slug }) => ({ slug, name, image, note, audience, length, service_slug }))}
    />
  );
}
