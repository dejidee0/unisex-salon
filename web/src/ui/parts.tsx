import Link from "next/link";
import type { ReactNode } from "react";
import { duration, naira, price } from "@/lib/format";
import type { Look, Service } from "@/lib/catalogue";
import { ArrowIcon } from "./icons";
import { Photo } from "./Photo";

type Href = React.ComponentProps<typeof Link>["href"];

export const GoldLink = ({ href, children }: { href: Href; children: ReactNode }) => (
  <Link href={href} className="inline-flex min-h-13 items-center gap-3 bg-gold px-6 font-medium text-ground">{children}</Link>
);
export const TextLink = ({ href, children }: { href: Href; children: ReactNode }) => (
  <Link href={href} className="inline-flex min-h-11 items-center gap-2 text-gold">{children} <ArrowIcon /></Link>
);

/** The Parting's menu: large names, plain prices, one row to a service. */
export function ServiceRow({ s }: { s: Service }) {
  return (
    <li className="border-b border-line">
      <Link
        href={`/book?service=${s.slug}`}
        className="group grid grid-cols-[1fr_auto] items-baseline gap-x-5 gap-y-1 py-5 md:grid-cols-[1.3fr_1fr_7rem_10rem] md:gap-x-8 md:py-6"
      >
        <span className="display text-5xl transition-colors group-hover:text-gold md:text-7xl">{s.name}</span>
        <span className="order-3 text-quiet md:order-none">{s.detail}</span>
        <span className="order-4 text-right text-quiet md:order-none">{duration(s.duration_min)}</span>
        <span className="text-right text-xl md:text-2xl"><span className="text-sm text-quiet">{price(s)}</span>{naira(s.price_kobo)}</span>
      </Link>
    </li>
  );
}

export function LookCard({ look, sizes, first, className = "aspect-[4/5]" }: { look: Look; sizes: string; first?: boolean; className?: string }) {
  return (
    <Link href={`/styles/${look.slug}`} className="group block">
      <span className={`block overflow-clip ${className}`}>
        <Photo name={look.image} alt={look.note} sizes={sizes} first={first} className="size-full object-cover object-[50%_30%] transition-transform duration-1000 ease-draw group-hover:scale-[1.035]" />
      </span>
      <span className="mt-3 block text-lg leading-tight transition-colors group-hover:text-gold">{look.name}</span>
      <span className="block text-sm text-quiet">AI style inspiration</span>
    </Link>
  );
}

export const Page = ({ children }: { children: ReactNode }) => <main id="main" className="px-5 md:px-10">{children}</main>;
