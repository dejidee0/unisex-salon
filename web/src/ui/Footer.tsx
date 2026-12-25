import Link from "next/link";
import { site } from "@/config/site";
import { catalogue } from "@/lib/catalogue";

const names = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const plain = (t: string) => {
  const [h = 0, m = 0] = t.split(":").map(Number);
  return `${h % 12 || 12}${m ? `:${String(m).padStart(2, "0")}` : ""}${h < 12 ? "am" : "pm"}`;
};

export async function Footer() {
  const { hours, categories, settings } = await catalogue();
  const open = new Map(hours.map((h) => [h.weekday, h]));
  return (
    <footer id="visit" className="border-t border-line px-5 pt-14 pb-28 md:px-10 md:pt-20 md:pb-12">
      <div className="grid gap-12 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <h2 className="display text-5xl md:text-6xl">Come and see us.</h2>
          <p className="mt-4 max-w-[38ch] text-quiet">Walk in, or book so your chair is waiting. Questions first? Message us and a person will answer.</p>
          <a href={site.whatsappUrl} className="mt-3 inline-flex min-h-11 items-center text-gold">WhatsApp {site.whatsappLabel}</a>
        </div>
        <div>
          <h3 className="font-medium">Open{hours.some((h) => h.is_demo) && <span className="font-normal text-quiet"> (demo hours)</span>}</h3>
          <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-6 gap-y-1 text-quiet">
            {names.map((n, d) => {
              const h = open.get(d);
              return [
                <dt key={n}>{n}</dt>,
                <dd key={`${n}t`}>{h ? `${plain(h.opens)} to ${plain(h.closes)}` : "Closed"}</dd>,
              ];
            })}
          </dl>
        </div>
        <nav aria-label="Services" className="grid content-start">
          <h3 className="mb-1 font-medium">Services</h3>
          {categories.map((c) => (
            <Link key={c.slug} href={`/services/${c.slug}`} className="inline-flex min-h-11 items-center text-quiet hover:text-ink">{c.name}</Link>
          ))}
        </nav>
      </div>
      <p className="mt-14 max-w-[70ch] text-sm text-quiet">
        The people on this site are AI style inspiration, not our clients or staff.{" "}
        {settings?.is_demo && "Prices, times and hours are demo data while we build. "}
        <Link href="/policies" className="underline underline-offset-4">Booking policy and privacy</Link>
      </p>
    </footer>
  );
}
