import type { Look, Service } from "@/lib/catalogue";
import { duration, naira, price } from "@/lib/format";

export type S = Pick<Service, "slug" | "category" | "name" | "price_kobo" | "price_from" | "duration_min" | "upkeep">;
export type L = Pick<Look, "slug" | "name" | "image" | "note" | "audience" | "length" | "service_slug">;
export type Reply = { text: string; chips?: string[]; service?: S; looks?: L[]; human?: boolean };

/** Words people really use, in English and Pidgin, and the service they mean. First match wins. */
const MEANS: [RegExp, string][] = [
  [/start.*(loc|dread)|new (loc|dread)|starter/, "start-locs"],
  [/(repair|broke|broken|cut off|thin).*(loc|dread)|(loc|dread)s?.*(repair|broke|broken|fall|thin)/, "loc-repair"],
  [/(colou?r|dye|honey|blonde).*(loc|dread)|(loc|dread)s?.*(colou?r|dye)/, "loc-colour"],
  [/(style|barrel|updo|bridal).*(loc|dread)|(loc|dread)s?.*(style|barrel|updo)/, "loc-styling"],
  [/retwist|re-twist|locs?\b|dread/, "retwist"],
  [/knotless|box braid/, "knotless"], [/fulani/, "fulani"], [/cornrow|didi|all back|ghana/, "cornrows"], [/braid/, "knotless"],
  [/beard/, "beard"], [/afro|curl|sponge/, "afro-shape"], [/low cut|big chop/, "womens-cut"], [/fade|barb|hair ?cut|line.?up|waves|trim/, "fade"],
  [/wig|frontal|closure|lace/, "wig-install"], [/silk|press|straighten/, "silk-press"], [/twist/, "natural-twists"],
  [/bleach|blonde/, "bleach-crop"], [/colou?r|dye|tint/, "full-colour"], [/steam|dry|treatment|damage|break/, "steam"],
  [/gel|acrylic|nail/, "gel-nails"], [/manicure|pedicure/, "manicure"], [/facial|face|skin/, "facial"], [/massage|back pain|shoulder/, "massage"], [/wax/, "waxing"],
];

export const FIRST = ["I want to start locs", "My retwist is due", "I no sure wetin fit me"];
const WHO = ["For a woman", "For a man"];
const EFFORT = ["Short and easy", "Medium", "Long"];
export type Memory = { who?: "women" | "men"; asked?: "who" | "length" };

/** Answers from the salon's own price list, by plain rules. No AI model is connected until Phase 3. */
export function answer(said: string, services: S[], looks: L[], memory: Memory): { reply: Reply; memory: Memory } {
  const t = said.toLowerCase();
  if (/human|person|someone|call|talk to|agent|complain|refund/.test(t)) return { reply: { text: "Of course. A person at the salon answers on WhatsApp.", human: true }, memory: {} };
  if (/no sure|not sure|don'?t know|suggest|recommend|which (one|style)|wetin/.test(t)) return { reply: { text: "No wahala, we go find am together. Who is it for?", chips: WHO }, memory: { asked: "who" } };
  if (memory.asked === "who" && /wom[ae]n|girl|lady|\bher\b|\bm[ae]n\b|boy|guy|\bhim\b/.test(t)) {
    const who = /wom[ae]n|girl|lady|\bher\b/.test(t) ? "women" : "men";
    return { reply: { text: "Good. How long do you want to wear it?", chips: EFFORT }, memory: { who, asked: "length" } };
  }
  if (memory.asked === "length" && memory.who) {
    const length = /short|easy|low/.test(t) ? "short" : /long/.test(t) ? "long" : "medium";
    const seen = new Set<string>();
    const picks = looks.filter((l) => {
      const kind = services.find((s) => s.slug === l.service_slug)?.category ?? "";
      if (l.audience !== memory.who || l.length !== length || kind === "nails" || seen.has(l.service_slug)) return false;
      return seen.add(l.service_slug);
    });
    return { reply: { text: "These would sit well. Tap one to see it large.", looks: picks.slice(0, 4) }, memory: {} };
  }
  const slug = MEANS.find(([r]) => r.test(t))?.[1];
  const s = services.find((x) => x.slug === slug);
  if (s) return { reply: { text: `${s.name} is ${price(s)}${naira(s.price_kobo)}, about ${duration(s.duration_min)} in the chair.`, service: s, looks: looks.filter((l) => l.service_slug === s.slug).slice(0, 4) }, memory: {} };
  if (/open|hour|time|close|where|address|location/.test(t)) return { reply: { text: "Free times are in the diary, and a person can tell you how to find us.", human: true }, memory: {} };
  return { reply: { text: "I didn’t catch that one. Name a service, or let a person help you.", chips: ["Locs", "Braids", "Barbing", "Wigs"], human: true }, memory: {} };
}
