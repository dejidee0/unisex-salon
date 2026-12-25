"use client";

import { useEffect, useState } from "react";
import { ask, db, type Priced } from "./desk";

const cell = "h-12 w-full border-b border-line bg-raised px-3 text-right";

function Row({ s }: { s: Priced }) {
  const [note, setNote] = useState("");
  const [demo, setDemo] = useState(s.isDemo);
  const save = async (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const kobo = (k: string) => Math.round(Number(f.get(k)) * 100);
    setNote("Saving…");
    try {
      await ask(db.rpc("admin_edit_service", { p_slug: s.slug, p_price_kobo: kobo("price"), p_deposit_kobo: kobo("deposit"), p_minutes: Number(f.get("minutes")), p_active: f.get("active") === "on" }));
      setDemo(false);
      setNote("Saved. The site shows it within a minute or two.");
    } catch (err) {
      setNote((err as Error).message);
    }
  };
  return (
    <form onSubmit={save} className="grid grid-cols-3 items-end gap-x-3 gap-y-2 border-b border-line py-5 md:grid-cols-[1.6fr_1fr_1fr_1fr_6rem_6rem]">
      <h3 className="col-span-3 text-lg md:col-span-1">{s.name}{demo && <span className="block text-sm text-gold">Demo price</span>}</h3>
      <label className="text-sm text-quiet">Price ₦<input name="price" type="number" min={0} step={100} required defaultValue={s.priceKobo / 100} className={`${cell} text-lg text-ink`} /></label>
      <label className="text-sm text-quiet">Deposit ₦<input name="deposit" type="number" min={0} step={100} required defaultValue={s.depositKobo / 100} className={`${cell} text-lg text-ink`} /></label>
      <label className="text-sm text-quiet">Minutes<input name="minutes" type="number" min={15} step={15} required defaultValue={s.minutes} className={`${cell} text-lg text-ink`} /></label>
      <label className="col-span-2 flex min-h-12 items-center gap-3 md:col-span-1"><input name="active" type="checkbox" defaultChecked={s.isActive} className="size-6 accent-gold" />Offered</label>
      <button type="submit" className="min-h-12 border border-line px-4 hover:border-gold">Save<span className="sr-only"> {s.name}</span></button>
      <p role="status" className="col-span-3 min-h-5 text-sm text-quiet md:col-span-6">{note}</p>
    </form>
  );
}

export function Prices() {
  const [list, setList] = useState<Priced[]>();
  const [note, setNote] = useState("");
  useEffect(() => {
    ask<Priced[]>(db.rpc("admin_services")).then(setList).catch((e: Error) => setNote(e.message));
  }, []);
  return (
    <section className="pt-8">
      <h1 className="display text-6xl md:text-7xl">Prices and times</h1>
      <p className="mt-4 max-w-[56ch] text-quiet">Bookings already made keep the price they were made at. A price you save here is treated as real, so its demo mark comes off.</p>
      {note && <p role="alert" className="mt-4">{note}</p>}
      <div className="mt-6 border-t border-line">{list?.map((s) => <Row key={s.slug} s={s} />) ?? <p className="py-6 text-quiet">Loading…</p>}</div>
    </section>
  );
}
