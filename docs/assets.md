# Asset register

Every published image needs a row here: source, model and prompt (if generated), date, licence or consent.
The originals are kept outside the repo. Owner decision, 2026-12-24: publish none of them until his wife confirms which are hers and that the clients agreed.

## Supplied by the owner, 2026-12-24 (`ladyj.zip`)

18 JPEGs sent through WhatsApp, 17 unique. Longest edge is 1280px, so none can be a 4K master and none may be upscaled to pretend to be one.

| File (time in name) | Content | Decision |
|---|---|---|
| 11.13.54 (1) | Logo on black, 1280x853 | **Use as reference.** Redraw as vector with flat gold |
| 11.13.40 | Price list flyer: services, no prices; storefront and interior photos behind | Service names usable. Ask for the original storefront and interior photos |
| 11.13.41, 11.13.43 | "Our service" flyer (exact duplicates) | Reference only. Contains a photo marked "Justhair_bykenny" |
| 11.13.41 (1) | Second service flyer | Reference only. Photo sources unknown |
| 11.13.42 | Portrait of a person in an orange headwrap, 720x1280 | **Hold.** Need to know who it is, and their consent |
| 11.13.44 | Four copper natural-hair and braid photos | **Do not use.** One is marked "@gatagarota271" |
| 11.13.46 | Four braid photos | **Do not use.** Marked "Chichy Beauty Empire" (mirrored) and "Justhair_bykenny" |
| 11.13.53 | Three facial photos | **Do not use.** Another brand's name is on the headband |
| 11.13.45, 11.13.49 (1), 11.13.51 | Loc styles, collages | **Hold.** Need proof they are the salon's work, client consent and originals |
| 11.13.47, 11.13.48, 11.13.48 (1), 11.13.49, 11.13.52 | Cuts, colour, beard, barbing | **Hold.** Same questions |
| 11.13.54 | Acne before and after | **Do not use.** Implies a medical result, and the source is unknown |

## Drawn in code, 2026-12-24

No AI model, no photo and no person involved; cost $0. Only the strand and the three booking-step locs are still used, as a quiet accent.

| File in `web/public` | What | How |
|---|---|---|
| `art/strand-*`, `art/loc-1..3-*` | Loc textures for The Strand | `node scripts/art/render.mjs final strand loc-1 loc-2 loc-3` |
| `brand/logo.svg` | Logo as a vector, flat gold and off-white | Traced from the owner's 11.13.54 (1) JPEG |

The figure in the logo wears braids. The owner decided to keep it exactly as it is.

## AI-generated, 2026-12-24

58 pictures from `gpt-image-2.6-sunburst`, at 2160x3840 or 3840x2160. Cost: **$5.90** of a $10 budget. Prompt, date, size and cost of each: `image-ledger.jsonl`. 47 are in the site; the rest are a test, two retakes and unused shots.

- Every person is invented. No real person, client or photo was used as a reference.
- Shown as "AI style inspiration", in words beside the picture and in its alt text. The four journey pictures say "Illustration".
- Hands at work are never described as the owner's wife's hands.
- 4K masters stay in `.local/images/masters` on the owner's PC, not in git. **Keep a copy somewhere else.**
- Each was looked over once at reduced size, and one at full zoom.
- **Not yet approved by the owner's wife.** Needed before launch.

Remake the web sizes with `node scripts/images/export.mjs`, and the share picture and icons with `node scripts/images/brand.mjs`.

## Typefaces

Noto Serif Display and Fira Sans, SIL Open Font License, licences beside the files in `web/src/fonts`.
