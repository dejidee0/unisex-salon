import type { Metadata } from "next";
import { catalogue } from "@/lib/catalogue";
import { Admin } from "./Admin";

export const metadata: Metadata = { title: "Salon desk", robots: { index: false, follow: false } };

export default async function AdminPage() {
  const { services } = await catalogue();
  return <Admin services={services.map(({ slug, name }) => ({ slug, name }))} />;
}
