import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { catalogue } from "@/lib/catalogue";
import { duration, naira, price } from "@/lib/format";
import { Footer } from "@/ui/Footer";
import { Header } from "@/ui/Header";
import { ArrowIcon } from "@/ui/icons";
import { GoldLink, LookCard, TextLink } from "@/ui/parts";
import { Photo } from "@/ui/Photo";
import { LocsGuide } from "./LocsGuide";

export async function generateStaticParams() {
  return (await catalogue()).categories.map((c) => ({ category: c.slug }));
}

export async function generateMetadata({ params }: PageProps<"/services/[category]">): Promise<Metadata> {
  const { category } = await params;
  const c = (await catalogue()).categories.find((x) => x.slug === category);
  return c ? { title: c.name, description: `${c.tagline}. ${c.story}` } : {};
}

export default async function CategoryPage({ params }: PageProps<"/services/[category]">) {
  const { category } = await params;
  const { categories, services, looks, addOns } = await catalogue();
  const c = categories.find((x) => x.slug === category);
  if (!c) notFound();
  const mine = services.filter((s) => s.category === c.slug);
  const styles = looks.filter((l) => mine.some((s) => s.slug === l.service_slug));
  const extras = addOns.filter((a) => a.category === c.slug);

  return (
    <>
      <main id="main">
        <section className="relative">
          <Header over />
          <div className="grid md:min-h-[92svh] md:grid-cols-2">
            <div className="relative h-[62svh] md:order-2 md:h-auto">
              <Photo name={c.image ?? ""} alt={c.name} first sizes="(min-width: 768px) 50vw, 96vw" className="absolute inset-0 size-full object-cover object-[50%_35%]" />
              <p className="absolute right-0 bottom-0 bg-ground px-5 py-2 text-sm md:px-10">AI style inspiration</p>
            </div>
            <div className="flex flex-col justify-end px-5 pt-6 md:px-10 md:pt-36 md:pb-14">
              <h1 className="display text-[18vw] md:text-[8.6vw]">{c.name}</h1>
              <p className="mt-5 max-w-[42ch] text-quiet md:mt-8 md:text-xl">{c.story}</p>
              <div className="mt-6 flex flex-wrap items-center gap-x-7 gap-y-2 md:mt-9">
                <GoldLink href={`/book?for=${c.slug}`}>Book now <ArrowIcon /></GoldLink>
                {styles.length > 0 && <TextLink href={`/styles?service=${c.slug}`}>{`${styles.length} styles`}</TextLink>}
              </div>
            </div>
          </div>
        </section>

        <section aria-label="Services" className="px-5 pt-20 md:px-10 md:pt-32">
          <ul className="border-t border-line">
            {mine.map((s) => (
              <li key={s.slug} className="grid gap-5 border-b border-line py-7 md:grid-cols-[14rem_1.2fr_1fr_auto] md:items-center md:gap-10 md:py-8">
                <Photo name={s.image ?? ""} alt={`${s.name}: ${s.detail}`} sizes="(min-width: 768px) 14rem, 96vw" className="aspect-[5/4] w-full object-cover object-[50%_42%] md:aspect-square" />
                <div>
                  <h2 className="display text-5xl md:text-6xl">{s.name}</h2>
                  <p className="mt-2 text-quiet">{s.detail}</p>
                  <p className="mt-3 text-xl"><span className="text-sm text-quiet">{price(s)}</span>{naira(s.price_kobo)}</p>
                </div>
                <dl className="grid grid-cols-[6.5rem_1fr] gap-y-1">
                  <dt className="text-quiet">Suits</dt><dd>{s.suits}</dd>
                  <dt className="text-quiet">Time</dt><dd>{duration(s.duration_min)}</dd>
                  <dt className="text-quiet">Upkeep</dt><dd>{s.upkeep}</dd>
                </dl>
                <GoldLink href={`/book?service=${s.slug}`}>Book<span className="sr-only"> {s.name}</span></GoldLink>
              </li>
            ))}
          </ul>
          {extras.length > 0 && (
            <p className="mt-6 text-quiet">Add while you’re here: {extras.map((a) => `${a.name.toLowerCase()} (${naira(a.price_kobo)})`).join(", ")}.</p>
          )}
        </section>

        {c.slug === "locs" && <LocsGuide />}

        {styles.length > 0 && (
          <section aria-labelledby="looks" className="px-5 pt-24 md:px-10 md:pt-40">
            <h2 id="looks" className="display text-[14vw] md:text-[6.4vw]">Styles to show us</h2>
            <ul className="mt-7 grid grid-cols-2 gap-x-3 gap-y-8 md:mt-12 md:grid-cols-4 md:gap-x-6 md:gap-y-12">
              {styles.slice(0, 8).map((l) => <li key={l.slug}><LookCard look={l} sizes="(min-width: 768px) 25vw, 50vw" /></li>)}
            </ul>
            <p className="mt-8 max-w-[60ch] text-sm text-quiet">Made with AI to show a style. Your stylist confirms what is possible for your own hair.</p>
          </section>
        )}
        <div className="h-24 md:h-36" />
      </main>
      <Footer />
    </>
  );
}
