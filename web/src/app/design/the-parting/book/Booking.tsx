"use client";

import Link from "next/link";
import { days, services } from "@/demo/data";
import { duration, naira } from "@/design/format";
import { BackIcon, CheckIcon } from "@/design/icons";
import { useBooking } from "@/design/useBooking";

const steps = ["Service", "Time", "Deposit"];

/** Each finished step lets its loc down to full length. */
function GrowingLocs({ done }: { done: number }) {
  return (
    <ol className="grid grid-cols-3 md:gap-6">
      {steps.map((name, i) => {
        const state = i < done ? "0%" : i === done ? "-38%" : "-72%";
        return (
          <li key={name} aria-current={i === done ? "step" : undefined} className="text-center">
            <span className="block h-28 overflow-clip md:h-44" aria-hidden="true">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={`/art/loc-${i + 1}-90.webp`}
                alt=""
                width={90}
                height={1376}
                className="mx-auto h-full w-9 object-cover object-bottom transition-transform duration-1000 ease-settle motion-reduce:transition-none md:w-14"
                style={{ transform: `translateY(${state})` }}
              />
            </span>
            <span className={`mt-2 inline-flex items-center gap-1 ${i === done ? "text-gold" : "text-quiet"}`}>
              {i < done && <CheckIcon />}
              {name}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

export function Booking() {
  const b = useBooking();
  return (
    <main className="mx-auto max-w-[88rem] pb-44 md:px-10 md:pb-24">
      <div className="grid md:grid-cols-[minmax(0,7fr)_minmax(0,4fr)] md:gap-16">
        <div className="px-5 md:px-0">
          <GrowingLocs done={b.asked ? 3 : b.slot ? 2 : 1} />

          <div className="mt-7 flex items-center gap-3 md:mt-12">
            <Link href="/design/the-parting" aria-label="Back to loc styles" className="grid size-11 shrink-0 place-items-center text-quiet">
              <BackIcon />
            </Link>
            <h1 className="font-display text-5xl leading-none font-semibold md:text-8xl">Pick a day and time</h1>
          </div>

          <fieldset className="mt-6 md:mt-10">
            <legend className="text-sm text-quiet">Service</legend>
            <div className="mt-2 flex flex-wrap justify-between gap-x-2 md:justify-start md:gap-x-5">
              {services.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  aria-pressed={s.id === b.service.id}
                  onClick={() => b.chooseService(s.id)}
                  className="min-h-11 border-b-2 border-transparent text-lg text-quiet aria-pressed:border-gold aria-pressed:text-ink"
                >
                  {s.name}
                </button>
              ))}
            </div>
          </fieldset>

          {/* The diary, laid out like a parted scalp: gold lines are the partings. */}
          <div className="mt-7 grid grid-cols-4 border-y border-line md:mt-12">
            {days.map((d) => (
              <section key={d.id} aria-label={`${d.label} ${d.date}`} className="border-line not-first:border-l">
                <h2 className="border-b border-line py-3 text-center">
                  <span className="block font-display text-3xl leading-none font-semibold md:text-4xl">{d.label}</span>
                  <span className="text-sm text-quiet">{d.date}</span>
                </h2>
                {d.slots.length ? (
                  d.slots.map((s) => {
                    const on = d.id === b.day.id && s === b.slot;
                    return (
                      <button
                        key={s}
                        type="button"
                        aria-pressed={on}
                        onClick={() => {
                          b.chooseDay(d.id);
                          b.chooseSlot(s);
                        }}
                        className="block min-h-14 w-full border-b border-line text-[0.95rem] transition-colors last:border-b-0 hover:bg-raised aria-pressed:bg-gold aria-pressed:font-medium aria-pressed:text-ground md:min-h-16 md:text-lg"
                      >
                        {s}
                      </button>
                    );
                  })
                ) : (
                  <p className="grid min-h-14 place-items-center text-[0.95rem] text-quiet md:min-h-16">Full</p>
                )}
              </section>
            ))}
          </div>
          <p className="mt-3 text-sm text-quiet">Lagos time. These times are demo data.</p>
        </div>

        <aside className="fixed inset-x-0 bottom-0 border-t border-line bg-ground px-5 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] md:sticky md:top-10 md:mt-44 md:self-start md:border-t-0 md:bg-raised md:p-8">
          <h2 className="hidden font-display text-5xl leading-none font-semibold md:block">{b.service.name}</h2>
          <p className="hidden text-quiet md:mt-3 md:block">
            {b.service.detail}. About {duration(b.service.minutes)}.
          </p>
          <dl className="flex items-baseline justify-between md:mt-8 md:grid md:grid-cols-[1fr_auto] md:gap-y-3">
            <dt className="hidden md:block">When</dt>
            <dd className="hidden text-right md:block">{b.slot ? `${b.day.label} ${b.day.date}, ${b.slot}` : "Not chosen yet"}</dd>
            <dt className="text-quiet md:text-ink">Total</dt>
            <dd className="text-right">{naira(b.service.priceKobo)}</dd>
            <dt className="text-quiet md:text-ink">At the salon</dt>
            <dd className="text-right">{naira(b.service.priceKobo - b.service.depositKobo)}</dd>
          </dl>
          <button
            type="button"
            disabled={!b.slot}
            onClick={b.ask}
            className="mt-3 min-h-13 w-full bg-gold px-6 font-medium text-ground transition-colors disabled:bg-line disabled:text-ink md:mt-8"
          >
            {b.slot ? `Pay ${naira(b.service.depositKobo)} deposit` : "Choose a time to continue"}
          </button>
          <p role="status" className="mt-2 min-h-6 text-sm text-quiet">
            {b.asked ? "Payment is not connected in this preview. Nothing was charged." : ""}
          </p>
        </aside>
      </div>
    </main>
  );
}
