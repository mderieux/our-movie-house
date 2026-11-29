-- Apply after admin-catalog.sql and the already deployed personal library migration.
begin;
alter table public.omh_movie_lists add column visibility text not null default 'private' check(visibility in ('private','public'));
create index omh_public_lists_idx on public.omh_movie_lists(created_at desc,id) where visibility='public';
-- Public reading exposes only explicitly published lists, never diaries or ownership.
grant select(id,name,description,created_at,visibility) on public.omh_movie_lists to anon;
grant select(list_id,movie_id,created_at) on public.omh_movie_list_items to anon;
create policy public_list_read on public.omh_movie_lists for select to anon,authenticated using(visibility='public');
create policy public_list_items_read on public.omh_movie_list_items for select to anon,authenticated using(exists(select 1 from public.omh_movie_lists l where l.id=list_id and l.visibility='public'));
-- Prevent clients from changing owner IDs or publishing as part of an ordinary insert.
revoke insert,update on public.omh_movie_lists from authenticated;
grant insert(user_id,name,description) on public.omh_movie_lists to authenticated;
grant update(name,description,visibility) on public.omh_movie_lists to authenticated;

create table public.omh_monthly_ballots (
 id uuid primary key default gen_random_uuid(),
 month date not null unique check(extract(day from month)=1),
 phase text not null default 'nominations' check(phase in ('nominations','voting','closed')),
 created_at timestamptz not null default now()
);
create table public.omh_monthly_candidates (
 ballot_id uuid not null references public.omh_monthly_ballots(id) on delete cascade,
 movie_id uuid not null references public.movies(id) on delete cascade,
 nominated_by uuid references auth.users(id) on delete set null default auth.uid(),
 created_at timestamptz not null default now(),
 primary key(ballot_id,movie_id)
);
create table public.omh_monthly_votes (
 ballot_id uuid not null,
 movie_id uuid not null,
 voter_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
 primary key(ballot_id,voter_id),
 foreign key(ballot_id,movie_id) references public.omh_monthly_candidates(ballot_id,movie_id) on delete cascade
);
do $$ declare t text; begin
 foreach t in array array['omh_monthly_ballots','omh_monthly_candidates','omh_monthly_votes'] loop
  execute format('alter table public.%I enable row level security',t);
  execute format('revoke all on public.%I from public,anon,authenticated',t);
 end loop;
end $$;
grant select on public.omh_monthly_ballots to anon,authenticated;
grant select(ballot_id,movie_id,created_at) on public.omh_monthly_candidates to anon,authenticated;
grant select on public.omh_monthly_votes to authenticated;
create policy ballot_read on public.omh_monthly_ballots for select to anon,authenticated using(true);
create policy candidate_read on public.omh_monthly_candidates for select to anon,authenticated using(true);
create policy voter_read_own on public.omh_monthly_votes for select to authenticated using(voter_id=(select auth.uid()));
-- All phase changes, nominations and votes use locked procedures. No client write grants.
create schema if not exists omh_private;
revoke all on schema omh_private from public,anon,authenticated;
create function omh_private.monthly_command(p_action text,p_ballot uuid,p_movie uuid,p_month date)
returns void language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid(); current_phase text;
begin
 if uid is null then raise exception 'Sign in required'; end if;
 if p_action='create' then
  if not exists(select 1 from public.omh_catalog_admins where user_id=uid) then raise exception 'Administrator required'; end if;
  if p_month is null or extract(day from p_month)<>1 then raise exception 'Invalid month'; end if;
  insert into public.omh_monthly_ballots(month) values(p_month);return;
 end if;
 select phase into strict current_phase from public.omh_monthly_ballots where id=p_ballot for update;
 if p_action in ('open','close') then
  if not exists(select 1 from public.omh_catalog_admins where user_id=uid) then raise exception 'Administrator required'; end if;
  if p_action='open' and current_phase='nominations' then
   if (select count(*) from public.omh_monthly_candidates where ballot_id=p_ballot)<2 then raise exception 'At least two candidates required'; end if;
   update public.omh_monthly_ballots set phase='voting' where id=p_ballot;
  elsif p_action='close' and current_phase='voting' then update public.omh_monthly_ballots set phase='closed' where id=p_ballot;
  else raise exception 'Invalid phase transition'; end if;
 elsif p_action='nominate' and current_phase='nominations' then
  if (select count(*) from public.omh_monthly_candidates where ballot_id=p_ballot and nominated_by=uid)>=3 then raise exception 'Nomination limit reached'; end if;
  insert into public.omh_monthly_candidates(ballot_id,movie_id,nominated_by) values(p_ballot,p_movie,uid);
 elsif p_action='vote' and current_phase='voting' then
  insert into public.omh_monthly_votes(ballot_id,movie_id,voter_id) values(p_ballot,p_movie,uid) on conflict(ballot_id,voter_id) do update set movie_id=excluded.movie_id;
 else raise exception 'Action unavailable'; end if;
end $$;
revoke all on function omh_private.monthly_command(text,uuid,uuid,date) from public,anon,authenticated;
grant usage on schema omh_private to authenticated;
grant execute on function omh_private.monthly_command(text,uuid,uuid,date) to authenticated;
create function public.omh_monthly_command(p_action text,p_ballot uuid default null,p_movie uuid default null,p_month date default null)
returns void language sql security invoker set search_path='' as $$select omh_private.monthly_command(p_action,p_ballot,p_movie,p_month);$$;
revoke all on function public.omh_monthly_command(text,uuid,uuid,date) from public,anon;
grant execute on function public.omh_monthly_command(text,uuid,uuid,date) to authenticated;
-- Only aggregate results for closed ballots are public. Individual votes stay private.
create function omh_private.monthly_results(p_ballot uuid)
returns table(movie_id uuid,vote_count bigint) language sql stable security definer set search_path='' as $$
 select c.movie_id,count(v.voter_id) from public.omh_monthly_candidates c join public.omh_monthly_ballots b on b.id=c.ballot_id and b.phase='closed'
 left join public.omh_monthly_votes v on v.ballot_id=c.ballot_id and v.movie_id=c.movie_id
 where c.ballot_id=p_ballot group by c.movie_id;
$$;
revoke all on function omh_private.monthly_results(uuid) from public,anon,authenticated;
grant usage on schema omh_private to anon;
grant execute on function omh_private.monthly_results(uuid) to anon,authenticated;
create function public.omh_monthly_results(p_ballot uuid)
returns table(movie_id uuid,vote_count bigint) language sql stable security invoker set search_path='' as $$select * from omh_private.monthly_results(p_ballot);$$;
revoke all on function public.omh_monthly_results(uuid) from public;
grant execute on function public.omh_monthly_results(uuid) to anon,authenticated;
commit;
