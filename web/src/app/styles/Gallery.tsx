"use client";

import { useSearchParams } from "next/navigation";
import type { Look } from "@/lib/catalogue";
import { LookCard } from "@/ui/parts";

type Item = Look & { category: string };
const OCCASIONS = [["everyday", "Every day"], ["work", "Work"], ["owambe", "Owambe"], ["wedding", "Wedding"], ["vacation", "Travel"]] as const;

export const Wall = ({ items }: { items: Item[] }) => (
  <ul className="grid grid-cols-2 gap-x-3 gap-y-8 md:grid-cols-4 md:gap-x-6 md:gap-y-14">
    {items.map((l, i) => (
      <li key={l.slug} className={i % 2 ? "md:mt-14 md:-mb-14" : ""}>
        <LookCard look={l} first={i < 2} sizes="(min-width: 768px) 25vw, 50vw" className="aspect-[3/4]" />
      </li>
    ))}
  </ul>
);

export function Gallery({ items, categories }: { items: Item[]; categories: { slug: string; name: string }[] }) {
  const query = useSearchParams();
  const at = (k: string) => query.get(k) ?? "";
  const set = (k: string, v: string) => {
    const next = new URLSearchParams(query);
    if (v) next.set(k, v);
    else next.delete(k);
    history.replaceState(null, "", next.size ? `?${next}` : location.pathname);
  };
  const shown = items.filter(
    (l) =>
      (!at("for") || l.audience === at("for")) &&
      (!at("service") || l.category === at("service")) &&
      (!at("length") || l.length === at("length")) &&
      (!at("occasion") || l.occasions.includes(at("occasion"))),
  );
  const pick = (k: string, label: string, options: readonly (readonly [string, string])[]) => (
    <label className="block">
      <span className="text-sm text-quiet">{label}</span>
      <select value={at(k)} onChange={(e) => set(k, e.target.value)} className="block h-12 w-full border-b border-line bg-ground pr-2 text-lg md:w-44">
        <option value="">Any</option>
        {options.map(([v, n]) => <option key={v} value={v}>{n}</option>)}
      </select>
    </label>
  );

  return (
    <>
      <div className="mt-6 grid gap-4 md:mt-10 md:flex md:items-end md:gap-10">
        <div role="group" aria-label="For" className="flex gap-7">
          {([["", "Everybody"], ["women", "Women"], ["men", "Men"]] as const).map(([v, n]) => (
            <button key={n} type="button" aria-pressed={at("for") === v} onClick={() => set("for", v)} className="min-h-12 min-w-11 border-b-2 border-transparent text-xl text-quiet aria-pressed:border-gold aria-pressed:text-ink">{n}</button>
          ))}
        </div>
        <div className="grid grid-cols-3 gap-4 md:ml-auto md:flex">
          {pick("service", "Service", categories.map((c) => [c.slug, c.name] as const))}
          {pick("length", "Length", [["short", "Short"], ["medium", "Medium"], ["long", "Long"]])}
          {pick("occasion", "Occasion", OCCASIONS)}
        </div>
      </div>
      <p role="status" className="py-5 text-sm text-quiet">{shown.length === 1 ? "1 style" : `${shown.length} styles`}</p>
      {shown.length ? <Wall items={shown} /> : (
        <div className="py-16">
          <p className="display text-6xl">Nothing matches all of that.</p>
          <button type="button" onClick={() => history.replaceState(null, "", location.pathname)} className="mt-4 min-h-11 text-gold">Show every style</button>
        </div>
      )}
    </>
  );
}
