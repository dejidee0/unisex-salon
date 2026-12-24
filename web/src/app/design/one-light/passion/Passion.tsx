"use client";

import Link from "next/link";
import { useState } from "react";
import { passionScript } from "@/demo/data";
import { ArrowIcon, BackIcon, SendIcon, VoiceIcon } from "@/design/icons";
import { usePassion } from "@/design/usePassion";
import { Strand } from "@/strand/Strand";

export function Passion() {
  const p = usePassion();
  const [draft, setDraft] = useState("");
  const [voice, setVoice] = useState(false);
  const mine = p.lines.findLast((l) => l.from === "client");

  return (
    <main className="flex min-h-[calc(100svh-2.25rem)] flex-col">
      <div className="px-5 pt-3 md:px-10 md:pt-7">
        <Link href="/design/one-light" className="inline-flex min-h-11 items-center gap-2 text-quiet">
          <BackIcon /> Back
        </Link>
      </div>

      <div className="px-5 pt-4 md:px-10" aria-live="polite">
        {mine && <p className="mb-3 text-quiet">You: {mine.text}</p>}
        <h1 className={`font-display [font-stretch:62.5%] ${
            p.latest
              ? "max-w-[24ch] text-[9.6vw] leading-none md:max-w-[30ch] md:text-[min(5.4vw,11svh)]"
              : "max-w-[17ch] text-[13.5vw] leading-[0.94] md:max-w-[22ch] md:text-[min(7.6vw,16svh)]"
          }`}>
          {p.latest?.text ?? "I’m Passion. What are we doing with your hair?"}
        </h1>
        {!p.latest && (
          <p className="mt-5 max-w-[40ch] text-quiet md:mt-9 md:text-lg">
            I’m the salon’s AI assistant. I can find you a style, a price or a time, and call a human whenever you like.
          </p>
        )}
      </div>

      <Strand
        mode="wave"
        thickness={0.34}
        energy={p.speaking ? 1 : voice ? 0.35 : 0}
        className="my-auto h-[22svh] min-h-32 w-full md:h-[30svh]"
      />

      <div className="px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] md:px-10 md:pb-10">
        <ul className="md:flex md:gap-10">
          {passionScript.map((s) => (
            <li key={s.ask} className="border-t border-line md:flex-1">
              <button
                type="button"
                disabled={p.speaking}
                onClick={() => p.say(s.ask)}
                className="flex min-h-13 w-full items-center justify-between text-left text-lg transition-colors hover:text-gold disabled:text-quiet"
              >
                {s.ask} <ArrowIcon />
              </button>
            </li>
          ))}
        </ul>
        <form
          className="mt-3 flex items-stretch gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            p.say(draft);
            setDraft("");
          }}
        >
          <label className="flex-1">
            <span className="sr-only">Write to Passion</span>
            <input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Or tell me in your own words"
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
            className="grid w-13 place-items-center bg-gold text-ground"
            aria-label={voice ? "Stop talking" : "Talk to Passion"}
          >
            <VoiceIcon />
          </button>
        </form>
        <p role="status" className="mt-2 min-h-6 text-sm text-quiet">
          {voice ? "Voice is not connected in this preview. Your microphone is off." : ""}
        </p>
      </div>
    </main>
  );
}
