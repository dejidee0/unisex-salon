"use client";

import { useCallback, useEffect, useState } from "react";
import { ask, db, type Me } from "./desk";
import { Prices } from "./Prices";
import { Security, SignIn } from "./SignIn";
import { Today } from "./Today";

export function Admin({ services }: { services: { slug: string; name: string }[] }) {
  const [state, setState] = useState<"loading" | "out" | "code" | "in" | "offline">("loading");
  const [me, setMe] = useState<Me>();
  const [tab, setTab] = useState<"today" | "prices" | "security">("today");

  const check = useCallback(async () => {
    const { data } = await db.auth.getSession();
    if (!data.session) return setState("out");
    const { data: level } = await db.auth.mfa.getAuthenticatorAssuranceLevel();
    if (level && level.nextLevel === "aal2" && level.currentLevel !== "aal2") return setState("code");
    try {
      setMe(await ask<Me>(db.rpc("admin_me")));
      setState("in");
    } catch {
      setState(navigator.onLine ? "out" : "offline");
    }
  }, []);
  useEffect(() => {
    // Reading the saved sign-in is outside React; its answer arrives later.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void check();
  }, [check]);

  if (state === "loading") return <main className="px-5 pt-20 text-quiet" role="status">Opening the desk…</main>;
  if (state === "offline") return <main className="px-5 pt-20"><p>No network. The desk opens when you are back online.</p><button type="button" onClick={check} className="mt-3 min-h-11 text-gold">Try again</button></main>;
  if (state !== "in" || !me) return <SignIn key={state} needsCode={state === "code"} onDone={check} />;

  const tabs = [["today", "Today"], ...(me.role === "owner" ? [["prices", "Prices"]] : []), ["security", "Sign-in"]] as [typeof tab, string][];
  return (
    <main id="main" className="mx-auto max-w-[80rem] px-5 pb-32 md:px-10">
      <header className="flex flex-wrap items-center gap-x-6 pt-3">
        <nav aria-label="Desk" className="flex gap-6">
          {tabs.map(([id, label]) => <button key={id} type="button" aria-current={tab === id ? "page" : undefined} onClick={() => setTab(id)} className="min-h-12 min-w-11 border-b-2 border-transparent text-quiet aria-[current]:border-gold aria-[current]:text-ink">{label}</button>)}
        </nav>
        <button type="button" onClick={async () => { await db.auth.signOut(); setTab("today"); setState("out"); }} className="ml-auto min-h-12 text-sm text-quiet">Sign out {me.name}</button>
      </header>
      {tab === "today" && <Today services={services} me={me} />}
      {tab === "prices" && <Prices />}
      {tab === "security" && <Security owner={me.role === "owner"} />}
    </main>
  );
}
