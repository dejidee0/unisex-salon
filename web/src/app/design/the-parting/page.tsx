import Link from "next/link";
import { site } from "@/config/site";
import { services } from "@/demo/data";
import { duration, naira } from "@/design/format";
import { ArrowIcon } from "@/design/icons";
import { Logo } from "@/design/Logo";
import { Curtain } from "./Curtain";
import { LookIndex } from "./LookIndex";

export default function TheParting() {
  return (
    <>
      <section className="relative overflow-clip">
        <Curtain />
        <header className="relative z-10 flex justify-center pt-5 md:pt-7">
          <Link href="/design/the-parting" aria-label={site.name}>
            <Logo className="h-12 w-auto md:h-14" />
          </Link>
        </header>

        <div className="relative z-10 mx-auto flex max-w-[88rem] flex-col items-center px-5 pt-[29svh] md:min-h-[calc(90svh-6.5rem)] text-center md:px-10 md:pt-[15svh]">
          <h1 className="max-w-[9ch] font-display text-[21.5vw] leading-[0.86] font-semibold tracking-[-0.02em] md:max-w-[13ch] md:text-[min(10.2vw,23svh)]">
            Good locs start with a clean part.
          </h1>
          <p className="mt-5 max-w-[34ch] text-quiet md:mt-7 md:text-xl">
            We part, start, retwist and repair dreadlocs for men and women.
          </p>
          <Link
            href="/design/the-parting/book"
            className="mt-6 mb-10 inline-flex min-h-13 items-center gap-3 bg-gold px-7 font-medium text-ground md:mt-9"
          >
            Book your locs <ArrowIcon />
          </Link>
        </div>
      </section>

      <section aria-labelledby="menu-title" className="mx-auto max-w-[88rem] px-5 pt-10 md:px-10 md:pt-14">
        <div className="flex items-baseline justify-between gap-4">
          <h2 id="menu-title" className="text-xl font-medium">What do your locs need?</h2>
          <p className="text-sm text-quiet">Demo prices</p>
        </div>
        <ul className="mt-4 border-t border-line md:mt-6">
          {services.map((s) => (
            <li key={s.id} className="border-b border-line">
              <Link
                href="/design/the-parting/book"
                className="group grid grid-cols-[1fr_auto] items-baseline gap-x-6 gap-y-1 py-4 md:grid-cols-[1.2fr_1fr_7rem_8rem] md:py-5"
              >
                <span className="font-display text-5xl leading-none font-semibold transition-colors group-hover:text-gold md:text-7xl">{s.name}</span>
                <span className="order-3 text-quiet md:order-none">{s.detail}</span>
                <span className="order-4 text-right text-quiet md:order-none">{duration(s.minutes)}</span>
                <span className="text-right text-xl md:text-2xl">{naira(s.priceKobo)}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <LookIndex />

      <section className="mx-auto grid max-w-[88rem] gap-10 px-5 pb-24 md:grid-cols-2 md:px-10 md:pb-36">
        <div>
          <h2 className="font-display text-5xl leading-none font-semibold md:text-6xl">Not here for locs?</h2>
          <p className="mt-4 max-w-[40ch] text-quiet">
            We also do braids, barbing, wigs, treatments, nails, facials, waxing and massage.
          </p>
          <a href={site.whatsappUrl} className="mt-3 inline-flex min-h-11 items-center text-gold">
            Ask about these on WhatsApp
          </a>
        </div>
        <div>
          <h2 className="font-display text-5xl leading-none font-semibold md:text-6xl">Not sure yet?</h2>
          <p className="mt-4 max-w-[40ch] text-quiet">
            Passion is our AI assistant. Tell her about your hair and she’ll narrow it down with you.
          </p>
          <Link href="/design/the-parting/passion" className="mt-3 inline-flex min-h-11 items-center gap-2 text-gold">
            Ask Passion <ArrowIcon />
          </Link>
        </div>
      </section>
    </>
  );
}
