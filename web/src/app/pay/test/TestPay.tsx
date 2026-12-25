"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { fakePay, say } from "@/lib/api";
import { naira } from "@/lib/format";

/** LOCAL FAKE of the payment company's page. The server side refuses to run in production. */
export function TestPay() {
  const query = useSearchParams();
  const router = useRouter();
  const amountKobo = Number(query.get("amount"));
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const send = async (succeed: boolean) => {
    setBusy(true);
    setNote("");
    try {
      await fakePay({ reference: query.get("ref") ?? "", amountKobo, succeed });
      if (succeed) return router.push(`/visit${location.hash}`);
      setNote("The payment failed. Nothing was charged, and your chair is still held. Try again.");
    } catch (e) {
      setNote(say(e));
    }
    setBusy(false);
  };
  return (
    <div className="mx-auto flex min-h-svh max-w-xl flex-col justify-center">
      <p className="border-l-2 border-gold pl-4">Test payment page. No money moves and no card is needed.</p>
      <h1 className="display mt-8 text-7xl md:text-8xl">Pay {naira(amountKobo)}</h1>
      <button type="button" disabled={busy} onClick={() => send(true)} className="mt-8 min-h-13 bg-gold px-6 font-medium text-ground disabled:bg-line disabled:text-ink">{busy ? "One moment…" : "Pretend to pay"}</button>
      <button type="button" disabled={busy} onClick={() => send(false)} className="mt-3 min-h-13 border border-line px-6 disabled:text-quiet">Pretend the payment failed</button>
      <button type="button" onClick={() => router.push(`/visit${location.hash}`)} className="mt-3 min-h-11 text-quiet">Go back without paying</button>
      <p role="alert" className="mt-4 min-h-12">{note}</p>
    </div>
  );
}
