import type { Metadata } from "next";
import { Suspense } from "react";
import { Booking } from "@/booking/Booking";
import { GrowingLocs } from "@/booking/GrowingLocs";
import { catalogue } from "@/lib/catalogue";
import { Header } from "@/ui/Header";
import { Page } from "@/ui/parts";

export const metadata: Metadata = { title: "Book", description: "Pick a service and a time. A small deposit holds your chair." };

export default async function Book() {
  const { categories, services, addOns, looks, settings } = await catalogue();
  return (
    <>
      <Header />
      <Page>
        <Suspense fallback={<div className="mx-auto min-h-svh max-w-[88rem]"><GrowingLocs done={0} /><h1 className="display mt-7 text-[3.4rem] md:mt-10 md:text-8xl">Opening the diary…</h1></div>}>
          <Booking
            categories={categories.map(({ slug, name }) => ({ slug, name }))}
            services={services.map(({ slug, category, name, detail, price_kobo, price_from, deposit_kobo, duration_min }) => ({ slug, category, name, detail, price_kobo, price_from, deposit_kobo, duration_min }))}
            addOns={addOns.map(({ slug, category, name, price_kobo, minutes }) => ({ slug, category, name, price_kobo, minutes }))}
            looks={looks.map(({ slug, name, image, note }) => ({ slug, name, image, note }))}
            policy={settings?.policy_text ?? ""}
          />
        </Suspense>
      </Page>
    </>
  );
}
