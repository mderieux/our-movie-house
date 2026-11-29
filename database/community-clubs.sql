-- Staged release: signed-in club directory; discussion content is members-only.
begin;
create table public.omh_clubs (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
 name text not null check(char_length(btrim(name)) between 1 and 80),
 description text check(char_length(description)<=1000),
 created_at timestamptz not null default now()
);
create table public.omh_club_members (
 club_id uuid not null references public.omh_clubs(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
 joined_at timestamptz not null default now(),
 primary key(club_id,user_id)
);
create index omh_club_members_user_idx on public.omh_club_members(user_id,club_id);
create table public.omh_club_threads (
 id uuid primary key default gen_random_uuid(),
 club_id uuid not null references public.omh_clubs(id) on delete cascade,
 author_id uuid references auth.users(id) on delete set null default auth.uid(),
 movie_id uuid references public.movies(id) on delete set null,
 title text not null check(char_length(btrim(title)) between 1 and 120),
 body text not null check(char_length(btrim(body)) between 1 and 4000),
 created_at timestamptz not null default now(),
 unique(id,club_id)
);
create index omh_club_threads_club_idx on public.omh_club_threads(club_id,created_at desc,id);
create table public.omh_club_replies (
 id uuid primary key default gen_random_uuid(),
 club_id uuid not null,
 thread_id uuid not null,
 author_id uuid references auth.users(id) on delete set null default auth.uid(),
 body text not null check(char_length(btrim(body)) between 1 and 2000),
 created_at timestamptz not null default now(),
 foreign key(thread_id,club_id) references public.omh_club_threads(id,club_id) on delete cascade
);
create index omh_club_replies_thread_idx on public.omh_club_replies(thread_id,created_at,id);
do $$ declare t text; begin
 foreach t in array array['omh_clubs','omh_club_members','omh_club_threads','omh_club_replies'] loop
  execute format('alter table public.%I enable row level security',t);
  execute format('revoke all on public.%I from public,anon,authenticated',t);
  execute format('grant select on public.%I to authenticated',t);
 end loop;
end $$;
grant insert(name,description) on public.omh_clubs to authenticated;
grant insert(club_id),delete on public.omh_club_members to authenticated;
grant insert(club_id,movie_id,title,body),delete on public.omh_club_threads to authenticated;
grant insert(club_id,thread_id,body),delete on public.omh_club_replies to authenticated;
create policy club_directory on public.omh_clubs for select to authenticated using(true);
create policy club_create on public.omh_clubs for insert to authenticated with check(owner_id=(select auth.uid()));
create policy membership_read on public.omh_club_members for select to authenticated using(user_id=(select auth.uid()) or exists(select 1 from public.omh_clubs c where c.id=club_id and c.owner_id=(select auth.uid())));
create policy membership_join on public.omh_club_members for insert to authenticated with check(user_id=(select auth.uid()) and exists(select 1 from public.omh_clubs c where c.id=club_id and c.owner_id<>(select auth.uid())));
create policy membership_leave on public.omh_club_members for delete to authenticated using(user_id=(select auth.uid()));
-- Membership checks use invoker permissions; no RLS bypass.
create function public.omh_is_club_member(p_club uuid) returns boolean language sql stable security invoker set search_path='' as $$
 select exists(select 1 from public.omh_clubs c where c.id=p_club and c.owner_id=(select auth.uid()))
 or exists(select 1 from public.omh_club_members m where m.club_id=p_club and m.user_id=(select auth.uid()));
$$;
revoke all on function public.omh_is_club_member(uuid) from public,anon;
grant execute on function public.omh_is_club_member(uuid) to authenticated;
create policy thread_read on public.omh_club_threads for select to authenticated using(public.omh_is_club_member(club_id));
create policy thread_create on public.omh_club_threads for insert to authenticated with check(author_id=(select auth.uid()) and public.omh_is_club_member(club_id));
create policy thread_owner_moderation on public.omh_club_threads for delete to authenticated using(exists(select 1 from public.omh_clubs c where c.id=club_id and c.owner_id=(select auth.uid())));
create policy reply_read on public.omh_club_replies for select to authenticated using(public.omh_is_club_member(club_id));
create policy reply_create on public.omh_club_replies for insert to authenticated with check(author_id=(select auth.uid()) and public.omh_is_club_member(club_id));
create policy reply_remove on public.omh_club_replies for delete to authenticated using(public.omh_is_club_member(club_id) and (author_id=(select auth.uid()) or exists(select 1 from public.omh_clubs c where c.id=club_id and c.owner_id=(select auth.uid()))));
commit;
