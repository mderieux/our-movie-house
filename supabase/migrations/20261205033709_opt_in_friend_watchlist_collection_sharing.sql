alter table public.profiles add column if not exists share_watchlist_with_friends boolean not null default false;
alter table public.profiles add column if not exists share_collection_with_friends boolean not null default false;
grant insert(share_watchlist_with_friends,share_collection_with_friends),update(share_watchlist_with_friends,share_collection_with_friends) on public.profiles to authenticated;

create or replace function private.omh_friend_library_preferences(p_target uuid)
returns table(share_watchlist boolean,share_collection boolean)
language sql stable security definer set search_path='' as $$
 select p.share_watchlist_with_friends,p.share_collection_with_friends
 from public.profiles p where p.id=p_target and auth.uid() is not null
 and not omh_private.is_test_account(auth.uid()) and not omh_private.is_test_account(p_target)
 and (p_target=auth.uid() or exists(select 1 from public.friendships f where f.user_low_id=least(auth.uid(),p_target) and f.user_high_id=greatest(auth.uid(),p_target)));
$$;
create or replace function public.omh_friend_library_preferences(p_target uuid)
returns table(share_watchlist boolean,share_collection boolean)
language sql stable security invoker set search_path='' as $$
 select * from private.omh_friend_library_preferences(p_target);
$$;

create or replace function private.omh_friend_library_titles(p_target uuid,p_kind text,p_offset integer default 0,p_limit integer default 51)
returns table(kind text,film_id uuid,title text,release_year integer,formats text[])
language plpgsql stable security definer set search_path='' as $$
declare permitted boolean;
begin
 if p_kind not in ('watchlist','collection') or p_kind is null or coalesce(p_offset,-1)<0 or coalesce(p_limit,0) not between 1 and 101 then
 raise exception 'Invalid library filter' using errcode='22023';
 end if;
 select case when p_kind='watchlist' then f.share_watchlist else f.share_collection end into permitted from private.omh_friend_library_preferences(p_target) f;
 if permitted is distinct from true then return; end if;
 if p_kind='watchlist' then
 return query select 'catalog'::text,m.id,m.title,m.release_year,array[]::text[]
 from public.watchlist_items w join public.movies m on m.id=w.movie_id
 where w.user_id=p_target order by lower(m.title),m.release_year,m.id offset p_offset limit p_limit;
 else
 return query select e.kind,e.film_id,coalesce(m.title,p.title),coalesce(m.release_year,p.release_year),array_agg(distinct e.format order by e.format)
 from public.omh_collection_editions e
 left join public.movies m on e.kind='catalog' and m.id=e.film_id
 left join public.omh_personal_films p on e.kind='personal' and p.id=e.film_id and p.user_id=p_target
 where e.user_id=p_target and coalesce(m.title,p.title) is not null
 group by e.kind,e.film_id,m.title,p.title,m.release_year,p.release_year
 order by lower(coalesce(m.title,p.title)),coalesce(m.release_year,p.release_year),e.kind,e.film_id offset p_offset limit p_limit;
 end if;
end;
$$;
create or replace function public.omh_friend_library_titles(p_target uuid,p_kind text,p_offset integer default 0,p_limit integer default 51)
returns table(kind text,film_id uuid,title text,release_year integer,formats text[])
language sql stable security invoker set search_path='' as $$
 select * from private.omh_friend_library_titles(p_target,p_kind,p_offset,p_limit);
$$;
revoke all on function private.omh_friend_library_preferences(uuid),public.omh_friend_library_preferences(uuid),private.omh_friend_library_titles(uuid,text,integer,integer),public.omh_friend_library_titles(uuid,text,integer,integer) from public,anon,authenticated;
grant execute on function private.omh_friend_library_preferences(uuid),public.omh_friend_library_preferences(uuid),private.omh_friend_library_titles(uuid,text,integer,integer),public.omh_friend_library_titles(uuid,text,integer,integer) to authenticated;
