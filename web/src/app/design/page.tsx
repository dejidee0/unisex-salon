import Link from "next/link";

const directions = [
  { path: "/design/one-light", name: "One Light", idea: "A black room and one heavy loc that hangs, sways, coils and speaks." },
  { path: "/design/the-parting", name: "The Parting", idea: "A curtain of locs that opens on a straight answer: what do your locs need?" },
];

export default function DesignIndex() {
  return (
    <main className="mx-auto max-w-3xl px-5 py-16">
      <h1 className="text-3xl">Two directions to choose from</h1>
      {directions.map((d) => (
        <section key={d.path} className="mt-10 border-t border-line pt-5">
          <h2 className="text-2xl">{d.name}</h2>
          <p className="mt-1 text-quiet">{d.idea}</p>
          <p className="mt-2 flex gap-6 text-gold">
            <Link className="inline-flex min-h-11 items-center" href={d.path}>Homepage</Link>
            <Link className="inline-flex min-h-11 items-center" href={`${d.path}/book`}>Booking</Link>
            <Link className="inline-flex min-h-11 items-center" href={`${d.path}/passion`}>Passion</Link>
          </p>
        </section>
      ))}
    </main>
  );
}
