"use client";

import { useState } from "react";
import { site } from "@/config/site";
import { db } from "./desk";

const field = "mt-1 h-13 w-full border-b border-line bg-raised px-4 text-lg";
const gold = "min-h-13 bg-gold px-6 font-medium text-ground disabled:bg-line disabled:text-ink";

export function SignIn({ needsCode, onDone }: { needsCode: boolean; onDone: () => Promise<void> }) {
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const submit = async (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setBusy(true);
    setNote("");
    if (needsCode) {
      const { data } = await db.auth.mfa.listFactors();
      const factorId = data?.totp[0]?.id ?? "";
      const { error } = await db.auth.mfa.challengeAndVerify({ factorId, code: String(form.get("code")).replace(/\s/g, "") });
      if (error) setNote("That code did not work. Codes change every 30 seconds.");
    } else {
      const { error } = await db.auth.signInWithPassword({ email: String(form.get("email")), password: String(form.get("password")) });
      if (error) setNote(error.status === 400 ? "That email or password is not right." : "Could not sign in. Check your network, or wait a minute.");
    }
    await onDone();
    setBusy(false);
  };
  return (
    <main className="mx-auto flex min-h-svh max-w-md flex-col justify-center px-5">
      <h1 className="display text-7xl">{needsCode ? "Your code" : `${site.shortName} desk`}</h1>
      <form onSubmit={submit} className="mt-8 grid gap-5">
        {needsCode ? (
          <label>Six digits from your authenticator app<input name="code" required inputMode="numeric" autoComplete="one-time-code" pattern="[0-9 ]{6,7}" className={field} /></label>
        ) : (
          <>
            <label>Email<input name="email" type="email" required autoComplete="username" className={field} /></label>
            <label>Password<input name="password" type="password" required autoComplete="current-password" className={field} /></label>
          </>
        )}
        <button type="submit" disabled={busy} className={gold}>{busy ? "Checking…" : needsCode ? "Continue" : "Sign in"}</button>
        <p role="alert" className="min-h-12">{note}</p>
      </form>
    </main>
  );
}

/** Two-step sign-in. Once it is on, the database refuses a password alone. */
export function Security({ owner }: { owner: boolean }) {
  const [setup, setSetup] = useState<{ id: string; qr: string; secret: string }>();
  const [note, setNote] = useState("");
  const start = async () => {
    setNote("");
    const { data: old } = await db.auth.mfa.listFactors();
    if (old?.totp.length) return setNote("Two-step sign-in is already on.");
    for (const f of old?.all ?? []) if (f.status === "unverified") await db.auth.mfa.unenroll({ factorId: f.id });
    const { data, error } = await db.auth.mfa.enroll({ factorType: "totp" });
    if (error) return setNote("Could not start. Try again.");
    setSetup({ id: data.id, qr: data.totp.qr_code, secret: data.totp.secret });
  };
  const finish = async (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    const code = String(new FormData(e.currentTarget).get("code"));
    const { error } = await db.auth.mfa.challengeAndVerify({ factorId: setup!.id, code });
    if (error) return setNote("That code did not work. Try the next one.");
    setSetup(undefined);
    setNote("Two-step sign-in is on.");
  };
  return (
    <section className="max-w-lg pt-8">
      <h1 className="display text-6xl">Two-step sign-in</h1>
      <p className="mt-4 text-quiet">A code from your phone, on top of your password.{owner && " Owners must turn this on before the salon goes live."}</p>
      {setup ? (
        <form onSubmit={finish} className="mt-6 grid gap-5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={setup.qr} alt="Scan with Google Authenticator or a similar app" width={220} height={220} className="bg-ink p-3" />
          <p className="text-sm break-all text-quiet">Or type this key: {setup.secret}</p>
          <label>Six-digit code<input name="code" required inputMode="numeric" autoComplete="one-time-code" className={field} /></label>
          <button type="submit" className={gold}>Turn it on</button>
        </form>
      ) : (
        <button type="button" onClick={start} className={`${gold} mt-6`}>Set it up</button>
      )}
      <p role="status" className="mt-4 min-h-6">{note}</p>
    </section>
  );
}
