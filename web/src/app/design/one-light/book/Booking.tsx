"use client";

import Link from "next/link";
import { days, services } from "@/demo/data";
import { duration, naira } from "@/design/format";
import { BackIcon } from "@/design/icons";
import { useBooking } from "@/design/useBooking";
import { Strand } from "@/strand/Strand";

export function Booking() {
  const b = useBooking();
  return (
    <main className="grid gap-x-16 pb-44 md:min-h-[calc(100svh-2.25rem)] md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] md:pb-0">
      <div className="relative flex flex-col px-5 pt-3 md:sticky md:top-0 md:h-[calc(100svh-2.25rem)] md:px-10 md:pt-7">
        <Link href="/design/one-light" className="inline-flex min-h-11 items-center gap-2 self-start text-quiet">
          <BackIcon /> Back to styles
        </Link>
        <Strand mode="coil" thickness={0.2} progress={b.progress} className="pointer-events-none absolute top-1 right-3 aspect-square w-[40vw] md:static md:mx-auto md:my-auto md:w-full md:max-w-[72svh]" />
        <p className="sr-only" aria-live="polite">
          {b.slot ? "Last step: your deposit." : "Step 2 of 3: choose a time."}
        </p>
      </div>

      <div className="px-5 pt-14 md:px-0 md:pt-12 md:pr-10 md:pb-48">
        <h1 className="max-w-[11ch] md:max-w-none font-display text-[14.5vw] leading-[0.92] [font-stretch:62.5%] md:text-[min(5.4vw,7rem)]">
          {b.slot ? `${b.day.label} at ${b.slot}.` : "When should we expect you?"}
        </h1>

        <label className="mt-5 block md:mt-8">
          <span className="text-sm text-quiet">You are booking</span>
          <select
            value={b.service.id}
            onChange={(e) => b.chooseService(e.target.value)}
            className="mt-1 block min-h-13 w-full border-b border-line bg-ground text-xl"
          >
            {services.map((s) => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </select>
          <span className="mt-2 block text-quiet">
            {b.service.detail}. About {duration(b.service.minutes)}.
          </span>
        </label>

        <fieldset className="mt-6 md:mt-9">
          <legend className="text-sm text-quiet">Day</legend>
          <div className="mt-2 grid grid-cols-4 gap-2">
            {days.map((d) => (
              <button
                key={d.id}
                type="button"
                aria-pressed={d.id === b.day.id}
                onClick={() => b.chooseDay(d.id)}
                className="min-h-16 border-b-2 border-line text-left text-quiet transition-colors aria-pressed:border-gold aria-pressed:text-ink"
              >
                <span className="block font-display text-3xl [font-stretch:75%]">{d.label}</span>
                <span className="text-sm">{d.date}</span>
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset className="mt-6 md:mt-9">
          <legend className="text-sm text-quiet">Start time, Lagos</legend>
          {b.day.slots.length ? (
            <div className="mt-2 grid grid-cols-2 gap-x-6">
              {b.day.slots.map((s) => (
                <button
                  key={s}
                  type="button"
                  aria-pressed={s === b.slot}
                  onClick={() => b.chooseSlot(s)}
                  className="min-h-16 border-b border-line text-left font-display text-4xl [font-stretch:75%] transition-colors hover:text-gold aria-pressed:border-gold aria-pressed:text-gold md:min-h-20 md:text-5xl"
                >
                  {s}
                </button>
              ))}
            </div>
          ) : (
            <p className="mt-4 max-w-[38ch]">
              Saturday is full. Pick another day, or we can tell you first if a place opens.
            </p>
          )}
        </fieldset>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-10 border-t border-line bg-ground px-5 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] md:left-auto md:w-[54.5%] md:px-0 md:pr-10 md:pl-8">
        <div className="flex items-baseline justify-between gap-4">
          <p>
            {naira(b.service.priceKobo)} <span className="text-sm text-quiet">demo price</span>
          </p>
          <p className="text-sm text-quiet">{naira(b.service.priceKobo - b.service.depositKobo)} at the salon</p>
        </div>
        <button
          type="button"
          disabled={!b.slot}
          onClick={b.ask}
          className="mt-3 min-h-13 w-full bg-gold px-6 font-medium text-ground transition-colors disabled:bg-raised disabled:text-quiet"
        >
          {b.slot ? `Pay ${naira(b.service.depositKobo)} deposit` : "Choose a time to continue"}
        </button>
        <p role="status" className="mt-2 min-h-6 text-sm text-quiet">
          {b.asked ? "Payment is not connected in this preview. Nothing was charged." : ""}
        </p>
      </div>
    </main>
  );
}
