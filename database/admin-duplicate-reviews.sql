-- Non-destructive review history: never merge or delete catalog records.
begin;
create table public.omh_duplicate_reviews(
 id uuid primary key default gen_random_uuid(),
 kind text not null check(kind in ('movie','person')),
 left_id uuid not null,
 right_id uuid not null,
 decision text not null check(decision in ('pending','distinct','possible_duplicate','confirmed_duplicate')),
 notes text not null check(length(btrim(notes)) between 1 and 2000),
 reviewed_at timestamptz not null default clock_timestamp(),
 check(left_id<right_id)
);
create index omh_duplicate_reviews_pair_idx on public.omh_duplicate_reviews(kind,left_id,right_id,reviewed_at desc,id desc);
alter table public.omh_duplicate_reviews enable row level security;
revoke all on public.omh_duplicate_reviews from public,anon,authenticated;
grant select on public.omh_duplicate_reviews to authenticated;
grant insert(kind,left_id,right_id,decision,notes) on public.omh_duplicate_reviews to authenticated;
create policy duplicate_admin_read on public.omh_duplicate_reviews for select to authenticated using(exists(select 1 from public.omh_catalog_admins where user_id=(select auth.uid())));
create policy duplicate_admin_insert on public.omh_duplicate_reviews for insert to authenticated with check(exists(select 1 from public.omh_catalog_admins where user_id=(select auth.uid())) and ((kind='movie' and exists(select 1 from public.movies where id=left_id) and exists(select 1 from public.movies where id=right_id)) or (kind='person' and exists(select 1 from public.people where id=left_id) and exists(select 1 from public.people where id=right_id))));
create trigger omh_log_catalog_change after insert on public.omh_duplicate_reviews for each row execute function omh_private.log_catalog_change();
commit;
