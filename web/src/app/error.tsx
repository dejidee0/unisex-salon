"use client";

import { site } from "@/config/site";

export default function Failed({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="flex min-h-svh flex-col justify-center px-5 md:px-10">
      <h1 className="display text-[15vw] md:text-[8vw]">That did not load.</h1>
      <p className="mt-5 max-w-[42ch] text-quiet">It may be the network. Try again, or message us and we will book you by hand.</p>
      <div className="mt-6 flex items-center gap-7">
        <button type="button" onClick={reset} className="min-h-13 bg-gold px-6 font-medium text-ground">Try again</button>
        <a href={site.whatsappUrl} className="inline-flex min-h-11 items-center text-gold">WhatsApp us</a>
      </div>
    </main>
  );
}
