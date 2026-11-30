create table public.omh_owned_movie_copies (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references public.profiles(id) on delete cascade,
 movie_id uuid references public.movies(id) on delete restrict,
 personal_title text,
 personal_year integer,
 format text not null check (format in ('4K UHD','Blu-ray','DVD','Digital','VHS','LaserDisc','HD DVD','Betamax','Other')),
 edition text check (char_length(edition)<=200),
 quantity integer not null default 1 check (quantity between 1 and 999),
 acquired_on date,
 created_at timestamptz not null default now(),
 check ((movie_id is not null and personal_title is null and personal_year is null) or (movie_id is null and personal_title is not null and char_length(btrim(personal_title)) between 1 and 200)),
 check (personal_year is null or personal_year between 1800 and 2100)
);
create index omh_owned_movie_copies_user_id_idx on public.omh_owned_movie_copies(user_id,id);
create index omh_owned_movie_copies_movie_id_idx on public.omh_owned_movie_copies(movie_id);
alter table public.omh_owned_movie_copies enable row level security;
revoke all on public.omh_owned_movie_copies from public, anon, authenticated;
grant select,insert,update,delete on public.omh_owned_movie_copies to authenticated;
create policy "Read own copies" on public.omh_owned_movie_copies for select to authenticated using ((select auth.uid())=user_id);
create policy "Insert own copies" on public.omh_owned_movie_copies for insert to authenticated with check ((select auth.uid())=user_id);
create policy "Update own copies" on public.omh_owned_movie_copies for update to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
create policy "Delete own copies" on public.omh_owned_movie_copies for delete to authenticated using ((select auth.uid())=user_id);
comment on table public.omh_owned_movie_copies is 'Private ownership and edition records only; personal titles are never inserted into the public movies catalog. Legacy format rows remain in omh_owned_movies.';
