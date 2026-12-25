export const naira = (kobo: number) => `₦${(kobo / 100).toLocaleString("en-NG", { maximumFractionDigits: 0 })}`;

export function duration(minutes: number) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return [h && `${h} hr`, m && `${m} min`].filter(Boolean).join(" ");
}

const LAGOS = "Africa/Lagos";
const make = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-GB", { timeZone: LAGOS, ...o });
const time = make({ hour: "numeric", minute: "2-digit", hour12: true });
const long = make({ weekday: "long", day: "numeric", month: "long" });
const short = make({ day: "numeric", month: "short" });
const week = make({ weekday: "short" });
const iso = new Intl.DateTimeFormat("en-CA", { timeZone: LAGOS, year: "numeric", month: "2-digit", day: "2-digit" });

export const clock = (at: string | Date) => time.format(new Date(at)).replace(/\s?([ap])\.?m\.?/i, " $1m").toLowerCase();
export const longDay = (at: string | Date) => long.format(new Date(at));
/** The date in Lagos as 2027-01-05. */
export const lagosDate = (at: string | Date) => iso.format(new Date(at));
const noon = (day: string) => new Date(`${day}T11:00:00Z`);
export const dayLabel = (day: string) => ({ week: week.format(noon(day)), date: short.format(noon(day)) });
export const addDays = (day: string, n: number) => lagosDate(new Date(noon(day).getTime() + n * 86_400_000));
export const price = (s: { price_from: boolean }) => (s.price_from ? "from " : "");
