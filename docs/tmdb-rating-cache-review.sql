-- REVIEW ONLY: do not apply before the consolidated release is approved.
-- Keep provider values independent from the curated catalog and member ratings.
begin;
create table public.omh_tmdb_rating_cache (
 movie_id uuid primary key references public.movies(id) on delete cascade,
 tmdb_id integer not null check(tmdb_id>0),
 average numeric(4,2) not null check(average between 0 and 10),
 vote_count integer not null check(vote_count>0),
 fetched_at timestamptz not null default now()
);
alter table public.omh_tmdb_rating_cache enable row level security;
revoke all on public.omh_tmdb_rating_cache from public,anon,authenticated;
grant select on public.omh_tmdb_rating_cache to anon,authenticated;
grant insert,update,delete on public.omh_tmdb_rating_cache to authenticated;
create policy "Read fresh linked provider ratings" on public.omh_tmdb_rating_cache
 for select to anon,authenticated using (
 fetched_at >= now()-interval '7 days' and fetched_at <= now()
 and exists(select 1 from public.movies m where m.id=movie_id and m.tmdb_id=omh_tmdb_rating_cache.tmdb_id)
 );
create policy "Catalog admins inspect provider cache" on public.omh_tmdb_rating_cache
 for select to authenticated using (exists(select 1 from public.omh_catalog_admins a where a.user_id=(select auth.uid())));
create policy "Catalog admins write linked provider ratings" on public.omh_tmdb_rating_cache
 for insert to authenticated with check (
 exists(select 1 from public.omh_catalog_admins a where a.user_id=(select auth.uid()))
 and fetched_at between now()-interval '5 minutes' and now()+interval '30 seconds'
 and exists(select 1 from public.movies m where m.id=movie_id and m.tmdb_id=omh_tmdb_rating_cache.tmdb_id)
 );
create policy "Catalog admins update linked provider ratings" on public.omh_tmdb_rating_cache
 for update to authenticated using (exists(select 1 from public.omh_catalog_admins a where a.user_id=(select auth.uid())))
 with check (
 exists(select 1 from public.omh_catalog_admins a where a.user_id=(select auth.uid()))
 and fetched_at between now()-interval '5 minutes' and now()+interval '30 seconds'
 and exists(select 1 from public.movies m where m.id=movie_id and m.tmdb_id=omh_tmdb_rating_cache.tmdb_id)
 );
create policy "Catalog admins purge provider cache" on public.omh_tmdb_rating_cache
 for delete to authenticated using (exists(select 1 from public.omh_catalog_admins a where a.user_id=(select auth.uid())));
commit;

-- RELEASE REQUIREMENTS (not yet configured):
-- Confirm public website use with TMDB; set the server-side public-use guard only after authorization.
-- Schedule and verify a daily purge of rows older than 30 days, with failure monitoring.
-- On license termination, disable access, delete all provider cache rows and remove TMDB IDs
-- and any other TMDB-sourced fields/asset references, including prior imported metadata.
-- Test RLS: anon can see only fresh linked values; ordinary members cannot mutate;
-- catalog administrators can upsert and purge; mismatched movie IDs are rejected.
