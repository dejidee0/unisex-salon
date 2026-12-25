# Decisions

Small choices made while building, so nobody has to guess later. Newest first. The owner can overturn any of them.

| Date | Decision | Why |
|---|---|---|
| 2026-12-25 | Vercel production is live with the development backend, test payments and demo prices. It is closed to search engines and says so in the footer. | The owner asked for production. Vercel also makes a project's first deployment a production one |
| 2026-12-25 | Previews need the owner's Vercel sign-in. | Vercel's default, and safer |
| 2026-12-25 | Shop, Stylists and Style Studio are left out of the menu and homepage until they work. | No dead links. Stylists also need real names and photos; a face is never generated for staff |
| 2026-12-25 | Passion answers from the price list by plain rules, and says so. There is no microphone button yet. | An honest small thing beats a fake big one. The AI arrives in Phase 3, voice in Phase 5 |
| 2026-12-25 | The hero is a line of four people. One light rests on each in turn: locs, a fade with waves, braids, a styled wig. | Says "men and women, everything" at a glance. It can be paused, and holds still for reduced motion or data saver |
| 2026-12-25 | Booking asks for a name and phone number only. No account and no code by text. The client gets a private link instead. | Fastest path to a deposit. Text messages cost money |
| 2026-12-25 | The private link's key sits after the `#`, and only its hash is stored. | It never reaches a server log |
| 2026-12-25 | Contact details are kept on each booking, not merged into the client. | Knowing someone's number must not let a stranger change their email |
| 2026-12-25 | Holds last ten minutes. Changes are free until 24 hours before, then the deposit is kept. | Demo policy, waiting for the owner's own |
| 2026-12-25 | A late payment takes the slot if it is still free, otherwise it opens a refund task. | The client's money is never lost in silence |
| 2026-12-25 | Refunds are sent by a person and ticked off in the admin. | Real refunds need Paystack live, and a human check |
| 2026-12-25 | WhatsApp messages wait in the admin with the words ready. Staff tap to open them and press send. | Free and allowed. No automation of WhatsApp |
| 2026-12-25 | Pictures are cut to size ahead of time and served as plain files. | No image service to pay for. Cloudinary comes when real photos do |
| 2026-12-25 | The content policy allows inline scripts, and closes everything else. | Pages are built once and cached, so they cannot carry a one-time code. Review in Phase 7 |
| 2026-12-25 | Typefaces are cut to one width and the characters we use, including ₦ and Yoruba, Igbo and Hausa letters. | 140KB became 53KB |
| 2026-12-25 | `LADYJ_BUILD_PROMPT.md` stays out of git. | The repo is public, and the brief holds business details |
| 2026-12-24 | The database is in London, and so are Vercel's functions. | No African region; keep the two side by side |
