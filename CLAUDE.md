# Lady J Hairmpire Studio: working rules

The public name lives in one setting (`web/src/config/site.ts`) so it can change.

**A full unisex salon in Nigeria, not a locs-only site.** Locs are the star, about a third of the homepage. Every service (locs, braids, barbing, wigs, colour, nails, face and body) has pictures, prices, a page and online booking. Men and women both, with no pink-for-her split. Phone first: mid-range Android, unreliable data.

The owner's full brief is `LADYJ_BUILD_PROMPT.md` on their PC. It is kept out of this public repo.
Architecture, threat model, risks and costs: `docs/PLAN.md`. Small decisions: `docs/DECISIONS.md`. Image sources: `docs/assets.md`.

## Stack

- `/web`: Next.js App Router, TypeScript strict, Tailwind, on Vercel (Pro plan; Hobby forbids commercial use).
- `/supabase`: Postgres, Auth, Storage, Edge Functions (Deno), `pg_cron` and queues. **This is the whole backend.** It replaced ASP.NET and SQL Server on 2026-12-24 at the owner's request.
- Two Supabase projects: **development** (`ladyjempire`, London; the CLI wrongly labels it "production") and **production** (not created yet). Never test against production data.
- SQL migrations in `supabase/migrations` are the only way the schema changes. Never edit one that has been applied; add another. A new function in `public` is closed until it is granted by name, and `tests/booking.mjs` checks the list. Generate the TypeScript types for `/web` from the database.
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
10. AI images are labelled "AI style inspiration" beside the picture and in its alt text (`Photo` adds the second), and never shown as real clients, staff, results, the salon or "our work". No before-and-after. The loc journey says "Illustration".
11. Marketing messages pass consent, quiet hours, frequency caps and the pause switch in deterministic code.
12. No paid messaging, and no unofficial WhatsApp automation. The only number is +234 905 593 2407.
13. Do not publish the second phone number or the email printed on the flyers, or any photo from the zip until the owner confirms each one. Photos carrying other people's names are never used.
14. Missing business facts do not stop work: use `is_demo` data and keep building.

**Ask the owner before:** spending money, plan upgrades, domains, any first production deploy of the backend, production migrations, force-push, deleting data or projects, messaging real customers. Vercel previews are allowed; touch only this project. The owner approved Vercel production on 2026-12-25 for the test version, which stays out of search engines and uses the development backend. Opening it to the public (search engines, real payments, real clients) still needs approval and `docs/LAUNCH.md`.

**Before launch:** work through `docs/LAUNCH.md`.

## Commands

```
git config core.hooksPath .githooks             # once per clone: enables the secret scan
node scripts/scan-secrets.mjs --tracked         # scan all tracked files
cd web && npm run dev | lint | typecheck | build
node tests/booking.mjs                          # booking rules, 50 at once, closed doors (development project)
node tests/functions.mjs                        # forged webhooks, two-user access, roles
node tests/journey.mjs <site> 390|1440 [slow]   # the whole visit in a real browser
node tests/desk.mjs <site>                      # walk-ins, blocking time, two-step sign-in (salon hours only)
node scripts/still.mjs <site>                   # reduced motion, names, keyboard
node scripts/shots.mjs <site> home,book 390,1440,3840
node scripts/perf.mjs <site> / /book            # slow-phone speed; serve locally for a fair number
node scripts/demo-check.mjs                     # release check: fails while demo data exists
bash scripts/sb.sh query|sqlfile|deploy|raw     # Supabase, locked to this project
sh scripts/vc.sh deploy --environment=preview   # Vercel, without the old VERCEL_TOKEN on this PC
```

## Design

**Decided: One Light**, with The Parting's service-and-price menu and booking step. The logo stays as it is, braids included. The hero is people with finished hair, never loose locs.

Near-black ground, one flat gold accent from the logo, off-white and neutrals. No gradients on text, no glass cards, no pill badges, no default Inter. "The Strand", one textured loc, is a quiet accent and Passion's voice wave. Every phase passes the visual gate at 390, 1440 and 3840px.
Targets: LCP < 2.5s on throttled 4G, INP < 200ms, CLS < 0.1, initial JS < 200KB compressed, WCAG 2.2 AA.
