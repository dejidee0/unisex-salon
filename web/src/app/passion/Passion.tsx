"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { site } from "@/config/site";
import { Strand } from "@/strand/Strand";
import { ArrowIcon, BackIcon, SendIcon } from "@/ui/icons";
import { Photo } from "@/ui/Photo";
import { answer, FIRST, type L, type Memory, type Reply, type S } from "./answer";

export function Passion({ services, looks }: { services: S[]; looks: L[] }) {
  const [asked, setAsked] = useState("");
  const [reply, setReply] = useState<Reply>();
  const [memory, setMemory] = useState<Memory>({});
  const [speaking, setSpeaking] = useState(false);
  const [draft, setDraft] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const ask = (text: string) => {
    const said = text.trim();
    if (!said) return;
    const next = answer(said, services, looks, memory);
    setAsked(said);
    setReply(next.reply);
    setMemory(next.memory);
    setDraft("");
    setSpeaking(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setSpeaking(false), 900 + next.reply.text.length * 25);
  };
  const chips = reply ? reply.chips : FIRST;

  return (
    <main id="main" className="flex min-h-svh flex-col">
      <div className="px-5 pt-3 md:px-10 md:pt-7">
        <Link href="/" className="inline-flex min-h-11 items-center gap-2 text-quiet"><BackIcon /> Home</Link>
      </div>

      <div className="px-5 pt-3 md:px-10" aria-live="polite">
        {asked && <p className="mb-3 text-quiet">You: {asked}</p>}
        <h1 className={`display ${reply ? "max-w-[24ch] text-[11.5vw] md:max-w-[30ch] md:text-[min(5.6vw,11svh)]" : "max-w-[17ch] text-[15vw] md:max-w-[22ch] md:text-[min(7.8vw,16svh)]"}`}>
          {reply?.text ?? "I’m Passion. What are we doing with your hair?"}
        </h1>
        {!reply && <p className="mt-5 max-w-[46ch] text-quiet md:mt-8 md:text-lg">I’m the salon’s assistant, not a person. For now I answer from our price list; soon you’ll be able to talk to me properly.</p>}
        {reply?.looks && reply.looks.length > 0 && (
          <>
            <ul className="-mx-5 mt-6 flex gap-3 overflow-x-auto px-5 md:mx-0 md:px-0">
              {reply.looks.map((l) => (
                <li key={l.slug} className="w-32 shrink-0 md:w-44">
                  <Link href={`/styles/${l.slug}`} className="part-open block">
                    <Photo name={l.image} alt={l.note} first sizes="11rem" className="aspect-[4/5] w-full object-cover object-[50%_30%]" />
                    <span className="mt-2 block min-h-11 leading-tight">{l.name}</span>
                  </Link>
                </li>
              ))}
            </ul>
            <p className="text-sm text-quiet">AI style inspiration</p>
          </>
        )}
        {(reply?.service || reply?.human) && (
          <div className="mt-5 flex flex-wrap items-center gap-x-7 gap-y-2">
            {reply.service && <Link href={`/book?service=${reply.service.slug}`} className="inline-flex min-h-13 items-center gap-3 bg-gold px-6 font-medium text-ground">See free times <ArrowIcon /></Link>}
            {reply.human && <a href={site.whatsappUrl} className="inline-flex min-h-11 items-center text-gold">WhatsApp {site.whatsappLabel}</a>}
          </div>
        )}
      </div>

      <Strand mode="wave" thickness={0.34} energy={speaking ? 1 : 0} className="my-auto h-[18svh] min-h-28 w-full md:h-[26svh]" />

      <div className="px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] md:px-10 md:pb-10">
        {chips && (
          <ul className="md:flex md:gap-10">
            {chips.map((c) => (
              <li key={c} className="border-t border-line md:flex-1">
                <button type="button" onClick={() => ask(c)} className="flex min-h-13 w-full items-center justify-between text-left text-lg transition-colors hover:text-gold">{c} <ArrowIcon /></button>
              </li>
            ))}
          </ul>
        )}
        <form className="mt-3 flex items-stretch gap-2" onSubmit={(e) => { e.preventDefault(); ask(draft); }}>
          <label className="flex-1">
            <span className="sr-only">Write to Passion</span>
            <input value={draft} maxLength={200} onChange={(e) => setDraft(e.target.value)} placeholder="Or tell me in your own words" className="h-13 w-full bg-raised px-4 placeholder:text-quiet" />
          </label>
          <button type="submit" aria-label="Send" className="grid w-13 place-items-center bg-gold text-ground"><SendIcon /></button>
        </form>
      </div>
    </main>
  );
}
