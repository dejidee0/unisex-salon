"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";
import { site } from "@/config/site";
import { addDays, clock, lagosDate, longDay, naira } from "@/lib/format";
import { ArrowIcon, BackIcon } from "@/ui/icons";
import { Photo } from "@/ui/Photo";
import { ask, db, type Booking, type Day, type Me } from "./desk";

const wa = (phone: string, text?: string) => `https://wa.me/${phone.replace(/\D/g, "")}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
const field = "mt-1 h-13 w-full border-b border-line bg-raised px-3 text-lg";
const gold = "min-h-13 bg-gold px-6 font-medium text-ground disabled:bg-line disabled:text-ink";
const plain = "inline-flex min-h-13 items-center justify-center border border-line px-4";
const STATUS = { held: "Waiting for deposit", confirmed: "Booked", arrived: "In the chair", completed: "Done", no_show: "Did not come" };

/** Wording for each message the salon sends by hand, one tap at a time. Nothing here sends by itself. */
const wording = (m: Day["toMessage"][number]) => {
  const at = m.payload.startsAt ? `${longDay(m.payload.startsAt)}, ${clock(m.payload.startsAt)}` : "";
  const what = m.payload.service ? `${m.payload.service}, ${at}` : at;
  if (/cancel/.test(m.kind)) return `Hello ${m.client}, your visit to ${site.name} (${what}) is cancelled.`;
  if (/remind/.test(m.kind)) return `Hello ${m.client}, a reminder from ${site.name}: ${what}. Reply here if you need to change it.`;
  if (/move/.test(m.kind)) return `Hello ${m.client}, your visit to ${site.name} is moved: ${what}.`;
  return `Hello ${m.client}, you are booked at ${site.name}: ${what}. See you soon.`;
};

function Sheet({ title, children }: { title: string; children: ReactNode }) {
  return <section aria-label={title} className="mt-4 bg-raised p-5 md:max-w-xl"><h2 className="text-xl font-medium">{title}</h2>{children}</section>;
}

function Card({ b, next, act }: { b: Booking; next: boolean; act: (id: string, status: string) => void }) {
  const [sure, setSure] = useState(false);
  const late = new Date(b.startsAt) < new Date();
  return (
    <li className={`border-b border-line py-5 ${next ? "border-t-2 border-t-gold" : ""} ${b.status === "completed" || b.status === "no_show" ? "text-quiet" : ""}`}>
      <div className="grid grid-cols-[1fr_auto] gap-4 md:grid-cols-[9rem_1fr_auto]">
        <p className="display col-span-2 text-5xl md:col-span-1">{clock(b.startsAt)}</p>
        <div>
          <p className="text-xl font-medium">{b.client}{b.isDemo && <span className="ml-2 text-sm font-normal text-gold">demo data</span>}</p>
          <p>{b.service}{b.addOns.length > 0 && `, ${b.addOns.map((a) => a.name.toLowerCase()).join(", ")}`}</p>
          <p className="text-sm text-quiet">{STATUS[b.status]}, until {clock(b.endsAt)}{b.with && `, ${b.with}`}{b.source === "walk_in" && ", walk-in"}. {b.visits ? `${b.visits} visits before` : "First visit"}</p>
          {b.note && <p className="mt-2 border-l-2 border-gold pl-3">{b.note}</p>}
          <p className="mt-2 text-lg">{b.dueKobo ? `${naira(b.dueKobo)} to collect` : "Paid in full"} <span className="text-sm text-quiet">of {naira(b.priceKobo)}</span></p>
        </div>
        {b.lookImage && <figure className="w-20"><Photo name={b.lookImage} alt={b.look ?? "Chosen style"} sizes="5rem" className="aspect-[3/4] w-full object-cover object-[50%_30%]" /><figcaption className="mt-1 text-sm leading-tight text-quiet">{b.look}</figcaption></figure>}
      </div>
      <div className="mt-4 grid grid-cols-2 gap-2 md:ml-[10rem] md:flex">
        <a href={`tel:${b.phone}`} className={plain}>Call</a>
        <a href={wa(b.phone)} target="_blank" rel="noreferrer" className={plain}>WhatsApp</a>
        {b.status === "confirmed" && <button type="button" onClick={() => act(b.id, "arrived")} className={gold}>Arrived</button>}
        {b.status === "arrived" && <button type="button" onClick={() => act(b.id, "completed")} className={gold}>Done and paid</button>}
        {b.status === "confirmed" && late && <button type="button" onClick={() => act(b.id, "no_show")} className={plain}>Did not come</button>}
        {b.status === "no_show" && <button type="button" onClick={() => act(b.id, "arrived")} className={plain}>They came after all</button>}
        {b.status === "confirmed" && !late && (sure
          ? <button type="button" onClick={() => act(b.id, "cancelled")} className={`${plain} border-gold text-gold`}>Yes, cancel and refund</button>
          : <button type="button" onClick={() => setSure(true)} className={plain}>Cancel</button>)}
      </div>
    </li>
  );
}

export function Today({ services, me }: { services: { slug: string; name: string }[]; me: Me }) {
  const [day, setDay] = useState(() => lagosDate(new Date()));
  const [data, setData] = useState<Day>();
  const [note, setNote] = useState("");
  const [sheet, setSheet] = useState<"" | "walk" | "block">("");
  const [people, setPeople] = useState<{ id: string; name: string }[]>([]);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      setData(await ask<Day>(db.rpc("admin_day", { p_day: day })));
    } catch (e) {
      setNote((e as Error).message);
    }
  }, [day]);
  useEffect(() => {
    // The day's list lives on the server; refresh it each half minute and when the phone wakes.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
    const t = setInterval(() => !document.hidden && load(), 30_000);
    const wake = () => !document.hidden && load();
    document.addEventListener("visibilitychange", wake);
    return () => {
      clearInterval(t);
      document.removeEventListener("visibilitychange", wake);
    };
  }, [load]);
  useEffect(() => {
    ask<{ id: string; name: string }[]>(db.rpc("admin_people")).then(setPeople).catch(() => {});
  }, []);

  const run = async (job: () => Promise<unknown>, done = "") => {
    setBusy(true);
    setNote("");
    try {
      await job();
      setNote(done);
      setSheet("");
    } catch (e) {
      setNote((e as Error).message);
    }
    await load();
    setBusy(false);
  };
  const walkIn = (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    void run(() => ask(db.rpc("admin_walk_in", { p_service: String(f.get("service")), p_name: String(f.get("name")), p_phone: String(f.get("phone")) })), "Walk-in added.");
  };
  const block = (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const at = (k: string) => `${day}T${f.get(k)}:00+01:00`; // Lagos has no daylight saving.
    void run(() => ask(db.rpc("admin_block", { p_stylist: String(f.get("who")), p_from: at("from"), p_to: at("to"), p_reason: String(f.get("reason")) })), "Time blocked.");
  };

  const fresh = data?.day === day ? data : undefined;
  const today = day === lagosDate(new Date());
  const next = fresh?.bookings.find((b) => b.status === "confirmed" || b.status === "arrived");
  const due = fresh?.bookings.filter((b) => b.status === "confirmed" || b.status === "arrived").reduce((n, b) => n + b.dueKobo, 0) ?? 0;

  return (
    <>
      <div className="flex items-center gap-1 pt-6">
        <h1 className="display text-6xl md:text-7xl">{today ? "Today" : longDay(`${day}T11:00:00Z`)}</h1>
        <button type="button" aria-label="Day before" onClick={() => setDay(addDays(day, -1))} className="ml-auto grid size-12 place-items-center"><BackIcon /></button>
        <button type="button" aria-label="Day after" onClick={() => setDay(addDays(day, 1))} className="grid size-12 place-items-center"><ArrowIcon /></button>
      </div>
      {fresh && <p className="mt-2 text-quiet">{fresh.bookings.length} on the list. {naira(due)} still to collect.{fresh.depositsKobo !== null && ` ${naira(fresh.depositsKobo)} in deposits received.`}</p>}
      <p role="status" className="min-h-7 pt-1 text-gold">{note}</p>

      {!fresh ? <p className="py-10 text-quiet">Loading the day…</p> : fresh.bookings.length ? (
        <ol className="border-t border-line">{fresh.bookings.map((b) => <Card key={b.id} b={b} next={today && b.id === next?.id} act={(id, status) => run(() => ask(db.rpc("admin_set_status", { p_booking: id, p_status: status })))} />)}</ol>
      ) : <p className="border-y border-line py-10 text-lg">Nobody is booked{today ? " yet" : ""}. Walk-ins you add show here.</p>}

      {fresh && fresh.blocks.length > 0 && (
        <section className="pt-8">
          <h2 className="font-medium">Blocked time</h2>
          <ul>{fresh.blocks.map((k) => <li key={k.id} className="flex items-center gap-4 border-b border-line py-2"><span>{k.who}, {clock(k.from)} to {clock(k.to)}. <span className="text-quiet">{k.reason}</span></span>{me.role !== "stylist" && <button type="button" onClick={() => run(() => ask(db.rpc("admin_unblock", { p_id: k.id })))} className="ml-auto min-h-11 text-gold">Open it</button>}</li>)}</ul>
        </section>
      )}
      {fresh && fresh.toMessage.length > 0 && me.role !== "stylist" && (
        <section className="pt-8">
          <h2 className="font-medium">Messages to send</h2>
          <p className="text-sm text-quiet">Tap to open WhatsApp with the words ready. You press send.</p>
          <ul>{fresh.toMessage.map((m) => <li key={m.id} className="flex items-center gap-4 border-b border-line py-2"><span>{m.client}</span><a href={wa(m.phone, wording(m))} target="_blank" rel="noreferrer" className="ml-auto inline-flex min-h-11 items-center text-gold">Open WhatsApp</a><button type="button" onClick={() => run(() => ask(db.rpc("admin_close_task", { p_kind: "message", p_id: m.id })))} className="min-h-11">Sent</button></li>)}</ul>
        </section>
      )}
      {fresh?.refunds && fresh.refunds.length > 0 && (
        <section className="pt-8">
          <h2 className="font-medium">Refunds you owe</h2>
          <ul>{fresh.refunds.map((r) => <li key={r.id} className="flex items-center gap-4 border-b border-line py-2"><span>{r.client}, {naira(r.amountKobo)} <span className="block text-sm text-quiet">{r.reference}. {r.reason}</span></span><button type="button" onClick={() => run(() => ask(db.rpc("admin_close_task", { p_kind: "refund", p_id: r.id })))} className="ml-auto min-h-11 text-gold">Refunded</button></li>)}</ul>
        </section>
      )}

      {sheet === "walk" && (
        <Sheet title="Walk-in, starting now">
          <form onSubmit={walkIn} className="mt-4 grid gap-4">
            <label>Service<select name="service" className={field}>{services.map((s) => <option key={s.slug} value={s.slug}>{s.name}</option>)}</select></label>
            <label>Name<input name="name" required maxLength={80} className={field} /></label>
            <label>Phone<input name="phone" required type="tel" className={field} /></label>
            <button type="submit" disabled={busy} className={gold}>Put them in a chair</button>
          </form>
        </Sheet>
      )}
      {sheet === "block" && (
        <Sheet title={`Block time on ${longDay(`${day}T11:00:00Z`)}`}>
          <form onSubmit={block} className="mt-4 grid grid-cols-2 gap-4">
            <label className="col-span-2">Who<select name="who" className={field}>{people.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
            <label>From<input name="from" type="time" required className={field} /></label>
            <label>To<input name="to" type="time" required className={field} /></label>
            <label className="col-span-2">Reason<input name="reason" maxLength={100} placeholder="Lunch, school run" className={field} /></label>
            <button type="submit" disabled={busy} className={`${gold} col-span-2`}>Block it</button>
          </form>
        </Sheet>
      )}

      {/* In reach of a thumb. */}
      <div className="fixed inset-x-0 bottom-0 grid grid-cols-2 gap-2 border-t border-line bg-ground px-5 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] md:static md:mt-10 md:flex md:border-0 md:px-0">
        <button type="button" aria-expanded={sheet === "walk"} onClick={() => setSheet(sheet === "walk" ? "" : "walk")} className={gold}>Add walk-in</button>
        {me.role !== "stylist" && <button type="button" aria-expanded={sheet === "block"} onClick={() => setSheet(sheet === "block" ? "" : "block")} className={plain}>Block time</button>}
      </div>
    </>
  );
}
