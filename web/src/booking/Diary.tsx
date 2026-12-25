"use client";

import { useEffect, useState } from "react";
import { freeTimes, say, type Slot } from "@/lib/api";
import { addDays, clock, dayLabel, lagosDate } from "@/lib/format";
import { ArrowIcon, BackIcon } from "@/ui/icons";

const DAYS = 4;
const ROWS = 6;

/** The diary, laid out like a parted scalp: the lines are the partings. */
export function Diary({ service, addOns, value, onPick }: { service: string; addOns: string[]; value: string | null; onPick: (at: string) => void }) {
  const [today] = useState(() => lagosDate(new Date()));
  const [from, setFrom] = useState(today);
  const [all, setAll] = useState(false);
  const [again, setAgain] = useState(0);
  const [got, setGot] = useState<{ key: string; slots: Slot[]; error?: string }>();
  const extras = addOns.join();
  const key = `${service}|${from}|${extras}|${again}`;

  useEffect(() => {
    let live = true;
    freeTimes(service, from, DAYS, extras ? extras.split(",") : [])
      .then((slots) => live && setGot({ key, slots }))
      .catch((e) => live && setGot({ key, slots: [], error: say(e) }));
    return () => {
      live = false;
    };
  }, [service, from, extras, key]);

  const loading = got?.key !== key;
  const days = Array.from({ length: DAYS }, (_, i) => addDays(from, i));
  const by = (d: string) => (loading ? [] : got.slots.filter((s) => s.day === d));
  const more = !all && days.some((d) => by(d).length > ROWS);
  const step = (n: number) => {
    setFrom((f) => addDays(f, n));
    setAll(false);
  };

  if (!loading && got.error) {
    return (
      <div role="alert" className="border-y border-line py-8">
        <p className="max-w-[44ch]">{got.error}</p>
        <button type="button" onClick={() => setAgain((n) => n + 1)} className="mt-2 min-h-11 text-gold">Try again</button>
      </div>
    );
  }
  return (
    <div>
      <div className="flex items-center justify-between">
        <button type="button" aria-label="Earlier days" disabled={from <= today} onClick={() => step(-DAYS)} className="-ml-3 grid size-12 place-items-center disabled:text-line"><BackIcon /></button>
        <p role="status" className="text-sm text-quiet">{loading ? "Checking the diary…" : got.slots.length ? "Lagos time" : "No free times on these days"}</p>
        <button type="button" aria-label="Later days" disabled={from > addDays(today, 50)} onClick={() => step(DAYS)} className="-mr-3 grid size-12 place-items-center disabled:text-line"><ArrowIcon /></button>
      </div>
      <div className="grid min-h-[27rem] grid-cols-4 border-y border-line">
        {days.map((d) => {
          const { week, date } = dayLabel(d);
          const free = by(d);
          return (
            <section key={d} aria-label={`${week} ${date}`} className="border-line not-first:border-l">
              <h3 className="border-b border-line py-3 text-center">
                <span className="display block text-3xl md:text-4xl">{week}</span>
                <span className="text-sm text-quiet">{date}</span>
              </h3>
              {free.slice(0, all ? undefined : ROWS).map((s) => (
                <button
                  key={s.starts_at}
                  type="button"
                  aria-pressed={s.starts_at === value}
                  onClick={() => onPick(s.starts_at)}
                  className="block min-h-14 w-full border-b border-line text-[0.95rem] transition-colors last:border-b-0 hover:bg-raised aria-pressed:bg-gold aria-pressed:font-medium aria-pressed:text-ground md:min-h-15 md:text-lg"
                >
                  {clock(s.starts_at)}
                </button>
              ))}
              {!loading && !free.length && <p className="grid min-h-14 place-items-center text-[0.95rem] text-quiet">None</p>}
            </section>
          );
        })}
      </div>
      {more && <button type="button" onClick={() => setAll(true)} className="mt-1 min-h-12 text-gold">Later times on these days</button>}
    </div>
  );
}
