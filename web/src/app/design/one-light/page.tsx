import Link from "next/link";
import { site } from "@/config/site";
import { looks } from "@/demo/data";
import { ArrowIcon, VoiceIcon } from "@/design/icons";
import { LookImage } from "@/design/LookImage";
import { Logo } from "@/design/Logo";
import { Strand } from "@/strand/Strand";

const link = "inline-flex min-h-11 min-w-11 items-center";

export default function OneLight() {
  return (
    <>
      <section className="relative flex min-h-[calc(100svh-2.25rem)] flex-col overflow-clip">
        {/* The one light in the room: a pool behind the loc, no gradient on type. */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[radial-gradient(60%_46%_at_72%_24%,#2b231c_0%,#14100d_46%,transparent_100%)] md:bg-[radial-gradient(42%_70%_at_74%_34%,#2b231c_0%,#14100d_50%,transparent_100%)]"
        />
        <Strand
          mode="hang"
          thickness={0.33}
          reach={0.95}
          company
          className="absolute top-0 right-[4vw] h-[54svh] w-[70vw] md:right-[2vw] md:h-full md:w-[36vw]"
        />
        <header className="relative z-10 flex items-center gap-14 px-5 pt-4 md:px-10 md:pt-7">
          <Link href="/design/one-light" aria-label={site.name}>
            <Logo className="h-11 w-auto md:h-14" />
          </Link>
          <nav aria-label="Main" className="hidden gap-9 md:flex">
            <a className={link} href="#styles">Locs</a>
            <a className={link} href="#other">Other services</a>
            <Link className={link} href="/design/one-light/passion">Ask Passion</Link>
          </nav>
        </header>

        <div className="relative z-10 mt-auto px-5 pb-7 md:max-w-[62vw] md:px-10 md:pb-14">
          <h1 className="font-display text-[23vw] leading-[0.84] font-medium tracking-[-0.025em] [font-stretch:62.5%] md:text-[min(15vw,37svh)]">
            Dreadlocs, by&nbsp;hand.
          </h1>
          <p className="mt-6 max-w-[34ch] text-quiet md:mt-[5.5vw] md:text-xl">
            Starter locs, retwists, repairs and colour, for men and women.
          </p>
          <div className="mt-6 flex items-center gap-6 md:mt-9">
            <Link
              href="/design/one-light/book"
              className="inline-flex min-h-13 items-center gap-3 bg-gold px-6 font-medium text-ground"
            >
              Book your locs <ArrowIcon />
            </Link>
            <a href="#styles" className={`${link} underline decoration-line underline-offset-8`}>
              See loc styles
            </a>
          </div>
        </div>
      </section>

      <section id="styles" aria-labelledby="styles-title" className="scroll-mt-6 pt-20 md:pt-36">
        <div className="flex flex-col gap-3 px-5 md:flex-row md:items-end md:justify-between md:px-10">
          <h2 id="styles-title" className="font-display text-6xl leading-[0.95] [font-stretch:62.5%] md:text-8xl">
            Pick your size first.
          </h2>
          <p className="max-w-[40ch] text-quiet">
            Size decides everything after it: time in the chair, how you style it, how often you come back.
          </p>
        </div>
        <ul className="mt-9 flex snap-x snap-mandatory scroll-px-5 gap-3 overflow-x-auto px-5 pb-6 [scrollbar-color:var(--color-line)_transparent] md:mt-14 md:scroll-px-10 md:gap-5 md:px-10">
          {looks.map((look, i) => (
            <li key={look.id} className="w-[80vw] shrink-0 snap-start md:w-[36vw]">
              <figure>
                <LookImage look={look} eager={i === 0} sizes="(min-width: 768px) 36vw, 80vw" className="aspect-[4/5] w-full object-cover" />
                <figcaption className="pt-4">
                  <span className="flex items-baseline justify-between gap-4">
                    <span className="font-display text-4xl [font-stretch:75%] md:text-5xl">{look.name}</span>
                    <span className="shrink-0 text-sm text-quiet">Illustration</span>
                  </span>
                  <span className="mt-2 block max-w-[42ch] text-quiet">{look.note}</span>
                </figcaption>
              </figure>
              <Link href="/design/one-light/book" className={`${link} mt-2 gap-2 text-gold`}>
                Book this look <ArrowIcon />
              </Link>
            </li>
          ))}
        </ul>
        <p className="px-5 text-sm text-quiet md:px-10">
          Drawn to show size and texture. Your stylist confirms what is possible for your hair.
        </p>
      </section>

      <section id="other" className="grid gap-14 px-5 py-24 md:grid-cols-[1.3fr_1fr] md:gap-20 md:px-10 md:py-40">
        <Link href="/design/one-light/passion" className="group block border-t border-line pt-6">
          <span className="flex items-center gap-3 text-gold">
            <VoiceIcon /> Ask Passion, our AI assistant
          </span>
          <span className="mt-4 block font-display text-5xl leading-none [font-stretch:62.5%] md:text-7xl">
            Not sure what your hair can take? Talk it through.
          </span>
        </Link>
        <div className="border-t border-line pt-6">
          <h2 className="font-medium">Other services</h2>
          <p className="mt-4 max-w-[36ch] text-quiet">
            Braids, barbing, wigs, treatments, nails, facials, waxing and massage. Same chair, same care.
          </p>
          <a href={site.whatsappUrl} className={`${link} mt-3 text-gold`}>
            Ask about these on WhatsApp
          </a>
        </div>
      </section>
    </>
  );
}
