-- PHASE 0 SPIKE. Run by hand in the Supabase SQL editor; not a migration.
-- Proves scheduled work keeps running with no visitors and no open connections.
create extension if not exists pg_cron;
create schema if not exists spike;

create table if not exists spike.heartbeat (
  id bigint generated always as identity primary key,
  beat_at timestamptz not null default now()
);

select cron.schedule('spike-heartbeat', '* * * * *', 'insert into spike.heartbeat default values');

-- After at least 12 hours, gaps should be close to 60 seconds and missed should be 0:
--   select count(*) as beats, max(gap) as worst_gap, count(*) filter (where gap > interval '90 seconds') as missed
--   from (select beat_at - lag(beat_at) over (order by beat_at) as gap from spike.heartbeat) g;

-- Clean up:
--   select cron.unschedule('spike-heartbeat'); drop schema spike cascade;
