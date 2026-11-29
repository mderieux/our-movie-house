-- Stage this script for the administration release. No administrator is automatically assigned.
begin;
create table public.omh_catalog_admins (
 user_id uuid primary key references auth.users(id) on delete cascade,
 granted_at timestamptz not null default now()
);
alter table public.omh_catalog_admins enable row level security;
revoke all on public.omh_catalog_admins from public, anon, authenticated;
grant select on public.omh_catalog_admins to authenticated;
create policy own_admin_membership on public.omh_catalog_admins for select to authenticated
 using (user_id = (select auth.uid()));
-- Membership can only be provisioned/revoked by a trusted database administrator.
-- Do not grant insert/update/delete on the membership table to website users.
grant insert (movie_id,title,release_year,runtime_minutes,synopsis,setting,major_themes,poster_url,genre_1,genre_2,imdb_rating,central_message,"film_type_color_b&w",mpaa_rating,production_studio,directors_intent,three_interesting_facts) on public.movies to authenticated;
grant update (title,release_year,runtime_minutes,synopsis,setting,major_themes,poster_url,genre_1,genre_2,imdb_rating,central_message,"film_type_color_b&w",mpaa_rating,production_studio,directors_intent,three_interesting_facts,updated_at) on public.movies to authenticated;
create policy catalog_admin_insert on public.movies for insert to authenticated
 with check (exists(select 1 from public.omh_catalog_admins a where a.user_id=(select auth.uid())));
create policy catalog_admin_update on public.movies for update to authenticated
 using (exists(select 1 from public.omh_catalog_admins a where a.user_id=(select auth.uid())))
 with check (exists(select 1 from public.omh_catalog_admins a where a.user_id=(select auth.uid())));
commit;
