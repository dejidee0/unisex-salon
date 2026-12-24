import type { CSSProperties } from "react";
import css from "./curtain.module.css";

type Loc = { x: number; tip: string; phone: string; w: string; lit: number; tex: 1 | 2 | 3 };

// Outer locs hang longest; the inner ones lift away, so the parting reads as an arch.
const half: Loc[] = [
  { x: 27, tip: "17svh", phone: "21svh", w: "clamp(38px,5.6vw,5.75rem)", lit: 0.55, tex: 3 },
  { x: 20, tip: "22svh", phone: "30svh", w: "clamp(44px,6.4vw,6.75rem)", lit: 0.8, tex: 1 },
  { x: 13.5, tip: "36svh", phone: "27svh", w: "clamp(40px,5.8vw,6rem)", lit: 0.6, tex: 2 },
  { x: 8, tip: "62svh", phone: "35svh", w: "clamp(48px,6.8vw,7.25rem)", lit: 1, tex: 2 },
  { x: 0.5, tip: "78svh", phone: "33svh", w: "clamp(50px,7.2vw,7.75rem)", lit: 0.85, tex: 1 },
];

export function Curtain() {
  const locs = half.flatMap((l, i) => [
    { ...l, i, side: -1 },
    // The light comes from the left, so the right side sits deeper in shadow.
    { ...l, i, side: 1, x: 100 - l.x + (i % 2 ? 1.4 : -1), lit: l.lit * 0.72, tex: ((l.tex % 3) + 1) as 1 | 2 | 3 },
  ]);
  return (
    <div className={css.curtain} aria-hidden="true">
      {locs.map((l) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={`${l.side}${l.i}`}
          src={`/art/loc-${l.tex}-150.webp`}
          srcSet={`/art/loc-${l.tex}-90.webp 90w, /art/loc-${l.tex}-150.webp 150w`}
          sizes="(min-width: 768px) 8vw, 46px"
          alt=""
          width={150}
          height={2294}
          className={css.loc}
          style={
            {
              "--x": l.x,
              "--tip-wide": l.tip,
              "--tip-phone": l.phone,
              "--w": l.w,
              "--lit": l.lit,
              "--i": l.i,
              "--shut": `${-l.side * (22 - l.i * 2.4)}vw`,
              "--lean": `${l.side * -(4.4 - l.i * 0.9)}deg`,
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}
