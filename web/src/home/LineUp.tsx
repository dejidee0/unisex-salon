"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Photo } from "@/ui/Photo";
import { PauseIcon, PlayIcon } from "@/ui/icons";
import { useStill } from "@/ui/useStill";

export type Guest = { slug: string; name: string; note: string; image: string };

/** One light, four people. It rests on each in turn; on a phone the row slides to the next person. */
export function LineUp({ guests }: { guests: Guest[] }) {
  const [lit, setLit] = useState(0);
  const [paused, setPaused] = useState(false);
  const still = useStill();
  const moving = !paused && !still;

  useEffect(() => {
    if (!moving) return;
    const t = setInterval(() => {
      if (!document.hidden) setLit((n) => (n + 1) % guests.length);
    }, 5500);
    return () => clearInterval(t);
  }, [moving, guests.length]);

  const now = guests[lit]!;
  return (
    <div className="relative">
      <div className="h-[52svh] overflow-clip mix-blend-lighten md:h-[min(63svh,47vw)]">
        <ul
          className="flex h-full translate-x-[calc(var(--lit)*-100vw)] transition-transform duration-[1600ms] ease-draw md:translate-x-0"
          style={{ "--lit": lit } as React.CSSProperties}
        >
          {guests.map((g, i) => (
            <li key={g.slug} className="h-full w-screen shrink-0 md:w-1/4">
              <button
                type="button"
                aria-pressed={i === lit}
                aria-label={`Show ${g.name}`}
                onClick={() => {
                  setLit(i);
                  setPaused(true);
                }}
                className={`block size-full transition-opacity duration-[1600ms] -outline-offset-4 ${i === lit ? "opacity-100" : still ? "opacity-40 md:opacity-100" : "opacity-30 md:opacity-45"}`}
              >
                <Photo
                  name={g.image}
                  alt={g.note}
                  first={i === 0}
                  sizes="(min-width: 768px) 25vw, 96vw"
                  className="size-full object-cover object-[50%_38%]"
                />
              </button>
            </li>
          ))}
        </ul>
      </div>
      <div className="flex min-h-12 items-center gap-3 px-5 text-sm text-quiet md:absolute md:top-full md:right-10 md:px-0">
        <Link href={`/styles/${now.slug}`} className="inline-flex min-h-11 items-center text-ink underline decoration-line underline-offset-6">{now.name}</Link>
        <span>AI style inspiration</span>
        {!still && (
          <button type="button" onClick={() => setPaused((p) => !p)} aria-label={paused ? "Play the line-up" : "Pause the line-up"} className="ml-auto grid size-11 place-items-center">
            {paused ? <PlayIcon /> : <PauseIcon />}
          </button>
        )}
      </div>
    </div>
  );
}
