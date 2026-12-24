"use client";

import Link from "next/link";
import { useState } from "react";
import { looks, passionScript } from "@/demo/data";
import { BackIcon, SendIcon, VoiceIcon } from "@/design/icons";
import { LookImage } from "@/design/LookImage";
import { usePassion } from "@/design/usePassion";
import { Strand } from "@/strand/Strand";

export function Passion() {
  const p = usePassion();
  const [draft, setDraft] = useState("");
  const [voice, setVoice] = useState(false);

  return (
    <main className="relative mx-auto grid min-h-[calc(100svh-2.25rem)] max-w-[88rem] grid-cols-[3.75rem_1fr] md:grid-cols-[14rem_1fr] md:px-10">
      {/* The conversation hangs beside one loc. */}
      <div className="relative" aria-hidden="true">
        <Strand mode="hang" thickness={0.62} reach={0.95} className="sticky top-0 h-[calc(100svh-2.25rem)] w-full" />
      </div>

      <div className="flex min-w-0 flex-col pr-5 pb-[max(1rem,env(safe-area-inset-bottom))] md:pr-0 md:pb-8">
        <Link href="/design/the-parting" className="mt-3 inline-flex min-h-11 items-center gap-2 self-start text-quiet md:mt-7">
          <BackIcon /> Back
        </Link>
        <h1 className="mt-2 max-w-[12ch] font-display text-[15vw] leading-[0.9] font-semibold md:text-[min(8vw,17svh)]">
          Tell me about your hair.
        </h1>
        <p className="mt-4 max-w-[40ch] text-quiet md:mt-7 md:text-lg">
          I’m Passion, the salon’s AI assistant. A human is one tap away whenever you want one.
        </p>

        <div aria-live="polite" className="mt-6 grid gap-4">
          {p.lines.map((l) => (
            <p key={l.id} className={l.from === "passion" ? "max-w-[34ch] text-xl md:text-2xl" : "max-w-[34ch] justify-self-end bg-raised px-4 py-3"}>
              {l.text}
            </p>
          ))}
          {p.speaking && p.lines.at(-1)?.from === "client" && <p className="text-quiet">Passion is thinking…</p>}
        </div>

        {!p.lines.length && (
          <div className="mt-2">
            <p className="text-sm text-quiet">Closest to what you want?</p>
            <div className="mt-2 grid grid-cols-3 gap-2 md:max-w-2xl md:gap-4">
              {looks.slice(0, 3).map((l) => (
                <button key={l.id} type="button" onClick={() => p.say("I want to start locs")} className="group text-left">
                  <LookImage look={l} eager sizes="(min-width: 768px) 16rem, 28vw" className="aspect-[4/5] w-full object-cover md:aspect-[1/1]" />
                  <span className="mt-1 block min-h-11 leading-tight group-hover:text-gold">{l.name}</span>
                </button>
              ))}
            </div>
            <p className="text-sm text-quiet">Illustrations</p>
          </div>
        )}

        <div className="mt-auto pt-6">
          <div className="flex flex-wrap gap-x-6">
            {passionScript.map((s) => (
              <button
                key={s.ask}
                type="button"
                disabled={p.speaking}
                onClick={() => p.say(s.ask)}
                className="min-h-11 underline decoration-gold decoration-2 underline-offset-6 disabled:text-quiet"
              >
                {s.ask}
              </button>
            ))}
          </div>
          <form
            className="mt-3 flex items-stretch gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              p.say(draft);
              setDraft("");
            }}
          >
            <label className="min-w-0 flex-1">
              <span className="sr-only">Write to Passion</span>
              <input
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Type here"
                className="h-13 w-full bg-raised px-4 placeholder:text-quiet"
              />
            </label>
            <button type="submit" aria-label="Send" className="grid w-13 place-items-center bg-raised">
              <SendIcon />
            </button>
            <button
              type="button"
              aria-pressed={voice}
              onClick={() => setVoice((v) => !v)}
              aria-label={voice ? "Stop talking" : "Talk to Passion"}
              className="grid w-13 place-items-center bg-gold text-ground"
            >
              <VoiceIcon />
            </button>
          </form>
          <p role="status" className="mt-2 min-h-6 text-sm text-quiet">
            {voice ? "Voice is not connected in this preview. Your microphone is off." : ""}
          </p>
        </div>
      </div>
    </main>
  );
}
