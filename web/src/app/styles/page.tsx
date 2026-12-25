import type { Metadata } from "next";
import { Suspense } from "react";
import { catalogue } from "@/lib/catalogue";
import { Footer } from "@/ui/Footer";
import { Header } from "@/ui/Header";
import { Page } from "@/ui/parts";
import { Gallery, Wall } from "./Gallery";

export const metadata: Metadata = { title: "Styles for men and women", description: "Pick a style, see it large, then book it." };

export default async function Styles() {
  const { looks, categories, services } = await catalogue();
  const kind = Object.fromEntries(services.map((s) => [s.slug, s.category]));
  const items = looks.map((l) => ({ ...l, category: kind[l.service_slug] ?? "" }));
  return (
    <>
      <Header />
      <Page>
        <h1 className="display pt-6 text-[17vw] md:pt-10 md:text-[9vw]">Find one to show us</h1>
        <p className="mt-4 max-w-[60ch] text-quiet">Made with AI to show a style, not photos of our clients. Your stylist confirms what is possible for your own hair.</p>
        <Suspense fallback={<div className="pt-52 md:pt-24"><Wall items={items} /></div>}>
          <Gallery items={items} categories={categories.map((c) => ({ slug: c.slug, name: c.name }))} />
        </Suspense>
        <div className="h-24 md:h-36" />
      </Page>
      <Footer />
    </>
  );
}
