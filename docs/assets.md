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

No AI model, no photo and no person involved; cost $0. These are design stand-ins until the approved images exist. Pages label them "Illustration", never "our work".

| File in `web/public` | What | How |
|---|---|---|
| `art/strand-*`, `art/loc-1..3-*` | Loc textures for The Strand | `node scripts/art/render.mjs final strand loc-1 loc-2 loc-3` |
| `art/look-*` (small, medium, thick, honey, twist, cuffs) | Six loc close-ups, drawn natively at 3072x3840 | `node scripts/art/render.mjs final <name>`; masters in `.local/art/masters`, not in git |
| `brand/logo.svg` | Logo as a vector, flat gold and off-white | Traced from the owner's 11.13.54 (1) JPEG |

The figure in the logo wears braids, not locs. Ask the owner whether to redraw the hair.

## AI-generated

None yet: `OPENAI_API_KEY` is not set. For each image, record the model, full prompt, date, size, cost and the owner's approval.
