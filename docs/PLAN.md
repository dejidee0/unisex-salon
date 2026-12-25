# Plan

Status: Phase 1 built, Phase 2 built on local fakes for payment and email. Last updated 2026-12-25. External facts were read from the providers' pages on that date and must be rechecked before use.

## 1. Architecture

```
Phone / browser (PWA)
   |  publishable key + user session only
   v
Next.js on Vercel Pro ---- public pages, cached reads, no secrets
   |
   v
Supabase
   Edge Functions   every privileged action: booking, payments, Passion, webhooks
   Postgres         rules that must never break: overlap, money, consent, audit
   Auth             phone or email for clients; TOTP second factor for the owner
   Storage          private buckets, signed expiring URLs
   pg_cron + queue  reminders, hold expiry, photo deletion, outbox delivery
   |
   v
Paystack   OpenAI   Brevo   Cloudinary   LiveKit
```

**Why Edge Functions and not Next.js server routes:** the brief says no secret may reach `/web`. Edge Functions keep every secret inside Supabase, so a mistake in the web app cannot leak one.

**What the move from ASP.NET changes**

| Gain | Cost |
|---|---|
| One backend; no IIS recycling to kill reminders | Rules live in SQL and TypeScript, not C# |
| Auth, storage, realtime and row security included | Edge Functions cap at 2s CPU, 256MB memory and 400s duration on Pro (150s on Free) |
| Lower hosting effort | No African region; nearest are in Europe |

**Consequence for Style Studio.** `sharp` does not run in Edge Functions, and 2s of CPU is tight for compositing a face back onto a large image. Proposal: a separate image worker that receives short-lived signed URLs for one job and holds no other credential. Decide in Phase 4 after the image spike.

**Long jobs.** OpenAI says complex images may take up to 2 minutes, close to the Free plan's 150s limit. Generation is therefore a queued job with progress, never one long request.

**Environments.** Two Supabase projects. The current one is development and holds no real customer data. Production is created before launch, on Pro. The region is chosen while the database is empty, from delay measured on a Nigerian phone. There is no local stack, because the build PC has 4 GB of memory and no Docker.

**Jobs.** `pg_cron` triggers a Postgres queue. Messages and side effects are written to an outbox table in the same transaction as the change that caused them.

## 2. Data model

**Built** (see `supabase/migrations`). Row Level Security on, money in kobo.

| Area | Tables |
|---|---|
| Catalogue, public to read | `service_categories`, `services` (with a processing gap for colour), `add_ons`, `looks`, `opening_hours`, `closures`, `salon_settings` |
| People | `clients`, `team_members` (owner, stylist, front desk), `consents` (append only, exact wording) |
| Booking | `bookings`, `resources` (stylist, chair, basin), `stylist_hours`, `resource_claims` |
| Money | `payments`, `payment_events` (unique provider event), `refund_tasks` |
| Control | `outbox`, `audit_log`, rate limits |

**Later phases:** shop, Passion conversations, Style Studio photos and versions, waitlist, relationship notes, loyalty.

**Double booking.** Each booking step claims a stylist, chair or wash station for a time range in `resource_claims`. A Postgres exclusion constraint (`resource_id WITH =, period WITH &&`) rejects any overlap, whatever the application does. Holds use the same table for ten minutes, and expired holds are released inside the booking transaction. Proven on 2026-12-25: 50 simultaneous requests for one slot gave exactly one booking.

**Payments.** The webhook verifies the signature over the raw body, stores the event under a unique key, then confirms with Paystack before changing a booking. Money arriving after a hold expires rebooks the slot if free, otherwise it opens a refund task for staff.

**Messaging.** One SQL function decides whether a message may be sent. It checks consent, suppression, quiet hours, caps and the global pause. Every channel must go through it.

## 3. Threat model

| Threat | Control | Proof required |
|---|---|---|
| Reading another client's data | Row Level Security; Edge Functions act as the user unless privilege is needed | Two-user test per table |
| Secret key leak (bypasses all row security) | Edge Functions only; pre-commit, CI and bundle scans; rotation | Bundle scan in CI |
| Forged or replayed webhook | Signature on raw body, unique event, confirm with provider | Forged and duplicate tests |
| Price or duration tampering | Server recalculates; client values ignored | Tampered request test |
| OTP flooding | Limits by phone, IP and day; CAPTCHA; spend cap | Load script |
| Malicious upload | Size and type checks, re-encode, strip EXIF, private bucket | Hostile file set |
| SSRF through image URLs | No server fetch of user-supplied URLs | Test internal addresses |
| Stored XSS in chat, reviews, notes | Render as text; strict CSP | Payload set |
| CSRF and forged links | Bearer tokens; single-use, expiring, hashed link tokens | Replay test |
| Prompt injection | Tools authorise from the session, never from model text; confirmation held in the database | Evaluation suite |
| AI cost exhaustion | Per-session, per-user and daily caps checked before each call | Cap test |
| Personal data in logs | Structured logs with an allow-list of fields | Log review |
| Coupon and referral abuse | Credit only after a completed, paid visit | Self-referral test |
| Lost data | Daily backups plus a rehearsed restore | Timed restore |

## 4. Risks

1. **No African Supabase region.** Distance adds delay to each request. Cache public pages at the edge and place Vercel functions beside the database. Measure from a Nigerian phone.
2. **Unlicensed photos.** Several supplied images carry other creators' names. See `assets.md`.
3. **Face identity in Style Studio.** An edit model can alter a face. The mask and composite step must be proven on varied skin tones before launch.
4. **Supabase Free pauses after a week of inactivity**, and daily backups are listed only from Pro. Production needs Pro.
5. **WhatsApp Stage 2.** Sources conflict on whether Nigerian numbers can use the app and API together. Recheck Meta before proposing it.
6. **Data protection.** Client photos leave Nigeria for processing. A lawyer should review consent wording, the cross-border transfer basis, retention and any registration duty under the Nigeria Data Protection Act.

## 5. Monthly cost estimate

These are estimates, not quotes. "Visitors" means visitors per month.

| Item | 100 | 1,000 | 5,000 | Basis |
|---|---|---|---|---|
| Vercel Pro | $20 | $20 | $20 | Free plan is limited to "personal or non-commercial use" |
| Supabase Pro (production) | $25 | $25 | $25 | Smallest instance; includes backups. Development stays on Free |
| Passion text | $0.50 | $5 | $24 | 25% chat, 8 turns, about $0.019 a chat on `gpt-6.1-terra` |
| Passion voice | $0.75 | $7.50 | $37.50 | 3% use it for 4 minutes; $0.05 a minute plus tools |
| Style Studio | $3.60 | $36 | $180 | 15% make 4 looks at about $0.06 each |
| Video calls | $0 | $0 | $0 | LiveKit free tier: 5,000 participant minutes |
| Email | $0 | $0 | $0 | Brevo's free plan, 300 a day (figure from the brief) |
| **Total** | **about $50** | **about $94** | **about $287** | |

Not included: domain, Cloudinary, OTP text messages, and Paystack fees (1.5% + ₦100, the ₦100 waived under ₦2,500, capped at ₦2,000).

Style Studio dominates at scale, so its allowance per visitor is the main cost control. Usage shares are guesses until real traffic exists.

**Image production, measured.** `gpt-image-2.6-sunburst` at 2160x3840, high quality: $0.10 each. 58 images cost **$5.90 of the $10 budget**. Per image in `image-ledger.jsonl`.

## 6. Provider decisions

| Need | Choice | Why |
|---|---|---|
| Video | LiveKit, provisional | $0 to start, then $50 a month with 150,000 minutes included. Daily offers 10,000 free minutes. **Neither has been tested on a Nigerian mobile network; decide after that test** |
| Voice | `gpt-realtime-2.1`, provisional | First sound in about 1.3s from this PC. `gpt-live-1.2` ($0.05 a minute) is easier to cap; compare in Phase 5 |
| Text | `gpt-6.1-terra`, provisional | Choose by evaluation results, not price |
| Images | `gpt-image-2.6-sunburst`, against `2.5-sunburst` for edits | OpenAI marks sizes above 2560x1440 as experimental for 2.5 |

## 7. Phase 0 spike results

| Spike | Result, 2026-12-24 |
|---|---|
| Streaming on hosted Supabase | Pass. 11 events over 10.9s, first after 2.7s |
| WebSocket on hosted Supabase | Pass. 20 echoes, median 637ms, worst 2,289ms, while the line was busy. Measure again before voice |
| Scheduled jobs | 19 one-minute beats, none missed. About 19 minutes, not overnight. The live jobs now give longer evidence in `cron.job_run_details` |
| Realtime voice | `gpt-realtime-2.1`: first sound at a median of 1.26s, and it refused to invent a price. Text in, not a microphone |
| Images | 4K portraits hold up at full zoom |
| Face edits and where to composite | **Not done.** Needs photos of people who agreed. Phase 4 |

The test function, its schedule and its schema have been deleted.

**Region.** London (`eu-west-2`). Website functions run in London too, beside the database. Public pages are served from the edge.

## 8. Results

### Design directions (now merged), 2026-12-24

Two directions, checked at 390, 1440 and 3840px with `scripts/shots.mjs`: no console errors, sideways scroll, broken pictures or targets under 44px. Reduced motion holds still on all six screens (`scripts/motion.mjs`).

Simulated slow phone (4x slower CPU, 1.6 Mbps, 150ms delay), local server, `scripts/perf.mjs`:

| Page | LCP | CLS | JS |
|---|---|---|---|
| One Light home | 1.61s | 0 | 154KB |
| One Light booking / Passion | 1.08s / 1.02s | 0 | 154KB |
| The Parting home (4 runs) | 1.56 to 2.60s | 0 | 151KB |
| The Parting booking / Passion | 1.24s / 0.98s | 0 | 151 / 154KB |

The Parting's homepage broke the 2.5s limit once in four runs; make it safer in Phase 2. INP, a real Android phone and a Nigerian network are untested.

### The site and booking, 2026-12-25

Checked on the live address with test payments, and against the development backend.

| Check | Result |
|---|---|
| `tests/booking.mjs` | 27 of 27. 50 requests at once gave one booking; tampered prices, late payments and closed doors covered |
| `tests/functions.mjs` | 21 of 21. Forged, changed and repeated webhooks; two-user access; roles; flood limit |
| `tests/journey.mjs` at 390 and 1440, and 390 on a slow network | 14 of 14 each. Booked and paid in 15 to 25s of robot time; a dropped line and a failed payment are explained |
| `tests/desk.mjs` | 8 of 8. Walk-in, done, block time, two-step sign-in |
| `scripts/shots.mjs` | No errors, sideways scroll, broken pictures or small targets at 390 and 1440. Home, locs, a style, booking and Passion also seen at 3840 |
| `scripts/still.mjs` | 9 of 9. Still with reduced motion; names, alt text, headings, keyboard |

A hole found and closed: Postgres lets anyone call a new function by default, so the public key could have recorded a payment. Functions are now closed unless granted by name, and a test checks the list.

**Speed**, slow phone simulated as above, served locally: home 1.76 to 2.03s, locs 1.94 to 2.05s, a style 1.29 to 1.40s, booking 1.46 to 1.62s. CLS 0. JavaScript 162 to 183KB. Over the owner's phone hotspot the live site took 4 to 9s with the same slowdown on top, most of it the line itself.

**Visual gate.** Scored by the builder, so treat it as a first opinion.

| Screen | Before | Now | Evidence |
|---|---|---|---|
| Home | 5 | 9 | Four faces and "for everybody" in one view, with "Book now" on the first phone screen |
| Service page | 5 | 9 | Desktop rows were broken; now picture, price, time and upkeep line up |
| Styles | none | 9 | 28 people on one black wall; men and women mixed |
| Booking | 8 | 9 | The diary is on the first screen; add-ons fold away |
| Passion | 9 | 8 | Quiet and clear, but it only knows the price list and has no voice yet |
| Salon desk | none | 8 | Everything in thumb reach; plain on a laptop |

**Not tested:** a real Android phone, INP, a screen reader, real Paystack and Brevo, a full overnight job run.

**Known network fault.** On the owner's hotspot, `api.vercel.com` and later `*.vercel.app` could not be reached at their usual addresses, while other Vercel addresses worked. `scripts/vc.sh` works around the first. Try the site on MTN, Airtel, Glo and 9mobile before launch; if it repeats, a custom domain or another edge in front may be needed.
