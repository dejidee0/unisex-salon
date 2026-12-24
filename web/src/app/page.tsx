import { site } from "@/config/site";

export default function Home() {
  return (
    <main className="grid min-h-dvh place-content-center gap-3 p-6">
      <h1 className="text-3xl">{site.name}</h1>
      <p>We are building something here. To book your locs today, message us on WhatsApp.</p>
      <a className="inline-flex min-h-11 items-center text-gold underline underline-offset-4" href={site.whatsappUrl}>
        Message the salon
      </a>
    </main>
  );
}
