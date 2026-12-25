"use client";

import Link from "next/link";
import { useRef } from "react";
import { CloseIcon, MenuIcon } from "./icons";

const links = [
  { href: "/services", label: "Services" },
  { href: "/services/locs", label: "Dreadlocs" },
  { href: "/styles", label: "Styles" },
  { href: "/passion", label: "Passion" },
  { href: "/book", label: "Book" },
] as const;

/** The phone menu. A native dialog, so focus, Escape and the back layer behave by themselves. */
export function Menu() {
  const ref = useRef<HTMLDialogElement>(null);
  return (
    <div className="ml-auto md:hidden">
      <button type="button" aria-label="Menu" onClick={() => ref.current?.showModal()} className="grid size-12 place-items-center">
        <MenuIcon />
      </button>
      <dialog ref={ref} aria-label="Menu" className="m-0 h-dvh max-h-none w-full max-w-none bg-ground px-5 py-3 text-ink">
        <button type="button" aria-label="Close menu" onClick={() => ref.current?.close()} className="ml-auto grid size-12 place-items-center">
          <CloseIcon />
        </button>
        <nav aria-label="Phone" className="mt-6 grid">
          {links.map((l) => (
            <Link key={l.href} href={l.href} onClick={() => ref.current?.close()} className="display border-b border-line py-4 text-6xl">{l.label}</Link>
          ))}
        </nav>
      </dialog>
    </div>
  );
}
