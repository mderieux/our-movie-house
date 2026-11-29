-- Staged release SQL. Apply only as part of the approved redesign release.
-- Existing movie records have unknown import dates; leave them NULL.
begin;
alter table public.movies add column if not exists created_at timestamptz;
alter table public.movies alter column created_at set default now();

create table public.omh_diary_entries (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references public.profiles(id) on delete cascade default auth.uid(),
 movie_id uuid not null references public.movies(id) on delete cascade,
 watched_on date not null,
 viewing_context text check (char_length(viewing_context)<=120),
 notes text check (char_length(notes)<=2000),
 created_at timestamptz not null default now()
);
create index omh_diary_owner_date_idx on public.omh_diary_entries(user_id,watched_on desc,id);
create table public.omh_owned_movies (
 user_id uuid not null references public.profiles(id) on delete cascade default auth.uid(),
 movie_id uuid not null references public.movies(id) on delete cascade,
 format text not null check (format in ('4K UHD','Blu-ray','DVD','Digital','VHS','Other')),
 edition text check (char_length(edition)<=200),
 acquired_on date,
 created_at timestamptz not null default now(),
 primary key(user_id,movie_id,format)
);
create table public.omh_movie_lists (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references public.profiles(id) on delete cascade default auth.uid(),
 name text not null check (char_length(btrim(name)) between 1 and 80),
 description text check (char_length(description)<=500),
 created_at timestamptz not null default now(),
 unique(id,user_id)
);
create index omh_movie_lists_owner_idx on public.omh_movie_lists(user_id,created_at desc);
create table public.omh_movie_list_items (
 list_id uuid not null,
 user_id uuid not null default auth.uid(),
 movie_id uuid not null references public.movies(id) on delete cascade,
 created_at timestamptz not null default now(),
 primary key(list_id,movie_id),
 foreign key(list_id,user_id) references public.omh_movie_lists(id,user_id) on delete cascade
);
create index omh_movie_list_items_owner_idx on public.omh_movie_list_items(user_id,list_id);

-- All personal records are private, independent of public profile visibility.
do $$ declare t text; begin
 foreach t in array array['omh_diary_entries','omh_owned_movies','omh_movie_lists','omh_movie_list_items'] loop
  execute format('alter table public.%I enable row level security',t);
  execute format('revoke all on public.%I from public, anon, authenticated',t);
  execute format('grant select, insert, update, delete on public.%I to authenticated',t);
  execute format('create policy own_select on public.%I for select to authenticated using ((select auth.uid()) = user_id)',t);
  execute format('create policy own_insert on public.%I for insert to authenticated with check ((select auth.uid()) = user_id)',t);
  execute format('create policy own_update on public.%I for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)',t);
  execute format('create policy own_delete on public.%I for delete to authenticated using ((select auth.uid()) = user_id)',t);
 end loop;
end $$;
commit;
