import type { Metadata } from "next";
import { catalogue } from "@/lib/catalogue";
import { Header } from "@/ui/Header";
import { Page } from "@/ui/parts";
import { Visit } from "./Visit";

export const metadata: Metadata = { title: "Your visit", robots: { index: false } };

export default async function VisitPage() {
  const { services, addOns, settings } = await catalogue();
  return (
    <>
      <Header />
      <Page>
        <Visit services={services.map(({ slug, name }) => ({ slug, name }))} addOns={addOns.map(({ slug, name }) => ({ slug, name }))} policy={settings?.policy_text ?? ""} />
      </Page>
    </>
  );
}
