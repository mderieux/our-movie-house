-- Stage after administration and community monthly migrations.
begin;
create table public.omh_polls (
 id uuid primary key default gen_random_uuid(),
 question text not null check(char_length(btrim(question)) between 1 and 180),
 closed boolean not null default false,
 created_at timestamptz not null default now()
);
create table public.omh_poll_options (
 id uuid primary key default gen_random_uuid(),
 poll_id uuid not null references public.omh_polls(id) on delete cascade,
 label text not null check(char_length(btrim(label)) between 1 and 120),
 position integer not null check(position between 1 and 8),
 unique(poll_id,id), unique(poll_id,position)
);
create table public.omh_poll_votes (
 poll_id uuid not null,
 option_id uuid not null,
 voter_id uuid not null references auth.users(id) on delete cascade,
 primary key(poll_id,voter_id),
 foreign key(poll_id,option_id) references public.omh_poll_options(poll_id,id) on delete cascade
);
create index omh_poll_votes_option_idx on public.omh_poll_votes(poll_id,option_id);
do $$ declare t text; begin
 foreach t in array array['omh_polls','omh_poll_options','omh_poll_votes'] loop
 execute format('alter table public.%I enable row level security',t);
 execute format('revoke all on public.%I from public,anon,authenticated',t);
 end loop;
end $$;
grant select on public.omh_polls,public.omh_poll_options to anon,authenticated;
grant select on public.omh_poll_votes to authenticated;
create policy polls_read on public.omh_polls for select to anon,authenticated using(true);
create policy options_read on public.omh_poll_options for select to anon,authenticated using(true);
create policy votes_read_own on public.omh_poll_votes for select to authenticated using(voter_id=(select auth.uid()));
-- Transactional commands: close and vote serialize on the same poll row.
create function omh_private.poll_command(p_action text,p_poll uuid,p_option uuid,p_question text,p_labels text[])
returns void language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid(); pid uuid; is_closed boolean;
begin
 if uid is null then raise exception 'Sign in required'; end if;
 if p_action in ('create','close') and not exists(select 1 from public.omh_catalog_admins where user_id=uid) then raise exception 'Administrator required'; end if;
 if p_action='create' then
  if p_question is null or char_length(btrim(p_question)) not between 1 and 180 or coalesce(cardinality(p_labels),0) not between 2 and 8 or array_ndims(p_labels)<>1 or exists(select 1 from unnest(p_labels) l where l is null or char_length(btrim(l)) not between 1 and 120) or (select count(distinct lower(btrim(l))) from unnest(p_labels) l)<>cardinality(p_labels) then raise exception 'Invalid poll'; end if;
  insert into public.omh_polls(question) values(btrim(p_question)) returning id into pid;
  insert into public.omh_poll_options(poll_id,label,position) select pid,btrim(l),n::integer from unnest(p_labels) with ordinality as x(l,n);
  return;
 end if;
 select closed into strict is_closed from public.omh_polls where id=p_poll for update;
 if is_closed then raise exception 'Poll closed'; end if;
 if p_action='close' then update public.omh_polls set closed=true where id=p_poll;
 elsif p_action='vote' then insert into public.omh_poll_votes(poll_id,option_id,voter_id) values(p_poll,p_option,uid) on conflict(poll_id,voter_id) do update set option_id=excluded.option_id;
 else raise exception 'Invalid action'; end if;
end $$;
revoke all on function omh_private.poll_command(text,uuid,uuid,text,text[]) from public,anon,authenticated;
grant execute on function omh_private.poll_command(text,uuid,uuid,text,text[]) to authenticated;
create function public.omh_poll_command(p_action text,p_poll uuid default null,p_option uuid default null,p_question text default null,p_labels text[] default null) returns void
language sql security invoker set search_path='' as $$select omh_private.poll_command(p_action,p_poll,p_option,p_question,p_labels);$$;
revoke all on function public.omh_poll_command(text,uuid,uuid,text,text[]) from public,anon,authenticated;
grant execute on function public.omh_poll_command(text,uuid,uuid,text,text[]) to authenticated;
create function omh_private.poll_results(p_poll uuid)
returns table(option_id uuid,vote_count bigint) language sql stable security definer set search_path='' as $$
 select o.id,count(v.voter_id) from public.omh_poll_options o join public.omh_polls p on p.id=o.poll_id and p.closed
 left join public.omh_poll_votes v on v.poll_id=o.poll_id and v.option_id=o.id
 where o.poll_id=p_poll group by o.id;
$$;
revoke all on function omh_private.poll_results(uuid) from public,anon,authenticated;
grant execute on function omh_private.poll_results(uuid) to anon,authenticated;
create function public.omh_poll_results(p_poll uuid)
returns table(option_id uuid,vote_count bigint) language sql stable security invoker set search_path='' as $$select * from omh_private.poll_results(p_poll);$$;
revoke all on function public.omh_poll_results(uuid) from public,anon,authenticated;
grant execute on function public.omh_poll_results(uuid) to anon,authenticated;
commit;
