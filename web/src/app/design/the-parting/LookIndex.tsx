"use client";

import Link from "next/link";
import { useState } from "react";
import { looks } from "@/demo/data";
import { ArrowIcon } from "@/design/icons";
import { LookImage } from "@/design/LookImage";
import css from "./curtain.module.css";

/** Names first, picture second: compare sizes by tapping down the list. */
export function LookIndex() {
  const [id, setId] = useState("honey");
  const look = looks.find((l) => l.id === id) ?? looks[0]!;
  return (
    <section
      aria-labelledby="index-title"
      className="mx-auto grid max-w-[88rem] gap-x-14 gap-y-6 px-5 py-20 md:grid-cols-[minmax(0,7fr)_minmax(0,6fr)] md:px-10 md:py-32"
    >
      <figure className="relative">
        <LookImage key={look.id} look={look} sizes="(min-width: 768px) 50vw, 92vw" className={`${css.reveal} aspect-[1/1] w-full object-cover md:aspect-[4/5]`} />
        <figcaption className="mt-3 flex items-baseline justify-between gap-4 text-sm text-quiet">
          <span>Illustration, not a client photo</span>
        </figcaption>
      </figure>
      <div className="flex flex-col">
        <h2 id="index-title" className="text-xl font-medium">Compare loc styles</h2>
        <div role="group" aria-labelledby="index-title" className="mt-3 flex flex-wrap gap-x-5 md:mt-5 md:block">
          {looks.map((l) => (
            <button
              key={l.id}
              type="button"
              aria-pressed={l.id === id}
              onClick={() => setId(l.id)}
              className="block min-h-12 text-left font-display text-[2.6rem] leading-none font-semibold text-[#8b8176] transition-colors hover:text-ink aria-pressed:text-gold md:w-full md:py-1 md:text-[min(5.6vw,6.5rem)] md:whitespace-nowrap md:leading-[0.98]"
            >
              {l.name}
            </button>
          ))}
        </div>
        <div className="mt-5 min-h-32 md:mt-auto md:pt-8" aria-live="polite">
          <p className="max-w-[42ch] text-lg">{look.note}</p>
          <Link href="/design/the-parting/book" className="mt-2 inline-flex min-h-11 items-center gap-2 text-gold">
            Book this look <ArrowIcon />
          </Link>
          <p className="mt-2 max-w-[46ch] text-sm text-quiet">Your stylist confirms what is possible for your hair.</p>
        </div>
      </div>
    </section>
  );
}
