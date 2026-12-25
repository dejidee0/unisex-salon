import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { catalogue } from "@/lib/catalogue";
import { duration, naira, price } from "@/lib/format";
import { Footer } from "@/ui/Footer";
import { Header } from "@/ui/Header";
import { ArrowIcon, BackIcon } from "@/ui/icons";
import { GoldLink, LookCard, Page } from "@/ui/parts";
import { Zoom } from "./Zoom";

export async function generateStaticParams() {
  return (await catalogue()).looks.map((l) => ({ slug: l.slug }));
}

export async function generateMetadata({ params }: PageProps<"/styles/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const l = (await catalogue()).looks.find((x) => x.slug === slug);
  return l ? { title: l.name, description: `${l.note} AI style inspiration. Book it at the salon.` } : {};
}

export default async function LookPage({ params }: PageProps<"/styles/[slug]">) {
  const { slug } = await params;
  const { looks, services } = await catalogue();
  const look = looks.find((l) => l.slug === slug);
  const service = services.find((s) => s.slug === look?.service_slug);
  if (!look || !service) notFound();
  const near = looks.filter((l) => l.slug !== slug && services.find((s) => s.slug === l.service_slug)?.category === service.category);

  return (
    <>
      <Header />
      <Page>
        <div className="md:grid md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] md:gap-16">
          <div className="-mx-5 md:mx-0"><Zoom name={look.image} alt={look.note} /></div>
          <div className="pt-5 md:self-center md:pt-0">
            <Link href="/styles" className="inline-flex min-h-11 items-center gap-2 text-quiet"><BackIcon /> All styles</Link>
            <h1 className="display mt-2 text-[16vw] md:text-[7.4vw]">{look.name}</h1>
            <p className="mt-4 max-w-[40ch] text-lg text-quiet md:text-xl">{look.note}</p>
            <dl className="mt-7 grid max-w-xl grid-cols-[7rem_1fr] border-t border-line">
              {[
                ["Service", service.name],
                ["Price", `${price(service)}${naira(service.price_kobo)}`],
                ["Time", duration(service.duration_min)],
                ["Suits", service.suits],
                ["Upkeep", service.upkeep],
              ].map(([k, v]) => [
                <dt key={k} className="border-b border-line py-3 text-quiet">{k}</dt>,
                <dd key={`${k}v`} className="border-b border-line py-3">{v}</dd>,
              ])}
            </dl>
            <div className="mt-7"><GoldLink href={`/book?service=${service.slug}&look=${look.slug}`}>Book this look <ArrowIcon /></GoldLink></div>
            <p className="mt-4 max-w-[48ch] text-sm text-quiet">AI style inspiration, not a client photo. Your stylist confirms what is possible for your own hair before starting.</p>
          </div>
        </div>
        {near.length > 0 && (
          <section aria-labelledby="near" className="pt-24 pb-24 md:pt-36 md:pb-36">
            <h2 id="near" className="text-xl font-medium">Close to this</h2>
            <ul className="mt-5 grid grid-cols-2 gap-x-3 gap-y-8 md:grid-cols-4 md:gap-x-6">
              {near.slice(0, 4).map((l) => <li key={l.slug}><LookCard look={l} sizes="(min-width: 768px) 25vw, 50vw" /></li>)}
            </ul>
          </section>
        )}
      </Page>
      <Footer />
    </>
  );
}
