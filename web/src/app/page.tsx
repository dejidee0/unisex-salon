import Link from "next/link";
import { LineUp } from "@/home/LineUp";
import { catalogue, fromPrice, type Look } from "@/lib/catalogue";
import { naira } from "@/lib/format";
import { Strand } from "@/strand/Strand";
import { Footer } from "@/ui/Footer";
import { Header } from "@/ui/Header";
import { ArrowIcon } from "@/ui/icons";
import { GoldLink, LookCard, ServiceRow, TextLink } from "@/ui/parts";
import { Photo } from "@/ui/Photo";

const HERO = ["side-swept-locs", "skin-fade-waves", "waist-knotless", "blunt-bob"];
const WALL = ["copper-afro", "stitch-knot", "fulani-beads", "sculpted-beard", "honey-lengths", "full-afro", "tapered-crop", "short-twists"];
/** The wall is hung like a real one: nothing lines up into tidy cards. */
const HANG = ["", "md:mt-24", "md:mt-8", "md:mt-32", "md:-mt-16", "md:mt-8", "md:-mt-8", "md:mt-16"];
const JOURNEY = [
  ["Day one", "Parted and coiled by hand."],
  ["Around month three", "Budding. The coils begin to hold."],
  ["Around a year", "Locked from root to tip."],
  ["Years on", "Yours, and nobody else’s."],
] as const;

export default async function Home() {
  const { categories, services, looks } = await catalogue();
  const pick = (slugs: string[]) => slugs.map((s) => looks.find((l) => l.slug === s)).filter((l): l is Look => Boolean(l));
  const locs = services.filter((s) => s.category === "locs");

  return (
    <>
      <main id="main">
        <section className="relative overflow-clip">
          <Header over />
          <div className="-mt-6 md:mt-0 md:pt-8">
            <LineUp guests={pick(HERO).map(({ slug, name, note, image }) => ({ slug, name, note, image }))} />
          </div>
          <div className="px-5 pt-1 pb-10 md:px-10 md:pt-12 md:pb-16">
            <h1 className="display text-[16.2vw] leading-[0.88] md:text-[9.15vw] md:whitespace-nowrap">Good hair is for everybody.</h1>
            <div className="mt-5 grid gap-5 md:mt-8 md:flex md:items-center md:gap-12">
              <p className="max-w-[46ch] text-quiet md:text-xl">Dreadlocs, braids, barbing, wigs, colour, nails and skin. For men and women, under one roof.</p>
              <div className="flex items-center gap-7">
                <GoldLink href="/book">Book now <ArrowIcon /></GoldLink>
                <Link href="/styles" className="inline-flex min-h-11 items-center underline decoration-line underline-offset-8">See styles</Link>
              </div>
            </div>
          </div>
        </section>

        <section aria-labelledby="services" className="px-5 pt-14 md:px-10 md:pt-28">
          <h2 id="services" className="text-xl font-medium">What are you coming in for?</h2>
          <ul className="mt-5 border-t border-line">
            {categories.map((c) => {
              const from = fromPrice(services, c.slug);
              return (
                <li key={c.slug} className="border-b border-line">
                  <Link href={`/services/${c.slug}`} className="group grid grid-cols-[6.5rem_1fr] items-center gap-x-5 py-4 md:grid-cols-[10rem_1.5fr_1fr_9rem] md:gap-x-10 md:py-5">
                    <span className="row-span-2 block aspect-[4/5] overflow-clip md:row-span-1">
                      <Photo name={c.image ?? ""} alt={c.name} sizes="(min-width: 768px) 10rem, 6.5rem" className="size-full object-cover object-[50%_34%] transition-transform duration-1000 ease-draw group-hover:scale-105" />
                    </span>
                    <span className="display self-end text-[2.6rem] transition-colors group-hover:text-gold md:self-center md:text-7xl">{c.name}</span>
                    <span className="col-start-2 self-start pt-2 text-quiet md:col-start-auto md:self-center md:pt-0">
                      {c.tagline}
                      {from !== null && <span className="mt-1 block text-ink md:hidden">from {naira(from)}</span>}
                    </span>
                    {from !== null && <span className="hidden text-right text-xl md:block"><span className="text-sm text-quiet">from </span>{naira(from)}</span>}
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>

        <section aria-labelledby="locs" className="pt-24 md:pt-44">
          <div className="relative">
            <Photo name="hands-locs" alt="Hands retwisting a loc at the root" sizes="100vw" className="h-[62svh] w-full object-cover md:h-auto md:max-h-[86svh]" />
            <p className="absolute right-0 bottom-0 bg-ground px-5 py-2 text-sm md:px-10">AI style inspiration</p>
          </div>
          <div className="px-5 md:px-10">
            <div className="grid gap-6 pt-8 md:grid-cols-[1.5fr_1fr] md:items-end md:gap-16 md:pt-12">
              <h2 id="locs" className="display text-[17vw] md:text-[9vw]">Locs are our finest skill.</h2>
              <div className="md:pb-3">
                <p className="max-w-[44ch] text-quiet md:text-xl">Even partings. Roots that hold without hurting. Old locs repaired, new ones started the right size for your hair.</p>
                <div className="mt-3"><TextLink href="/services/locs">Everything about locs</TextLink></div>
              </div>
            </div>
            <ul className="mt-10 border-t border-line md:mt-16">{locs.map((s) => <ServiceRow key={s.slug} s={s} />)}</ul>

            <div className="mt-16 flex items-baseline justify-between gap-4 md:mt-28">
              <h3 className="text-xl font-medium">How a loc grows up</h3>
              <span className="text-sm text-quiet">Illustration</span>
            </div>
            <ol className="-mx-5 mt-5 flex snap-x scroll-px-5 gap-3 overflow-x-auto px-5 pb-4 [scrollbar-color:var(--color-line)_transparent] md:mx-0 md:grid md:grid-cols-4 md:gap-5 md:px-0">
              {JOURNEY.map(([when, what], i) => (
                <li key={when} className="w-[62vw] shrink-0 snap-start md:w-auto">
                  <Photo name={`journey-${i + 1}`} alt={`${when}: ${what}`} sizes="(min-width: 768px) 25vw, 62vw" className="aspect-[3/4] w-full object-cover" />
                  <p className="mt-3 text-lg">{when}</p>
                  <p className="text-quiet">{what}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section aria-labelledby="styles" className="px-5 pt-28 md:px-10 md:pt-48">
          <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-4">
            <h2 id="styles" className="display text-[15vw] md:text-[7.4vw]">Find one to show us.</h2>
            <div className="flex gap-8 md:pb-3">
              <TextLink href="/styles?for=women">For women</TextLink>
              <TextLink href="/styles?for=men">For men</TextLink>
            </div>
          </div>
          <ul className="mt-8 grid grid-cols-2 gap-x-3 gap-y-8 md:mt-14 md:grid-cols-4 md:gap-x-6 md:gap-y-14">
            {pick(WALL).map((l, i) => (
              <li key={l.slug} className={HANG[i]}>
                <LookCard look={l} sizes="(min-width: 768px) 25vw, 50vw" className={i % 3 === 0 ? "aspect-[3/4]" : "aspect-[4/5]"} />
              </li>
            ))}
          </ul>
          <p className="mt-8 max-w-[60ch] text-sm text-quiet">These people were made with AI to show a style. Your stylist confirms what is possible for your own hair.</p>
        </section>

        <section aria-labelledby="passion" className="pt-28 pb-24 md:pt-48 md:pb-40">
          <Strand mode="wave" thickness={0.3} energy={0.16} className="h-32 w-full md:h-60" />
          <div className="grid gap-5 px-5 pt-6 md:grid-cols-[1.6fr_1fr] md:items-end md:gap-16 md:px-10">
            <h2 id="passion" className="display text-[15vw] md:text-[7.4vw]">Not sure? Ask Passion.</h2>
            <div className="md:pb-3">
              <p className="max-w-[42ch] text-quiet md:text-xl">Our assistant narrows it down with you: the style, the price, the time in the chair. For anything else, a person answers on WhatsApp.</p>
              <div className="mt-3"><TextLink href="/passion">Talk it through</TextLink></div>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
