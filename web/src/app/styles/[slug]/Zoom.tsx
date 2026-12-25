"use client";

import { useRef, useState } from "react";
import { CloseIcon } from "@/ui/icons";
import { Photo } from "@/ui/Photo";

/** Tap to fill the screen, tap again to come close, drag to look around. The large file loads only when asked for. */
export function Zoom({ name, alt }: { name: string; alt: string }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const [close, setClose] = useState(false);
  return (
    <>
      <button
        type="button"
        aria-label="See it large"
        onClick={() => {
          setOpen(true);
          ref.current?.showModal();
        }}
        className="part-open block w-full cursor-zoom-in"
      >
        <Photo name={name} alt={alt} first sizes="(min-width: 768px) 42vw, 100vw" className="h-[68svh] w-full object-cover object-[50%_35%] md:h-[calc(100svh-7rem)]" />
      </button>
      <dialog ref={ref} aria-label="Large picture" onClose={() => { setOpen(false); setClose(false); }} className="m-0 h-dvh max-h-none w-full max-w-none overflow-auto overscroll-contain bg-ground">
        <button type="button" aria-label="Close" onClick={() => ref.current?.close()} className="fixed top-3 right-3 z-10 grid size-12 place-items-center bg-ground text-ink"><CloseIcon /></button>
        {open && (
          <button
            type="button"
            aria-label={close ? "Step back" : "Come closer"}
            onClick={(e) => {
              const x = e.clientX / innerWidth;
              const y = e.clientY / innerHeight;
              setClose((c) => !c);
              requestAnimationFrame(() => ref.current?.scrollTo((ref.current.scrollWidth - innerWidth) * x, (ref.current.scrollHeight - innerHeight) * y));
            }}
            className={close ? "block w-[260vw] cursor-zoom-out md:w-[160vw]" : "block h-dvh w-full cursor-zoom-in"}
          >
            <Photo name={name} alt={alt} first sizes={close ? "260vw" : "100vw"} className={close ? "h-auto w-full" : "size-full object-contain"} />
          </button>
        )}
      </dialog>
    </>
  );
}
