import Link from "next/link";
import { site } from "@/config/site";
import { Logo } from "./Logo";
import { Menu } from "./Menu";

export const nav = [
  { href: "/services", label: "Services" },
  { href: "/styles", label: "Styles" },
  { href: "/passion", label: "Passion" },
] as const;

export function Header({ over = false }: { over?: boolean }) {
  return (
    <header className={`${over ? "relative md:absolute md:inset-x-0 md:top-0" : "relative"} z-20 flex items-center gap-12 px-5 py-3 md:px-10 md:py-6`}>
      <Link href="/" aria-label={`${site.name}, home`}>
        <Logo className="h-11 w-auto md:h-14" />
      </Link>
      <nav aria-label="Main" className="hidden gap-9 md:flex">
        {nav.map((n) => (
          <Link key={n.href} href={n.href} className="inline-flex min-h-11 min-w-11 items-center transition-colors hover:text-gold">{n.label}</Link>
        ))}
      </nav>
      <Link href="/book" className="ml-auto hidden min-h-12 items-center bg-gold px-6 font-medium text-ground md:inline-flex">Book now</Link>
      <Menu />
    </header>
  );
}
