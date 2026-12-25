import images from "@/config/images.json";

type Name = keyof typeof images;
type Props = {
  name: string;
  /** What it shows. The words "AI style inspiration" are added here, so no page can forget them. */
  alt: string;
  sizes: string;
  first?: boolean;
  className?: string;
};

/** A picture cut to size ahead of time: AVIF for nearly every phone, WebP for the rest. */
export function Photo({ name, alt, sizes, first = false, className }: Props) {
  const image = images[name as Name];
  if (!image) return null;
  return (
    <picture className="contents [&>source]:hidden">
      <source type="image/avif" srcSet={image.widths.map((w) => `/img/${name}-${w}.avif ${w}w`).join(", ")} sizes={sizes} />
      <img
        src={`/img/${name}.webp`}
        width={image.width}
        height={image.height}
        alt={alt && `${alt}. AI style inspiration, not a client photo.`}
        loading={first ? "eager" : "lazy"}
        fetchPriority={first ? "high" : undefined}
        decoding="async"
        className={`mix-blend-lighten ${className ?? ""}`}
      />
    </picture>
  );
}
