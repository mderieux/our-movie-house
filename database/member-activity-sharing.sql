-- STAGED ONLY: apply after independent-rating-sharing.sql and reviewed backup.
-- Separate explicit opt-in, no backfill. Only events occurring since consent are shown.
begin;
set local lock_timeout='5s';
create table private.omh_activity_consent(
 user_id uuid primary key references public.profiles(id) on delete cascade,
 enabled_at timestamptz not null default clock_timestamp()
);
alter table private.omh_activity_consent enable row level security;
revoke all on private.omh_activity_consent from public,anon,authenticated;

create function private.omh_activity_preference(p_enabled boolean default null)
returns boolean language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid();
begin
 if u is null or omh_private.is_test_account(u) then
  if p_enabled is null then return false; end if;
  raise exception 'Activity sharing unavailable' using errcode='42501';
 end if;
 if p_enabled is true then
  insert into private.omh_activity_consent(user_id) values(u) on conflict(user_id) do nothing;
 elsif p_enabled is false then
  delete from private.omh_activity_consent where user_id=u;
 end if;
 return exists(select 1 from private.omh_activity_consent where user_id=u);
end;
$$;
create function public.omh_activity_preference(p_enabled boolean default null)
returns boolean language sql security invoker set search_path='' as $$
 select private.omh_activity_preference(p_enabled);
$$;

create function private.omh_recent_connection_ratings(p_limit integer default 12)
returns table(member_id uuid,member_name text,movie_id uuid,movie_title text,score numeric,occurred_at timestamptz)
language sql stable security definer set search_path='' as $$
 select r.user_id,p.display_name,m.id,m.title,r.score,r.updated_at
 from public.ratings r
 join private.omh_activity_consent c on c.user_id=r.user_id
 join public.profiles p on p.id=r.user_id
 join public.movies m on m.id=r.movie_id
 where auth.uid() is not null and not omh_private.is_test_account(auth.uid())
 and r.user_id<>auth.uid() and not omh_private.is_test_account(r.user_id)
 and not coalesce(r.legacy_import_exception,false)
 and r.updated_at>=c.enabled_at and r.updated_at>=now()-interval '30 days'
 and private.omh_can_view_rating(r.user_id)
 and (exists(select 1 from public.friendships f where f.user_low_id=least(auth.uid(),r.user_id) and f.user_high_id=greatest(auth.uid(),r.user_id))
 or exists(select 1 from public.family_group_members a join public.family_group_members b on a.group_id=b.group_id where a.user_id=auth.uid() and b.user_id=r.user_id))
 order by r.updated_at desc,r.user_id,r.movie_id
 limit least(30,greatest(1,coalesce(p_limit,12)));
$$;
create function public.omh_recent_connection_ratings(p_limit integer default 12)
returns table(member_id uuid,member_name text,movie_id uuid,movie_title text,score numeric,occurred_at timestamptz)
language sql stable security invoker set search_path='' as $$
 select * from private.omh_recent_connection_ratings(p_limit);
$$;
revoke all on function private.omh_activity_preference(boolean),public.omh_activity_preference(boolean),private.omh_recent_connection_ratings(integer),public.omh_recent_connection_ratings(integer) from public,anon,authenticated;
grant execute on function private.omh_activity_preference(boolean),public.omh_activity_preference(boolean),private.omh_recent_connection_ratings(integer),public.omh_recent_connection_ratings(integer) to authenticated;
commit;
