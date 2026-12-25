-- DEMO DATA, development only. Every price, time and person here is made up and marked is_demo.
-- Safe to run again: it never overwrites a service the owner has edited.
insert into public.salon_settings (policy_text, is_demo) values
  ('Move or cancel free up to 24 hours before. After that the deposit is kept, because the chair was saved for you.', true)
on conflict (id) do nothing;

insert into public.opening_hours (weekday, opens, closes, is_demo)
select d, '09:00', '19:00', true from generate_series(1, 6) d on conflict do nothing;

insert into public.service_categories (slug, name, tagline, story, image, sort) values
  ('locs', 'Dreadlocs', 'Started, retwisted, repaired and styled', 'Our finest skill. We part by hand, keep every loc the same size from root to tip, and never twist so tight that your scalp complains.', 'locs-w-updo', 1),
  ('braids', 'Braids and cornrows', 'Knotless, box, Fulani, stitch and straight back', 'Neat partings, light hands, and braids that still look fresh in week five.', 'braids-w-knotless', 2),
  ('barbing', 'Barbing', 'Fades, waves, beards and low cuts', 'A clean line and a fade with no steps in it. For men, and for women who like it short.', 'barber-m-waves', 3),
  ('wigs', 'Wigs and styling', 'Installs, silk press and natural styles', 'Wigs fitted to your own hairline, and natural hair styled without frying it.', 'wig-w-bob', 4),
  ('colour', 'Colour and treatments', 'Colour, bleach and deep care', 'We test a strand first, then colour. Treatments for hair that has been through a lot.', 'colour-w-copper', 5),
  ('nails', 'Nails', 'Manicure, gel and pedicure', 'Shaped, painted and finished while your hair is being done, if you like.', 'nails-w-hands', 6),
  ('face-body', 'Face and body', 'Facials, waxing and massage', 'Quiet time. Clean skin, smooth legs, loose shoulders.', 'face-w-facial', 7)
on conflict (slug) do update set name = excluded.name, tagline = excluded.tagline, story = excluded.story, image = excluded.image, sort = excluded.sort;

insert into public.services (slug, category, name, detail, suits, upkeep, image, audience, price_kobo, price_from, deposit_kobo, duration_min, wash_min, processing_start_min, processing_min, sort, is_demo) values
  ('start-locs', 'locs', 'Start my locs', 'Parting, sizing and your first set', 'Natural hair of about 5 cm or longer', 'First retwist in 4 to 6 weeks', 'locs-m-starter', '{women,men}', 4500000, true, 1000000, 240, 30, 0, 0, 1, true),
  ('retwist', 'locs', 'Retwist', 'Wash, retwist and a simple style', 'Locs of any age', 'Every 4 to 8 weeks', 'locs-m-ponytail', '{women,men}', 1500000, true, 500000, 120, 30, 0, 0, 2, true),
  ('loc-styling', 'locs', 'Loc styling', 'Barrels, updos, two-strand and bridal', 'Locs long enough to reach your chin', 'Lasts 2 to 4 weeks', 'locs-w-bridal', '{women,men}', 1200000, true, 400000, 90, 0, 0, 0, 3, true),
  ('loc-repair', 'locs', 'Repair a loc', 'Thin, broken or missing locs', 'Weak roots and snapped locs', 'Check again at your next retwist', 'detail-loc-lengths', '{women,men}', 1000000, true, 300000, 90, 0, 0, 0, 4, true),
  ('loc-colour', 'locs', 'Colour my locs', 'Tips or full length, strand tested first', 'Healthy, mature locs', 'Refresh every 8 to 12 weeks', 'locs-w-honey', '{women,men}', 2500000, true, 800000, 180, 30, 60, 45, 5, true),
  ('knotless', 'braids', 'Knotless braids', 'Flat at the root, light on the scalp', 'Most hair types and lengths', 'Lasts 6 to 8 weeks', 'braids-w-knotless', '{women}', 3000000, true, 1000000, 300, 0, 0, 0, 1, true),
  ('fulani', 'braids', 'Fulani braids', 'Cornrows in front, braids behind, beads if you like', 'Anyone who wants the hair off the face', 'Lasts 4 to 6 weeks', 'braids-w-fulani', '{women}', 2000000, true, 700000, 210, 0, 0, 0, 2, true),
  ('cornrows', 'braids', 'Cornrows', 'Straight back, curved or up in a bun', 'Hair of about 5 cm or longer', 'Lasts 2 to 3 weeks', 'braids-w-updo', '{women,men}', 800000, true, 300000, 90, 0, 0, 0, 3, true),
  ('mens-braids', 'braids', 'Men’s braids', 'Box braids or stitch cornrows with clean sides', 'Hair of about 7 cm or longer on top', 'Lasts 3 to 4 weeks', 'braids-m-stitch', '{men}', 900000, true, 300000, 105, 0, 0, 0, 4, true),
  ('fade', 'barbing', 'Fade and line-up', 'Skin, mid or low, finished with a razor', 'Any length on top', 'Every 1 to 2 weeks', 'barber-m-waves', '{men}', 500000, false, 200000, 45, 0, 0, 0, 1, true),
  ('afro-shape', 'barbing', 'Afro and curls', 'Shape-up, sponge curls and a clean taper', 'Hair of about 3 cm or longer', 'Every 2 to 3 weeks', 'barber-m-afro', '{men,women}', 600000, false, 200000, 60, 0, 0, 0, 2, true),
  ('beard', 'barbing', 'Beard', 'Shaped, lined and oiled, with a hot towel', 'Three days of growth or more', 'Every 1 to 2 weeks', 'barber-m-beard', '{men}', 300000, false, 100000, 30, 0, 0, 0, 3, true),
  ('womens-cut', 'barbing', 'Women’s low cut', 'Tapered crop, with a line if you want one', 'Women going short, or staying short', 'Every 2 to 3 weeks', 'barber-w-crop', '{women}', 500000, false, 200000, 45, 0, 0, 0, 4, true),
  ('wig-install', 'wigs', 'Wig install', 'Cornrow base, fitted lace and a cut', 'Your own wig, or ask us to help you choose', 'Refit every 2 to 3 weeks', 'wig-w-waves', '{women}', 2000000, true, 700000, 120, 0, 0, 0, 1, true),
  ('silk-press', 'wigs', 'Silk press', 'Wash, treatment, press and trim', 'Natural hair with no recent bleach', 'Lasts 1 to 2 weeks if kept dry', 'style-w-silk', '{women}', 1500000, true, 500000, 105, 30, 0, 0, 2, true),
  ('natural-twists', 'wigs', 'Two-strand twists', 'Your own hair, twisted and defined', 'Natural hair of about 7 cm or longer', 'Lasts 2 weeks', 'style-m-twists', '{women,men}', 1000000, true, 300000, 90, 0, 0, 0, 3, true),
  ('full-colour', 'colour', 'Full colour', 'One shade all over, strand tested first', 'Healthy natural or relaxed hair', 'Roots every 6 to 8 weeks', 'colour-w-copper', '{women,men}', 2800000, true, 900000, 180, 30, 60, 45, 1, true),
  ('bleach-crop', 'colour', 'Bleached crop', 'Lifted, toned and cared for', 'Short, healthy hair', 'Tone every 3 to 4 weeks', 'colour-m-blonde', '{men,women}', 1800000, true, 600000, 120, 30, 30, 40, 2, true),
  ('steam', 'colour', 'Steam treatment', 'Deep moisture under steam', 'Dry, brittle or tired hair', 'Once a month', 'treat-w-steam', '{women,men}', 1000000, false, 300000, 60, 30, 0, 0, 3, true),
  ('manicure', 'nails', 'Manicure', 'Shape, cuticles, massage and polish', 'Everybody. Men too', 'Lasts about a week', 'detail-nails', '{women,men}', 600000, false, 200000, 45, 0, 0, 0, 1, true),
  ('gel-nails', 'nails', 'Gel nails', 'Long-wear colour, with a design if you like', 'Natural nails or tips', 'Lasts 2 to 3 weeks', 'nails-w-hands', '{women}', 1000000, true, 300000, 75, 0, 0, 0, 2, true),
  ('facial', 'face-body', 'Facial', 'Cleanse, mask and moisture for your skin', 'Most skin. Tell us about any reaction first', 'Every 4 to 6 weeks', 'face-m-facial', '{women,men}', 1500000, false, 500000, 60, 0, 0, 0, 1, true),
  ('massage', 'face-body', 'Massage', 'Neck, back and shoulders, or full body', 'Anyone who has been sitting too long', 'Whenever you need it', 'body-massage', '{women,men}', 1800000, true, 600000, 60, 0, 0, 0, 2, true),
  ('waxing', 'face-body', 'Waxing', 'Arms, legs, underarms or brows', 'Hair of about half a centimetre', 'Every 3 to 5 weeks', 'body-wax', '{women,men}', 800000, true, 300000, 30, 0, 0, 0, 3, true)
on conflict (slug) do nothing;

insert into public.add_ons (slug, category, name, price_kobo, minutes, is_demo) values
  ('loc-steam', 'locs', 'Steam and oil', 400000, 30, true),
  ('loc-cuffs', 'locs', 'Gold cuffs, set of 7', 250000, 0, true),
  ('loc-lineup', 'locs', 'Line-up', 200000, 15, true),
  ('braid-hair', 'braids', 'Braiding hair supplied', 600000, 0, true),
  ('braid-beads', 'braids', 'Beads', 200000, 15, true),
  ('beard-add', 'barbing', 'Beard shape', 200000, 15, true),
  ('wash-add', 'barbing', 'Wash and scalp massage', 200000, 15, true),
  ('brow-add', 'wigs', 'Brow shape', 200000, 15, true),
  ('treat-add', 'colour', 'Bond repair treatment', 700000, 15, true),
  ('nail-art', 'nails', 'Nail art, two nails', 200000, 15, true),
  ('neck-add', 'face-body', 'Neck and shoulder massage', 500000, 15, true)
on conflict (slug) do nothing;

insert into public.looks (slug, service_slug, name, note, audience, length, occasions, image, sort) values
  ('side-swept-locs', 'retwist', 'Side-swept locs', 'Fresh roots, everything over one shoulder.', 'women', 'medium', '{everyday,work}', 'locs-w-shoulder', 1),
  ('barrel-back', 'loc-styling', 'Barrels to the back', 'Four clean rolls and a mid fade.', 'men', 'medium', '{wedding,everyday}', 'locs-m-barrel', 2),
  ('waist-knotless', 'knotless', 'Waist-length knotless', 'Medium braids that lie flat and move.', 'women', 'long', '{everyday,vacation}', 'braids-w-knotless', 3),
  ('skin-fade-waves', 'fade', 'Waves and a skin fade', 'A low cut with a ripple and a crisp line.', 'men', 'short', '{work,everyday}', 'barber-m-waves', 4),
  ('blunt-bob', 'wig-install', 'Blunt bob', 'Chin length, centre part, no fuss.', 'women', 'short', '{work,owambe}', 'wig-w-bob', 5),
  ('crown-updo', 'loc-styling', 'Crown updo', 'Long locs lifted off the neck.', 'women', 'long', '{owambe,wedding}', 'locs-w-updo', 6),
  ('straight-backs', 'cornrows', 'Eight straight back', 'Even rows, razor-straight partings.', 'men', 'medium', '{everyday,vacation}', 'braids-m-cornrows', 7),
  ('copper-afro', 'full-colour', 'Copper afro', 'Warm colour, dark roots, full shape.', 'women', 'medium', '{everyday,owambe}', 'colour-w-copper', 8),
  ('mature-locs', 'retwist', 'Long mature locs', 'Years of patience, worn loose.', 'men', 'long', '{everyday,work}', 'locs-m-long', 9),
  ('fulani-beads', 'fulani', 'Fulani with beads', 'Two slim braids in front, beads at the ends.', 'women', 'long', '{owambe,vacation}', 'braids-w-fulani', 10),
  ('full-afro', 'afro-shape', 'Rounded afro', 'Shaped by hand, tapered at the temple.', 'men', 'medium', '{everyday}', 'barber-m-afro', 11),
  ('honey-lengths', 'loc-colour', 'Honey lengths', 'Dark roots, honey from the shoulder down.', 'women', 'long', '{vacation,everyday}', 'locs-w-honey', 12),
  ('starter-coils', 'start-locs', 'Starter coils', 'Day one: comb coils on a neat grid.', 'men', 'short', '{everyday}', 'locs-m-starter', 13),
  ('ghana-bun', 'cornrows', 'Ghana-weave bun', 'Curved cornrows into one high bun.', 'women', 'long', '{owambe,wedding,work}', 'braids-w-updo', 14),
  ('sculpted-beard', 'beard', 'Sculpted beard', 'Clean head, full beard, sharp cheek line.', 'men', 'short', '{work,wedding}', 'barber-m-beard', 15),
  ('micro-bob', 'retwist', 'Microloc bob', 'Hundreds of tiny locs, cut to the chin.', 'women', 'short', '{work,everyday}', 'locs-w-micro', 16),
  ('loc-fringe', 'retwist', 'Loc fringe and taper', 'Length on top, tidy underneath.', 'men', 'medium', '{everyday,vacation}', 'locs-m-hightop', 17),
  ('body-waves', 'wig-install', 'Long body waves', 'A deep side part and plenty of movement.', 'women', 'long', '{owambe,wedding}', 'wig-w-waves', 18),
  ('box-crop', 'mens-braids', 'Short box braids', 'Ear length, with a low fade.', 'men', 'short', '{everyday,vacation}', 'braids-m-box', 19),
  ('bridal-locs', 'loc-styling', 'Bridal locs', 'A low side chignon with gold cuffs.', 'women', 'medium', '{wedding}', 'locs-w-bridal', 20),
  ('sponge-taper', 'afro-shape', 'Sponge curls and taper', 'Texture on top, neat for the office.', 'men', 'short', '{work,everyday}', 'barber-m-taper', 21),
  ('tapered-crop', 'womens-cut', 'Tapered crop', 'One curved line. That is the whole statement.', 'women', 'short', '{everyday,work}', 'barber-w-crop', 22),
  ('loc-ponytail', 'retwist', 'Loc ponytail', 'Fresh partings, tied low.', 'men', 'long', '{work,everyday}', 'locs-m-ponytail', 23),
  ('silk-swing', 'silk-press', 'Silk press', 'Your own hair, light and straight.', 'women', 'medium', '{work,wedding}', 'style-w-silk', 24),
  ('stitch-knot', 'mens-braids', 'Stitch cornrows', 'Six thick rows into a small knot.', 'men', 'medium', '{everyday,wedding}', 'braids-m-stitch', 25),
  ('short-twists', 'natural-twists', 'Short two-strand twists', 'Defined, soft and easy to keep.', 'men', 'short', '{everyday,work}', 'style-m-twists', 26),
  ('sandy-crop', 'bleach-crop', 'Sandy blonde crop', 'Bleached short with the roots left in.', 'men', 'short', '{vacation,everyday}', 'colour-m-blonde', 27),
  ('burgundy-gel', 'gel-nails', 'Burgundy and a gold line', 'Almond shape, two quiet accents.', 'women', 'short', '{owambe,work}', 'nails-w-hands', 28)
on conflict (slug) do nothing;

insert into public.resources (kind, name, skills, is_demo)
select v.kind, v.name, v.skills::text[], true from (values
  ('stylist', 'Demo stylist 1', '{locs,braids}'), ('stylist', 'Demo stylist 2', '{locs,wigs,colour}'),
  ('stylist', 'Demo stylist 3', '{barbing,locs}'), ('stylist', 'Demo stylist 4', '{nails,face-body,braids}'),
  ('chair', 'Demo chair 1', '{}'), ('chair', 'Demo chair 2', '{}'), ('chair', 'Demo chair 3', '{}'), ('chair', 'Demo chair 4', '{}'),
  ('wash', 'Demo basin 1', '{}'), ('wash', 'Demo basin 2', '{}')
) v (kind, name, skills)
where not exists (select 1 from public.resources r where r.name = v.name);

insert into public.stylist_hours (resource_id, weekday, starts, ends)
select r.id, d, '09:00', '19:30' from public.resources r, generate_series(1, 6) d where r.kind = 'stylist' and r.is_demo
on conflict do nothing;
