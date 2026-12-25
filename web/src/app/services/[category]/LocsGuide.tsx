"use client";

import { useState } from "react";
import { ArrowIcon } from "@/ui/icons";
import { GoldLink } from "@/ui/parts";
import { Photo } from "@/ui/Photo";

const HAIR = [["none", "No locs yet"], ["young", "Under a year"], ["grown", "Over a year"]] as const;
const NEED = [["fresh", "Neat roots"], ["style", "An occasion"], ["fix", "Something broke"], ["colour", "New colour"]] as const;

/** Plain rules a stylist would use. No AI, and nothing is stored. */
function advise(hair: string, need: string) {
  if (hair === "none") return { service: "start-locs", say: "Start with a set. We measure your hair first, because length and density decide the size." };
  if (need === "fix") return { service: "loc-repair", say: "Book a repair. Bring any loc that came off; we can often attach it again." };
  if (need === "colour") return hair === "young"
    ? { service: "retwist", say: "Wait for colour until your locs are over a year old. A retwist now keeps them strong for it." }
    : { service: "loc-colour", say: "Your locs are ready for colour. We test one strand before we touch the rest." };
  if (need === "style") return { service: "loc-styling", say: "Book styling. If your last retwist was over four weeks ago, do that first." };
  return { service: "retwist", say: "A retwist. Every four to eight weeks is enough; more often can thin the roots." };
}

const SIZES = [
  ["Micro", "Hundreds of locs. The most styling choice, and the longest day in the chair."],
  ["Small", "Moves like loose hair. Retwists take patience."],
  ["Medium", "The easy middle. Suits most heads."],
  ["Thick", "Bold and low effort. Needs dense hair."],
] as const;
const CARE = [
  ["Wash", "Every one to two weeks. Clean hair locks faster than dirty hair."],
  ["Dry", "All the way through. Damp locs start to smell."],
  ["Sleep", "In a satin scarf or on a satin pillow."],
  ["Oil", "Lightly, on the scalp. Heavy wax stays inside a loc for good."],
] as const;

function Choice({ name, options, value, onPick }: { name: string; options: readonly (readonly [string, string])[]; value: string; onPick: (v: string) => void }) {
  return (
    <fieldset>
      <legend className="text-quiet">{name}</legend>
      <div className="mt-1 flex flex-wrap gap-x-7">
        {options.map(([id, label]) => (
          <button key={id} type="button" aria-pressed={value === id} onClick={() => onPick(id)} className="min-h-12 border-b-2 border-transparent text-lg text-quiet transition-colors aria-pressed:border-gold aria-pressed:text-ink md:text-xl">{label}</button>
        ))}
      </div>
    </fieldset>
  );
}

export function LocsGuide() {
  const [hair, setHair] = useState("none");
  const [need, setNeed] = useState("fresh");
  const tip = advise(hair, need);
  return (
    <>
      <section aria-labelledby="find" className="px-5 pt-24 md:grid md:grid-cols-2 md:gap-16 md:px-10 md:pt-40">
        <div>
          <h2 id="find" className="display text-[15vw] md:text-[7vw]">Find my locs</h2>
          <div className="mt-6 grid gap-5">
            <Choice name="My locs are" options={HAIR} value={hair} onPick={setHair} />
            {hair !== "none" && <Choice name="I want" options={NEED} value={need} onPick={setNeed} />}
          </div>
        </div>
        <div className="mt-8 self-end border-t border-line pt-5" aria-live="polite">
          <p className="max-w-[36ch] text-2xl leading-snug md:text-3xl">{tip.say}</p>
          <div className="mt-6"><GoldLink href={`/book?service=${tip.service}`}>Book this <ArrowIcon /></GoldLink></div>
        </div>
      </section>

      <section aria-labelledby="sizes" className="grid gap-8 px-5 pt-24 md:grid-cols-2 md:gap-16 md:px-10 md:pt-40">
        <div className="relative">
          <Photo name="detail-loc-lengths" alt="Locs close up, showing the texture" sizes="(min-width: 768px) 50vw, 96vw" className="aspect-square w-full object-cover md:aspect-[4/5]" />
          <p className="absolute right-0 bottom-0 bg-ground px-3 py-2 text-sm">AI style inspiration</p>
        </div>
        <div className="grid content-center gap-14">
          <div>
            <h2 id="sizes" className="display text-6xl md:text-7xl">Size comes first</h2>
            <dl className="mt-6 border-t border-line">
              {SIZES.map(([n, d]) => <div key={n} className="grid grid-cols-[6rem_1fr] border-b border-line py-3"><dt>{n}</dt><dd className="text-quiet">{d}</dd></div>)}
            </dl>
          </div>
          <div>
            <h2 className="display text-6xl md:text-7xl">Looking after them</h2>
            <dl className="mt-6 border-t border-line">
              {CARE.map(([n, d]) => <div key={n} className="grid grid-cols-[6rem_1fr] border-b border-line py-3"><dt>{n}</dt><dd className="text-quiet">{d}</dd></div>)}
            </dl>
          </div>
        </div>
      </section>
    </>
  );
}
