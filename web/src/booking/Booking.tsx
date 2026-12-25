"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ApiError, booking, say } from "@/lib/api";
import type { AddOn, Category, Look, Service } from "@/lib/catalogue";
import { clock, duration, longDay, naira, price } from "@/lib/format";
import { BackIcon, CheckIcon } from "@/ui/icons";
import { Photo } from "@/ui/Photo";
import { Diary } from "./Diary";
import { GrowingLocs } from "./GrowingLocs";

type Props = {
  categories: Pick<Category, "slug" | "name">[];
  services: Pick<Service, "slug" | "category" | "name" | "detail" | "price_kobo" | "price_from" | "deposit_kobo" | "duration_min">[];
  addOns: Pick<AddOn, "slug" | "category" | "name" | "price_kobo" | "minutes">[];
  looks: Pick<Look, "slug" | "name" | "image" | "note">[];
  policy: string;
};
const REMIND = "Send me reminders about this booking on WhatsApp or email.";
const field = "mt-1 h-13 w-full border-b border-line bg-raised px-4 text-lg placeholder:text-quiet aria-invalid:border-gold";

export function Booking({ categories, services, addOns, looks, policy }: Props) {
  const query = useSearchParams();
  const service = services.find((s) => s.slug === query.get("service"));
  const look = looks.find((l) => l.slug === query.get("look"));
  const [tab, setTab] = useState(query.get("for") ?? service?.category ?? categories[0]?.slug ?? "");
  const [extras, setExtras] = useState<string[]>([]);
  const [slot, setSlot] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<{ code: string; text: string }>();
  const [held, setHeld] = useState<string>();
  const [retry] = useState(() => ({ key: "", choice: "" }));
  const title = useRef<HTMLHeadingElement>(null);
  const asked = query.get("step") === "details" && slot;
  const step = !service ? 0 : asked ? 2 : 1;

  // Each step is a real history entry, so the phone's back button goes back one step.
  const go = (change: Record<string, string | null>) => {
    const next = new URLSearchParams(query);
    for (const [k, v] of Object.entries(change)) {
      if (v) next.set(k, v);
      else next.delete(k);
    }
    history.pushState(null, "", next.size ? `?${next}` : location.pathname);
    scrollTo({ top: 0 });
  };
  const seen = useRef(step);
  useEffect(() => {
    if (seen.current !== step) title.current?.focus({ preventScroll: true });
    seen.current = step;
  }, [step]);

  const mine = addOns.filter((a) => a.category === service?.category);
  const chosen = mine.filter((a) => extras.includes(a.slug));
  const total = (service?.price_kobo ?? 0) + chosen.reduce((n, a) => n + a.price_kobo, 0);
  const minutes = (service?.duration_min ?? 0) + chosen.reduce((n, a) => n + a.minutes, 0);

  async function pay(e: React.SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    if (!service || !slot) return;
    setBusy(true);
    setError(undefined);
    const say_ = (k: string) => String(form.get(k) ?? "").trim();
    try {
      let token = held;
      if (!token) {
        const person = { name: say_("name"), phone: say_("phone"), email: say_("email"), note: say_("note") };
        // A second tap after a dropped connection repeats the same request, so it can never book twice.
        const choice = JSON.stringify([service.slug, slot, extras, person]);
        if (retry.choice !== choice) Object.assign(retry, { choice, key: crypto.randomUUID() });
        const got = await booking({
          action: "hold", service: service.slug, look: look?.slug, addOns: chosen.map((a) => a.slug), startsAt: slot, ...person, email: person.email || undefined, note: person.note || undefined,
          idempotencyKey: retry.key, reminders: form.get("reminders") === "on", remindersWording: REMIND,
        });
        token = got.token!;
        setHeld(token);
      }
      const { url } = await booking<{ url: string }>({ action: "pay", token });
      location.assign(url);
    } catch (e) {
      const code = e instanceof ApiError ? e.code : "network";
      setError({ code, text: say(e) });
      setBusy(false);
      if (["slot_taken", "not_offered", "hold_ended"].includes(code)) {
        setHeld(undefined);
        setSlot(null);
        go({ step: null });
      }
    }
  }

  const heading = (text: string, back?: () => void) => (
    <div className="mt-7 flex items-center gap-2 md:mt-10">
      {back && <button type="button" onClick={back} aria-label="Back one step" className="-ml-3 grid size-12 shrink-0 place-items-center text-quiet"><BackIcon /></button>}
      <h1 ref={title} tabIndex={-1} className="display text-[3.4rem] outline-none md:text-8xl">{text}</h1>
    </div>
  );

  return (
    <div className="mx-auto max-w-[88rem] md:grid md:grid-cols-[minmax(0,7fr)_minmax(0,4fr)] md:gap-16">
      <div className={service ? "pb-52 md:pb-24" : "pb-24 md:col-span-2"}>
        <GrowingLocs done={step} />

        {step === 0 && (
          <>
            {heading("What are we doing?")}
            <div role="group" aria-label="Kind of service" className="-mx-5 mt-5 flex gap-6 overflow-x-auto px-5 [scrollbar-width:none] md:mx-0 md:flex-wrap md:gap-8 md:px-0">
              {categories.map((c) => (
                <button key={c.slug} type="button" aria-pressed={tab === c.slug} onClick={() => setTab(c.slug)} className="min-h-12 min-w-11 shrink-0 border-b-2 border-transparent text-lg text-quiet aria-pressed:border-gold aria-pressed:text-ink">{c.name}</button>
              ))}
            </div>
            <ul className="mt-5 border-t border-line">
              {services.filter((s) => s.category === tab).map((s) => (
                <li key={s.slug} className="border-b border-line">
                  <button type="button" onClick={() => { setExtras([]); setSlot(null); go({ service: s.slug, for: null }); }} className="group grid w-full grid-cols-[1fr_auto] items-baseline gap-x-5 gap-y-1 py-5 text-left md:grid-cols-[1.3fr_1fr_7rem_10rem] md:gap-x-8">
                    <span className="display text-5xl transition-colors group-hover:text-gold md:text-7xl">{s.name}</span>
                    <span className="order-3 text-quiet md:order-none">{s.detail}</span>
                    <span className="order-4 text-right text-quiet md:order-none">{duration(s.duration_min)}</span>
                    <span className="text-right text-xl md:text-2xl"><span className="text-sm text-quiet">{price(s)}</span>{naira(s.price_kobo)}</span>
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}

        {step === 1 && service && (
          <>
            {heading("Pick a day and time", () => { setSlot(null); go({ service: null, look: null, step: null, for: service.category }); })}
            {error && <p role="alert" className="mt-4 border-l-2 border-gold pl-4">{error.text}</p>}
            <p className="mt-4 text-lg md:hidden">{service.name}, about {duration(minutes)}</p>
            {mine.length > 0 && (
              <details className="group mt-3 border-y border-line">
                <summary className="flex min-h-13 cursor-pointer list-none items-center gap-3"><span className="shrink-0">Add something?</span> <span className="truncate text-quiet">{chosen.length ? chosen.map((a) => a.name).join(", ") : mine.map((a) => a.name.toLowerCase()).join(", ")}</span><span aria-hidden="true" className="ml-auto text-2xl text-gold group-open:rotate-45">+</span></summary>
                {mine.map((a) => (
                  <label key={a.slug} className="flex min-h-12 cursor-pointer items-center gap-3 border-t border-line">
                    <input type="checkbox" checked={extras.includes(a.slug)} onChange={(e) => { setExtras((x) => (e.target.checked ? [...x, a.slug] : x.filter((y) => y !== a.slug))); setSlot(null); }} className="size-6 accent-gold" />
                    {a.name}{a.minutes > 0 && <span className="text-sm text-quiet">{duration(a.minutes)} more</span>}<span className="ml-auto">{naira(a.price_kobo)}</span>
                  </label>
                ))}
              </details>
            )}
            <div className="mt-5"><Diary service={service.slug} addOns={extras} value={slot} onPick={(s) => { setSlot(s); setError(undefined); }} /></div>
          </>
        )}

        {step === 2 && service && (
          <>
            {heading("Who is it for?", () => go({ step: null }))}
            <form id="details" onSubmit={pay} className="mt-6 grid max-w-2xl gap-5">
              <label>Your name<input name="name" required maxLength={80} autoComplete="name" className={field} aria-invalid={error?.code === "bad_name"} disabled={Boolean(held)} /></label>
              <label>Phone number<input name="phone" required type="tel" inputMode="tel" autoComplete="tel" placeholder="0803 000 0000" className={field} aria-invalid={error?.code === "bad_phone"} disabled={Boolean(held)} /></label>
              <label>Email <span className="text-quiet">(optional, for your receipt)</span><input name="email" type="email" autoComplete="email" className={field} aria-invalid={error?.code === "bad_email"} disabled={Boolean(held)} /></label>
              <label>Anything we should know? <span className="text-quiet">(optional)</span><input name="note" maxLength={500} placeholder="Sore scalp, allergies, hair length" className={field} disabled={Boolean(held)} /></label>
              <label className="flex min-h-12 items-center gap-3"><input type="checkbox" name="reminders" className="size-6 shrink-0 accent-gold" disabled={Boolean(held)} />{REMIND}</label>
              <p className="max-w-[60ch] text-sm text-quiet">{policy} <Link href="/policies" className="inline-block py-3 underline underline-offset-4">Booking policy and privacy</Link></p>
              {error && <p role="alert" className="border-l-2 border-gold pl-4">{error.text}</p>}
            </form>
          </>
        )}
      </div>

      {service && (
        <aside aria-label="Your booking" className="fixed inset-x-0 bottom-0 z-10 border-t border-line bg-ground px-5 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] md:sticky md:top-10 md:mt-40 md:mb-24 md:self-start md:border-t-0 md:bg-raised md:p-8">
          {look && (
            <div className="mb-7 hidden grid-cols-[6rem_1fr] items-end gap-4 md:grid">
              <Photo name={look.image} alt={look.note} sizes="6rem" className="aspect-[3/4] w-full object-cover object-[50%_30%]" />
              <p>{look.name}<span className="block text-sm text-quiet">AI style inspiration</span></p>
            </div>
          )}
          <h2 className="display hidden text-5xl md:block">{service.name}</h2>
          <p className="hidden text-quiet md:mt-3 md:block">{service.detail}. About {duration(minutes)}.</p>
          <dl className="grid grid-cols-[1fr_auto] gap-x-4 md:mt-7 md:gap-y-3">
            <dt className={slot ? "sr-only md:not-sr-only" : "hidden md:block"}>When</dt>
            <dd className={slot ? "col-span-2 md:col-span-1 md:text-right" : "hidden text-right text-quiet md:block"}>{slot ? `${longDay(slot)}, ${clock(slot)}` : "Not chosen yet"}</dd>
            {chosen.map((a) => [<dt key={a.slug} className="hidden md:block">{a.name}</dt>, <dd key={`${a.slug}p`} className="hidden text-right md:block">{naira(a.price_kobo)}</dd>])}
            <dt className="text-quiet md:text-ink">Total</dt>
            <dd className="text-right"><span className="text-sm text-quiet">{price(service)}</span>{naira(total)}</dd>
            <dt className="hidden md:block">Left to pay at the salon</dt>
            <dd className="hidden text-right md:block">{naira(total - service.deposit_kobo)}</dd>
          </dl>
          {step === 1 ? (
            <button type="button" disabled={!slot} onClick={() => go({ step: "details" })} className="mt-3 min-h-13 w-full bg-gold px-6 font-medium text-ground transition-colors disabled:bg-line disabled:text-ink md:mt-7">{slot ? "Continue" : "Choose a time"}</button>
          ) : (
            <button type="submit" form="details" disabled={busy} className="mt-3 min-h-13 w-full bg-gold px-6 font-medium text-ground transition-colors disabled:bg-line disabled:text-ink md:mt-7">
              {busy ? "Holding your chair…" : `Pay ${naira(service.deposit_kobo)} deposit`}
            </button>
          )}
          {held && !busy && <p className="mt-2 flex items-center gap-1 text-sm text-quiet"><CheckIcon /> Your chair is held for ten minutes.</p>}
        </aside>
      )}
    </div>
  );
}
