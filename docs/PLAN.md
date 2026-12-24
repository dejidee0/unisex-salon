# Plan

Status: Phase 0. Last updated 2026-12-24. External facts were read from the providers' pages on that date and must be rechecked before use.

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

All tables: UUID keys, `created_at`, `is_demo` where public, Row Level Security on. Money in kobo.

| Area | Tables |
|---|---|
| People | `profiles`, `staff`, `staff_skills`, `staff_hours`, `time_off`, `roles` |
| Catalogue | `services`, `service_steps` (active or processing time, resource needed), `add_ons`, `looks`, `look_media` |
| Booking | `bookings`, `booking_items`, `resources` (stylist, chair, wash station), `resource_claims`, `slot_holds`, `waitlist` |
| Money | `payments`, `payment_events` (unique provider event), `refunds`, `ledger_entries` |
| Shop | `products`, `variants`, `stock_moves`, `carts`, `orders`, `order_items` |
| Passion | `conversations`, `messages`, `tool_calls`, `knowledge`, `ai_usage` |
| Studio | `photos`, `generations`, `generation_versions`, `style_briefs` |
| Relationship | `consents` (append only), `relationship_notes`, `outbox_messages`, `message_events`, `suppressions` |
| Control | `settings`, `audit_log`, `job_runs` |

**Double booking.** Each booking step claims a stylist, chair or wash station for a time range in `resource_claims`. A Postgres exclusion constraint (`resource_id WITH =, period WITH &&`) rejects any overlap, whatever the application does. Holds use the same table with an expiry, and expired holds are released inside the booking transaction. Phase 2 must prove it with 50 simultaneous requests.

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

**Image production.** `gpt-image-2.6` at 1024x1536 costs $0.020 (low), $0.041 (high) or $0.165 (max) per image for output. OpenAI's table does not give a 4K price for this model, so the first 4K image will be measured before any batch is priced.

## 6. Provider decisions

| Need | Choice | Why |
|---|---|---|
| Video | LiveKit, provisional | $0 to start, then $50 a month with 150,000 minutes included. Daily offers 10,000 free minutes. **Neither has been tested on a Nigerian mobile network; decide after that test** |
| Voice | Compare `gpt-live-1.2` ($0.05 a minute) with `gpt-realtime-2.1` (billed by token) | Per-minute billing is easier to cap |
| Text | `gpt-6.1-terra`, provisional | Choose by evaluation results, not price |
| Images | `gpt-image-2.6-sunburst`, against `2.5-sunburst` for edits | OpenAI marks sizes above 2560x1440 as experimental for 2.5 |

## 7. Phase 0 spikes

| Spike | Status | Needs |
|---|---|---|
| Runtime: streaming and WebSockets | Written and approved, not deployed | `SUPABASE_URL`, and a signed-in Supabase CLI |
| Runtime: scheduled jobs overnight | Written and approved, not run | Same |
| Where to composite Style Studio images | Not started | The first real image from the edit spike |
| Image edit quality | Not started | `OPENAI_API_KEY`, consented test photos |
| Realtime voice latency | Not started | `OPENAI_API_KEY`, a phone on Nigerian mobile data |

## 8. Spike results

### Runtime, 2026-12-24

| Test | Where | Result |
|---|---|---|
| Streaming, 11 events over 10s | Deno 2.9.10 on this PC | Pass. Events arrived one by one, not in a lump |
| WebSocket, 20 echoes | Deno 2.9.10 on this PC | Pass. Median 12ms, worst 698ms (first one) |
| Streaming and WebSocket | Hosted Supabase | **Not run.** Needs `SUPABASE_URL` and a signed-in Supabase CLI |
| One-minute heartbeat overnight | Hosted Supabase | **Not run.** Same reason |
| Image and voice | OpenAI | **Not run.** `OPENAI_API_KEY` is empty |

The local run proves the code, not Supabase's network or limits.

### Phase 1 designs, 2026-12-24

Two directions at `/design`, checked at 390, 1440 and 3840px with `scripts/shots.mjs`: no console errors, sideways scroll, broken pictures or targets under 44px. Reduced motion holds still on all six screens (`scripts/motion.mjs`).

Simulated slow phone (4x slower CPU, 1.6 Mbps, 150ms delay), local server, `scripts/perf.mjs`:

| Page | LCP | CLS | JS |
|---|---|---|---|
| One Light home | 1.61s | 0 | 154KB |
| One Light booking / Passion | 1.08s / 1.02s | 0 | 154KB |
| The Parting home (4 runs) | 1.56 to 2.60s | 0 | 151KB |
| The Parting booking / Passion | 1.24s / 0.98s | 0 | 151 / 154KB |

The Parting's homepage broke the 2.5s limit once in four runs; make it safer in Phase 2. INP, a real Android phone and a Nigerian network are untested.
