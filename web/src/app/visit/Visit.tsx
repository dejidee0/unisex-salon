"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Diary } from "@/booking/Diary";
import { site } from "@/config/site";
import { booking, say, type Visit as V } from "@/lib/api";
import { clock, longDay, naira } from "@/lib/format";

type Named = { slug: string; name: string }[];
const stamp = (at: string) => new Date(at).toISOString().replace(/[-:]|\.\d+/g, "");
const calendar = (v: V) =>
  `data:text/calendar;charset=utf-8,${encodeURIComponent(["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Lady J//Booking//EN", "BEGIN:VEVENT", `UID:${v.reference}@ladyj`, `DTSTAMP:${stamp(new Date().toISOString())}`, `DTSTART:${stamp(v.startsAt)}`, `DTEND:${stamp(v.endsAt)}`, `SUMMARY:${v.service} at ${site.shortName}`, "END:VEVENT", "END:VCALENDAR"].join("\r\n"))}`;

/** The private page behind a client's link. The key sits after the #, so it never reaches a server log. */
export function Visit({ services, addOns, policy }: { services: Named; addOns: Named; policy: string }) {
  const [v, setV] = useState<V>();
  const [error, setError] = useState("");
  const [mode, setMode] = useState<"" | "move" | "cancel">("");
  const [slot, setSlot] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const token = () => location.hash.slice(1);

  useEffect(() => {
    let live = true;
    let tries = 0;
    let timer: ReturnType<typeof setTimeout>;
    const look = () =>
      booking({ action: "get", token: token() })
        .then((got) => {
          if (!live) return;
          setV(got);
          // The payment company can confirm a little after the client comes back.
          if (got.status === "held" && tries++ < 6) timer = setTimeout(look, 2500);
        })
        .catch((e) => live && setError(say(e)));
    look();
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, []);

  const act = async (body: { action: string; [k: string]: unknown }) => {
    setBusy(true);
    setError("");
    try {
      if (body.action === "pay") return location.assign((await booking<{ url: string }>({ ...body, token: token() })).url);
      setV(await booking({ ...body, token: token() }));
      setMode("");
    } catch (e) {
      setError(say(e));
    }
    setBusy(false);
  };

  if (!v) {
    return (
      <div className="flex min-h-[70svh] flex-col justify-center" aria-live="polite">
        <h1 className="display text-[14vw] md:text-[7vw]">{error ? "We can’t open that." : "Finding your visit…"}</h1>
        {error && <><p className="mt-5 max-w-[44ch] text-quiet">{error}</p><a href={site.whatsappUrl} className="mt-3 inline-flex min-h-11 items-center text-gold">WhatsApp {site.whatsappLabel}</a></>}
      </div>
    );
  }

  const slug = services.find((s) => s.name === v.service)?.slug;
  const open = v.status === "confirmed";
  const title = { held: "Your chair is held.", confirmed: "You’re booked.", arrived: "You’re in the chair.", completed: "Thank you for coming.", no_show: "We missed you.", cancelled: "This visit is cancelled.", expired: "The hold ran out." }[v.status];
  const wording = `I’m booked at ${site.name}: ${v.service}, ${longDay(v.startsAt)}, ${clock(v.startsAt)}.`;

  return (
    <div className="pb-24">
      <h1 className="display part-open pt-8 text-[17vw] md:pt-14 md:text-[9vw]">{title}</h1>
      <div className="mt-6 grid gap-10 md:mt-12 md:grid-cols-[1.2fr_1fr] md:gap-20">
        <div>
          <p className="text-2xl md:text-4xl">{v.service}<br />{longDay(v.startsAt)}, {clock(v.startsAt)}</p>
          {v.status === "held" && (
            <div className="mt-6">
              <p className="max-w-[44ch] text-quiet">We have not received your deposit yet. We keep the chair until {v.holdExpiresAt ? clock(v.holdExpiresAt) : "the hold ends"}.</p>
              <button type="button" disabled={busy} onClick={() => act({ action: "pay" })} className="mt-4 min-h-13 bg-gold px-6 font-medium text-ground disabled:bg-line disabled:text-ink">Pay {naira(v.depositKobo)} deposit</button>
            </div>
          )}
          {open && (
            <div className="mt-6 flex flex-wrap gap-x-8 gap-y-1">
              <a href={calendar(v)} download="lady-j.ics" className="inline-flex min-h-11 items-center text-gold">Add to calendar</a>
              <a href={`https://wa.me/?text=${encodeURIComponent(wording)}`} className="inline-flex min-h-11 items-center text-gold">Tell a friend</a>
              <a href={site.whatsappUrl} className="inline-flex min-h-11 items-center text-gold">Message the salon</a>
            </div>
          )}
          {(v.status === "expired" || v.status === "cancelled") && <Link href={slug ? `/book?service=${slug}` : "/book"} className="mt-6 inline-flex min-h-13 items-center bg-gold px-6 font-medium text-ground">Pick a new time</Link>}
          {v.status === "cancelled" && v.paidKobo > 0 && <p className="mt-5 max-w-[44ch] text-quiet">If your deposit is due back, a person at the salon sends it and tells you.</p>}
        </div>
        <dl className="grid grid-cols-[1fr_auto] content-start border-t border-line">
          {[["Booking", v.reference], ...v.addOns.map((a) => [a.name, naira(a.priceKobo)]), ["Total", naira(v.priceKobo)], ["Paid", naira(v.paidKobo)], ...(open || v.status === "held" ? [["Left to pay at the salon", naira(v.priceKobo - Math.max(v.paidKobo, v.status === "held" ? v.depositKobo : 0))]] : [])].map(([k, x]) => [
            <dt key={k} className="border-b border-line py-3 text-quiet">{k}</dt>,
            <dd key={`${k}v`} className="border-b border-line py-3 text-right">{x}</dd>,
          ])}
        </dl>
      </div>

      {error && <p role="alert" className="mt-8 border-l-2 border-gold pl-4">{error}</p>}
      {open && (
        <section aria-label="Change it" className="mt-14 max-w-3xl border-t border-line pt-5">
          <p className="max-w-[60ch] text-quiet">{policy} Keep this page’s link: it is the only way to change your visit online.</p>
          <div className="mt-2 flex gap-8">
            <button type="button" aria-expanded={mode === "move"} onClick={() => setMode(mode === "move" ? "" : "move")} className="min-h-12 underline decoration-line underline-offset-8">Move it</button>
            <button type="button" aria-expanded={mode === "cancel"} onClick={() => setMode(mode === "cancel" ? "" : "cancel")} className="min-h-12 underline decoration-line underline-offset-8">Cancel it</button>
          </div>
          {mode === "move" && slug && (
            <div className="mt-5">
              <Diary service={slug} addOns={addOns.filter((a) => v.addOns.some((x) => x.name === a.name)).map((a) => a.slug)} value={slot} onPick={setSlot} />
              <button type="button" disabled={!slot || busy} onClick={() => act({ action: "move", startsAt: slot })} className="mt-4 min-h-13 w-full bg-gold px-6 font-medium text-ground disabled:bg-line disabled:text-ink md:w-auto">{slot ? `Move to ${longDay(slot)}, ${clock(slot)}` : "Choose a time"}</button>
            </div>
          )}
          {mode === "cancel" && (
            <div className="mt-5">
              <p>{new Date() < new Date(v.freeChangeUntil) ? `Cancel now and your ${naira(v.paidKobo)} deposit comes back to you.` : `It is late to cancel, so the salon keeps the ${naira(v.paidKobo)} deposit.`}</p>
              <button type="button" disabled={busy} onClick={() => act({ action: "cancel" })} className="mt-4 min-h-13 border border-gold px-6 text-gold">Yes, cancel my visit</button>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
