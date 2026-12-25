import type { Metadata } from "next";
import { site } from "@/config/site";
import { catalogue } from "@/lib/catalogue";
import { Footer } from "@/ui/Footer";
import { Header } from "@/ui/Header";
import { Page } from "@/ui/parts";

export const metadata: Metadata = { title: "Booking policy and privacy" };

export default async function Policies() {
  const { settings } = await catalogue();
  const parts: [string, string[]][] = [
    ["Deposits and changes", [settings?.policy_text ?? "", "If we cancel, you choose: a full refund of your deposit or a new time."]],
    ["Prices", ["The price you see is the price for the service. “From” means length and thickness can change it. We agree the final price with you before we start."]],
    ["What we keep", [
      "Your name and phone number, so we can hold your chair and reach you. Your email only if you give it. Your bookings and what you paid.",
      "We never see or store your card. The payment company handles it.",
      "We send reminders only if you tick the box, and marketing only if you ask for it.",
    ]],
    ["Your rights", ["Ask us what we hold about you, ask us to correct it, or ask us to delete it. Message us on WhatsApp and a person will do it."]],
    ["Pictures", ["The people on this site were made with AI to show styles. They are not our clients or staff, and they are not our results."]],
  ];
  return (
    <>
      <Header />
      <Page>
        <h1 className="display pt-6 text-[15vw] md:pt-10 md:text-[8vw]">The small print, kept small</h1>
        <div className="grid max-w-5xl gap-12 py-14 md:py-24">
          {parts.map(([title, lines]) => (
            <section key={title} className="grid gap-3 border-t border-line pt-5 md:grid-cols-[1fr_2fr]">
              <h2 className="text-xl font-medium">{title}</h2>
              <div className="grid gap-3 text-quiet">{lines.map((l) => <p key={l}>{l}</p>)}</div>
            </section>
          ))}
          <p><a href={site.whatsappUrl} className="inline-flex min-h-11 items-center text-gold">WhatsApp {site.whatsappLabel}</a></p>
          <p className="text-sm text-quiet">Draft wording. A Nigerian data-protection adviser should read it before launch.</p>
        </div>
      </Page>
      <Footer />
    </>
  );
}
