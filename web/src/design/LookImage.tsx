import type { Look } from "@/demo/data";

type Props = { look: Look; sizes: string; eager?: boolean; className?: string };

/** Code-drawn loc studies. The alt text says so, as the visible label does. */
export function LookImage({ look, sizes, eager = false, className }: Props) {
  const src = (w: number) => `/art/look-${look.id}-${w}.webp`;
  return (
    // The files are already cut to size, so the image optimiser would only add cost.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src(960)}
      srcSet={[480, 960, 1600].map((w) => `${src(w)} ${w}w`).join(", ")}
      sizes={sizes}
      width={1600}
      height={2000}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      alt={`Illustration of ${look.name.toLowerCase()}, close up. Not a client photo.`}
      className={className}
    />
  );
}
