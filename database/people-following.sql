-- Staged for the cinema discovery release.
begin;
create table public.omh_person_follows (
 user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
 person_id uuid not null references public.people(id) on delete cascade,
 followed_at timestamptz not null default now(),
 primary key(user_id,person_id)
);
alter table public.omh_person_follows enable row level security;
revoke all on public.omh_person_follows from public,anon,authenticated;
grant select,delete on public.omh_person_follows to authenticated;
grant insert(person_id) on public.omh_person_follows to authenticated;
create policy follows_read_own on public.omh_person_follows for select to authenticated using(user_id=(select auth.uid()));
create policy follows_insert_own on public.omh_person_follows for insert to authenticated with check(user_id=(select auth.uid()));
create policy follows_delete_own on public.omh_person_follows for delete to authenticated using(user_id=(select auth.uid()));
commit;
