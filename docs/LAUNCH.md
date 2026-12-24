# Launch checklist

Nothing goes public until every line is ticked, with proof.

**Before any real customer data goes in**
- [ ] Replace the Supabase secret key. The development key was shared in chat; the owner accepted that for development only.
- [ ] Create the production Supabase project on Pro, in the region chosen by measurement (ask the owner first).
- [ ] Row Level Security tested with two users on every table.
- [ ] Backup restored successfully, with the time recorded.

**Before the site is public**
- [ ] Vercel Pro active (ask the owner first; the free plan is for personal or non-commercial use).
- [ ] No public record has `is_demo = true`.
- [ ] Every provider is live; no local fake can start.
- [ ] Dreadloc images approved by the owner's wife. Aim for 10 real loc photos with client consent.
- [ ] Zip photos: only those confirmed as the salon's own work, with consent.
- [ ] Second phone number and email confirmed, or absent.
- [ ] A lawyer has reviewed consent wording and data transfer under the Nigeria Data Protection Act.
- [ ] Strict Content-Security-Policy on, and no secret in the client bundle or git history.
- [ ] `robots` switched to index on production only.
- [ ] Rollback tested on the live project.
