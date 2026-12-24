# Lady J Hairmpire Studio: working rules

The public name lives in one setting (`web/src/config/site.ts`) so it can change. Dreadlocs lead everything: they are the owner's finest skill.

Dreadlocs-first unisex salon in Nigeria. Phone first: mid-range Android, unreliable data.
Architecture, threat model, risks and costs: `docs/PLAN.md`. Image sources: `docs/assets.md`.

## Stack

- `/web`: Next.js App Router, TypeScript strict, Tailwind, on Vercel (Pro plan; Hobby forbids commercial use).
- `/supabase`: Postgres, Auth, Storage, Edge Functions (Deno), `pg_cron` and queues. **This is the whole backend.** It replaced ASP.NET and SQL Server on 2026-12-24 at the owner's request.
- Two Supabase projects: **development** (the current one) and **production** (not created yet). Never test against production data.
- SQL migrations in `supabase/migrations` are the only way the schema changes. Generate the TypeScript types for `/web` from the database.
- Function secrets cannot start with `SUPABASE_`; use the keys Supabase injects.
- This PC has 4 GB of memory and no Docker: no local Supabase stack, and run heavy steps one at a time.
- Providers (Paystack, OpenAI, Brevo, Cloudinary, LiveKit) sit behind interfaces with labelled local fakes. A fake must refuse to start in production.

## Rules that override everything

1. **Secrets.** Never in code, commits, logs, prompts, screenshots or the client bundle. Local values live in the root `.env`; production values in Supabase function secrets. Check that a variable exists without printing it.
2. `/web` gets only `NEXT_PUBLIC_SUPABASE_URL` and the publishable key. The secret key bypasses Row Level Security and is for Edge Functions only.
3. **Row Level Security on every table**, denied by default, with a two-user test for each policy. The browser never writes prices, bookings, payments or consents directly.
4. **The server decides** price, discount, deposit, duration, stock and permission. Never the client, never the AI.
5. Money is integer kobo (`bigint`). Times are `timestamptz` in UTC, shown in `Africa/Lagos`.
6. Double booking is prevented by a database constraint, not by application checks alone.
7. **"Done" means verified live**, with output or a screenshot. Say plainly what is untested or failing.
8. Check current docs before using an external API. Model names stay in config.
9. Never invent prices, reviews, staff, awards or an address. Placeholder records carry `is_demo = true`, and the release check fails while any is public.
10. AI images are labelled "AI style inspiration" and never shown as real clients, staff, results or "our work".
11. Marketing messages pass consent, quiet hours, frequency caps and the pause switch in deterministic code.
12. No paid messaging, and no unofficial WhatsApp automation. The only number is +234 905 593 2407.
13. Do not publish the second phone number or the email printed on the flyers, or any photo from the zip until the owner confirms each one. Photos carrying other people's names are never used.
14. Missing business facts do not stop work: use `is_demo` data and keep building.

**Ask the owner before:** spending money, plan upgrades, domains, any first production deploy of the backend, production migrations, force-push, deleting data or projects, messaging real customers. Vercel previews are allowed; touch only this project. Vercel production needs Phase 1 approval first.

**Before launch:** work through `docs/LAUNCH.md`.

## Commands

```
git config core.hooksPath .githooks             # once per clone: enables the secret scan
node scripts/scan-secrets.mjs --tracked         # scan all tracked files
cd web && npm run dev | lint | typecheck | build
node scripts/spikes/runtime.mjs <function-url>  # Phase 0 streaming and socket spike
```

## Design

Near-black ground, one flat gold accent from the logo, off-white and neutrals. No gradients on text, no glass cards, no pill badges, no default Inter. "The Strand", one continuous textured loc, is the signature; everything around it stays quiet. Every phase passes the visual gate at 390, 1440 and 3840px.
Targets: LCP < 2.5s on throttled 4G, INP < 200ms, CLS < 0.1, initial JS < 200KB compressed, WCAG 2.2 AA.
