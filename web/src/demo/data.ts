/**
 * DEMO DATA. Nothing here is a real price, duration or free slot.
 * From Phase 2 all of it comes from the database, and the release check
 * fails while any record with isDemo is public.
 */
export type Service = {
  id: string;
  name: string;
  detail: string;
  minutes: number;
  priceKobo: number;
  depositKobo: number;
  isDemo: true;
};

export const services: Service[] = [
  { id: "starter", name: "Start my locs", detail: "Parting, sizing and your first set", minutes: 240, priceKobo: 4_500_000, depositKobo: 1_000_000, isDemo: true },
  { id: "retwist", name: "Retwist", detail: "Wash, retwist and a simple style", minutes: 120, priceKobo: 1_500_000, depositKobo: 500_000, isDemo: true },
  { id: "repair", name: "Repair a loc", detail: "Thin, broken or missing locs", minutes: 90, priceKobo: 1_000_000, depositKobo: 300_000, isDemo: true },
  { id: "colour", name: "Colour", detail: "Tips or full length, tested first", minutes: 180, priceKobo: 2_500_000, depositKobo: 800_000, isDemo: true },
];

export type Look = {
  id: string;
  name: string;
  note: string;
  /** Position on the thin-to-thick scale, where one applies. */
  size?: "Small" | "Medium" | "Thick";
};

export const looks: Look[] = [
  { id: "small", name: "Small locs", note: "Light, and easy to style. More partings, so more time in the chair.", size: "Small" },
  { id: "medium", name: "Medium locs", note: "The size most styles are built on: ponytails, barrels, two-strand twists.", size: "Medium" },
  { id: "thick", name: "Thick locs", note: "Fewer partings and a bold shape. Each loc carries more weight at the root.", size: "Thick" },
  { id: "honey", name: "Honey tips", note: "Colour on the ends only, so the roots are left alone." },
  { id: "twist", name: "Two-strand twist", note: "Pairs of finished locs wound together. It comes out without harm." },
  { id: "cuffs", name: "Gold cuffs", note: "Small metal cuffs closed around single locs. Move them whenever you like." },
];

export const days = [
  { id: "thu", label: "Thu", date: "7 Jan", slots: ["9:00 am", "11:30 am", "2:00 pm"] },
  { id: "fri", label: "Fri", date: "8 Jan", slots: ["10:00 am", "4:30 pm"] },
  { id: "sat", label: "Sat", date: "9 Jan", slots: [] },
  { id: "tue", label: "Tue", date: "12 Jan", slots: ["9:00 am", "10:30 am", "1:00 pm", "3:30 pm"] },
];

/** Scripted lines for the design preview. Passion is not connected to a model yet. */
export const passionScript: { ask: string; reply: string }[] = [
  { ask: "I want to start locs", reply: "Lovely. Is your hair natural right now, and is it longer than your finger?" },
  { ask: "My retwist is due", reply: "Let's sort that. Which day is easiest for you this week?" },
  { ask: "I no sure wetin fit me", reply: "No wahala, we go find am together. You dey style your hair every day, or you prefer to leave am?" },
];
