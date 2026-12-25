# Launch checklist

The website is on a public address for testing, closed to search engines, with test payments and demo prices. **It is not launched.** Launch means real clients and real money. Every line needs proof first.

**Ask the owner first**
- [ ] Production Supabase project on Pro. Free projects pause after a week without use, and daily backups are listed only from Pro.
- [ ] Vercel Pro. The free plan is for personal or non-commercial use.
- [ ] Domain name.

**From the owner and his wife**
- [ ] Real prices, times, deposits, opening hours and cancellation policy, entered in the admin.
- [ ] Stylist names, skills and working days; number of chairs and basins.
- [ ] Address, and whether to show it.
- [ ] His wife has approved every AI picture, above all the locs. Aim to add 10 real loc photos with client consent.
- [ ] Zip photos: only those confirmed as the salon's own work, with consent.
- [ ] Second phone number and email confirmed, or absent.

**Secrets, set in the production Supabase project only**
- [ ] `APP_ENV=production`, new `JOB_SECRET`, `SITE_ORIGINS` (the real address)
- [ ] `PAYSTACK_SECRET_KEY`, and `PAYMENT_FALLBACK_EMAIL` for clients who give no email (Paystack requires one)
- [ ] `BREVO_API_KEY`, `EMAIL_FROM`
- [ ] Not set: `FAKE_PAY_SECRET`, `PREVIEW_HOST_PATTERN`
- [ ] The development Supabase secret key is not reused. It was shared in chat.

**Backend**
- [ ] Migrations applied to production; `supabase/seed/demo.sql` never run there.
- [ ] `node scripts/demo-check.mjs` says ready.
- [ ] `fake-pay` is not deployed to production. It also refuses to start there; prove it.
- [ ] `tests/booking.mjs` and `tests/functions.mjs` pass on development with the release's code.
- [ ] A real Paystack payment, refund and forged webhook tried in Paystack test mode. Signature format checked against Paystack's own docs.
- [ ] Backup restored, with the time recorded.

**Website**
- [ ] Vercel production variables point at the production Supabase project.
- [ ] `robots.ts`, the `robots` line in `layout.tsx` and the `X-Robots-Tag` header opened on production only.
- [ ] The owner's admin login is real, with two-step sign-in on. The demo owner does not exist in production.
- [ ] `tests/journey.mjs` passes at 390 and 1440, and once with `slow`.
- [ ] Seen on a real mid-range Android on mobile data.
- [ ] No secret in the client bundle or git history.
- [ ] Rollback tried on the live project: `sh scripts/vc.sh rollback`.

**Law**
- [ ] A lawyer has read the policy page, consent wording and data transfer under the Nigeria Data Protection Act.
