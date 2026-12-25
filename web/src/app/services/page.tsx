import type { Metadata } from "next";
import Link from "next/link";
import { catalogue } from "@/lib/catalogue";
import { Footer } from "@/ui/Footer";
import { Header } from "@/ui/Header";
import { ServiceRow, TextLink, Page } from "@/ui/parts";
import { Photo } from "@/ui/Photo";

export const metadata: Metadata = { title: "Services and prices", description: "Every service, with its price and time in the chair. Locs, braids, barbing, wigs, colour, nails and skin." };

export default async function Services() {
  const { categories, services } = await catalogue();
  return (
    <>
      <Header />
      <Page>
        <h1 className="display pt-6 text-[17vw] md:pt-10 md:text-[9vw]">Services and prices</h1>
        <nav aria-label="Jump to" className="mt-5 flex flex-wrap gap-x-6 md:mt-8">
          {categories.map((c) => <a key={c.slug} href={`#${c.slug}`} className="inline-flex min-h-11 min-w-11 items-center text-quiet hover:text-ink">{c.name}</a>)}
        </nav>
        {categories.map((c, i) => (
          <section key={c.slug} id={c.slug} aria-labelledby={`${c.slug}-t`} className="scroll-mt-6 pt-16 md:grid md:grid-cols-[17rem_1fr] md:gap-12 md:pt-28">
            <Link href={`/services/${c.slug}`} tabIndex={-1} aria-hidden="true" className="mb-6 block overflow-clip md:mb-0">
              <Photo name={c.image ?? ""} alt="" first={i === 0} sizes="(min-width: 768px) 17rem, 100vw" className="aspect-[5/4] w-full object-cover object-[50%_40%] md:aspect-[3/4]" />
            </Link>
            <div>
              <div className="flex flex-wrap items-baseline justify-between gap-x-8">
                <h2 id={`${c.slug}-t`} className="text-2xl font-medium">{c.name}</h2>
                <TextLink href={`/services/${c.slug}`}>{`More about ${c.name.toLowerCase()}`}</TextLink>
              </div>
              <ul className="mt-3 border-t border-line">{services.filter((s) => s.category === c.slug).map((s) => <ServiceRow key={s.slug} s={s} />)}</ul>
            </div>
          </section>
        ))}
        <p className="py-20 text-sm text-quiet">“From” means length and thickness can change the price. We agree it with you before we start.</p>
      </Page>
      <Footer />
    </>
  );
}
