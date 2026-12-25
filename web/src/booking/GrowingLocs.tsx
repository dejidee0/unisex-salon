import { CheckIcon } from "@/ui/icons";

const STEPS = ["Service", "Time", "Deposit"];

/** Each finished step lets its loc down to full length. */
export function GrowingLocs({ done }: { done: number }) {
  return (
    <ol className="grid grid-cols-3 md:gap-6">
      {STEPS.map((name, i) => (
        <li key={name} aria-current={i === done ? "step" : undefined} className="text-center">
          <span className="block h-20 overflow-clip md:h-36" aria-hidden="true">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/art/loc-${i + 1}-90.webp`} alt="" loading="lazy" width={90} height={1376} className="mx-auto h-full w-7 object-cover object-bottom transition-transform duration-1000 ease-settle md:w-12" style={{ transform: `translateY(${i < done ? "0%" : i === done ? "-38%" : "-72%"})` }} />
          </span>
          <span className={`mt-2 inline-flex min-h-6 items-center gap-1 ${i === done ? "text-gold" : "text-quiet"}`}>{i < done && <CheckIcon />}{name}</span>
        </li>
      ))}
    </ol>
  );
}
