-- Production test account phase 1: personal workflows only. Apply only after review.
-- Register a newly created, unused Auth user as a test account BEFORE giving it credentials.
begin;
set local lock_timeout='5s';
create table if not exists omh_private.test_accounts(
 user_id uuid primary key references auth.users(id) on delete cascade,
 registered_at timestamptz not null default now()
);
alter table omh_private.test_accounts enable row level security;
revoke all on omh_private.test_accounts from public,anon,authenticated;

create or replace function omh_private.is_test_account(p_user uuid)
returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from omh_private.test_accounts t where t.user_id=p_user);
$$;
revoke all on function omh_private.is_test_account(uuid) from public,anon,authenticated;
grant execute on function omh_private.is_test_account(uuid) to anon,authenticated;

-- Preserve the existing community privacy threshold, excluding test scores entirely.
create or replace function omh_private.community_rating_summary()
returns table(movie_id uuid,average numeric,rating_count integer)
language sql stable security definer set search_path='' as $$
 select r.movie_id,round(avg(r.score),3),count(*)::integer
 from public.ratings r where not omh_private.is_test_account(r.user_id)
 group by r.movie_id having count(distinct r.user_id)>=3;
$$;

-- Other members cannot see test ratings, lists, reviews or profile rows through the Data API.
do $$ declare t text; c text; begin
 for t,c in select * from (values ('ratings','user_id'),('reviews','user_id'),('omh_movie_lists','user_id'),('omh_movie_list_items','user_id'),('profiles','id')) as pairs(t,c) loop
  execute format('drop policy if exists omh_hide_test_rows on public.%I',t);
  execute format('create policy omh_hide_test_rows on public.%I as restrictive for select to anon,authenticated using (not omh_private.is_test_account(%I) or %I=(select auth.uid()))',t,c,c);
 end loop;
end $$;

-- SECURITY DEFINER directories bypass RLS and must exclude test identities explicitly.
create or replace function omh_private.member_directory()
returns table(id uuid,display_name text,avatar_url text,bio text)
language sql stable security definer set search_path='' as $$
 select p.id,p.display_name,
 case when private.omh_can_view_profile(p.id) then p.avatar_url else null::text end,
 case when private.omh_can_view_profile(p.id) then p.bio else null::text end
 from public.profiles p where auth.uid() is not null
 and (not omh_private.is_test_account(p.id) or p.id=auth.uid());
$$;
create or replace function private.omh_search_members(p_query text,p_mode text)
returns table(id uuid,display_name text,avatar_url text,bio text,username text)
language sql stable security definer set search_path='' as $$
 with input as (select lower(btrim(p_query)) q), terms as (select q,regexp_replace(q,'^@','') handle from input)
 select p.id,p.display_name,case when private.omh_can_view_profile(p.id) then p.avatar_url end,case when private.omh_can_view_profile(p.id) then p.bio end,p.username
 from public.profiles p cross join terms t
 where auth.uid() is not null and p.id<>auth.uid() and not omh_private.is_test_account(p.id) and char_length(t.q) between 2 and 254
 and (
 (p_mode in ('all','name') and position(t.q in lower(p.display_name))>0)
 or (p_mode in ('all','username') and char_length(t.handle)>=2 and position(t.handle in coalesce(p.username,''))>0)
 or (p_mode in ('all','email') and p.email_discoverable and t.q ~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$' and exists(select 1 from auth.users u where u.id=p.id and u.email_confirmed_at is not null and lower(u.email)=t.q)))
 order by (coalesce(p.username,'')=t.handle or lower(p.display_name)=t.q) desc,p.display_name,p.id limit 25;
$$;

-- Guard writes even when an existing community RPC runs as SECURITY DEFINER.
-- Keep the guard in a private schema and deny direct invocation.
create or replace function omh_private.guard_test_write()
returns trigger language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid();
 old_row jsonb; new_row jsonb; owner_key text; col text; target uuid;
begin
 if TG_OP<>'INSERT' then old_row:=to_jsonb(OLD); end if;
 if TG_OP<>'DELETE' then new_row:=to_jsonb(NEW); end if;
 if not omh_private.is_test_account(actor) then
  -- Exclude tester notifications without aborting legitimate community notifications.
  if TG_OP='INSERT' and TG_TABLE_NAME in ('member_notifications','omh_monthly_email_outbox') and omh_private.is_test_account((new_row->>'user_id')::uuid) then return null; end if;
  -- No ordinary authenticated account can introduce or alter a shared link to a tester.
  if actor is not null and TG_OP<>'DELETE' and TG_TABLE_NAME in ('friend_requests','friendships','family_friend_invitations','family_group_members','movie_night_invitations','movie_recommendations','classroom_members','omh_club_members','family_group_invitations','omh_catalog_admins') then
   foreach col in array ARRAY['user_id','from_user_id','to_user_id','user_low_id','user_high_id','invitee_id','inviter_id','host_id','recipient_id','sender_id','accepted_by','invited_by'] loop
    target:=(new_row->>col)::uuid;
    if omh_private.is_test_account(target) then raise exception 'Test accounts cannot participate in shared community activity' using errcode='42501'; end if;
   end loop;
   if TG_TABLE_NAME='family_group_invitations' and exists(select 1 from auth.users u join omh_private.test_accounts t on t.user_id=u.id where lower(u.email)=lower(new_row->>'invited_email')) then
    raise exception 'Test accounts cannot receive group invitations' using errcode='42501';
   end if;
  end if;
  if TG_OP='DELETE' then return OLD; else return NEW; end if;
 end if;
 if TG_TABLE_NAME not in ('profiles','ratings','rating_history','reviews','watchlist_items','omh_diary_entries','omh_movie_lists','omh_movie_list_items','omh_owned_editions','omh_owned_movie_copies','omh_owned_movies','omh_personal_films','omh_person_follows','member_email_preferences','member_notifications') then
  raise exception 'Shared community changes are disabled for test accounts' using errcode='42501';
 end if;
 -- SECURITY DEFINER callers still may only touch the tester's own rows.
 owner_key:=case when TG_TABLE_NAME='profiles' then 'id' else 'user_id' end;
 if (old_row is not null and (old_row->>owner_key)::uuid is distinct from actor) or (new_row is not null and (new_row->>owner_key)::uuid is distinct from actor) then
  raise exception 'Test account may modify only its own records' using errcode='42501';
 end if;
 if TG_OP='DELETE' then return OLD; end if;
 if TG_TABLE_NAME='omh_movie_list_items' and not exists(select 1 from public.omh_movie_lists l where l.id=(new_row->>'list_id')::uuid and l.user_id=actor) then
  raise exception 'Test list items must belong to the test account' using errcode='42501';
 end if;
 if TG_TABLE_NAME='omh_owned_editions' and new_row->>'personal_film_id' is not null and not exists(select 1 from public.omh_personal_films f where f.id=(new_row->>'personal_film_id')::uuid and f.user_id=actor) then
  raise exception 'Test editions must reference the test account personal title' using errcode='42501';
 end if;
 if TG_TABLE_NAME='profiles' then
  NEW.profile_visibility:='private'; NEW.email_discoverable:=false;
 elsif TG_TABLE_NAME='reviews' then NEW.is_published:=false;
 elsif TG_TABLE_NAME='omh_movie_lists' then NEW.visibility:='private';
 elsif TG_TABLE_NAME='member_email_preferences' then
  NEW.monthly_ballot_email:=false; NEW.frequency:='none'; NEW.kinds:='{}';
 end if;
 return NEW;
end $$;
revoke all on function omh_private.guard_test_write() from public,anon,authenticated;
do $$ declare t text; begin
 for t in select tablename from pg_tables where schemaname='public' loop
  execute format('drop trigger if exists omh_guard_test_write on public.%I',t);
  execute format('create trigger omh_guard_test_write before insert or update or delete on public.%I for each row execute function omh_private.guard_test_write()',t);
 end loop;
end $$;

-- A test account may reset only itself; there is no caller-supplied target UUID.
create or replace function omh_private.reset_own_test_account()
returns void language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid();
begin
 if u is null or not omh_private.is_test_account(u) or exists(select 1 from public.omh_catalog_admins where user_id=u) then
  raise exception 'Test account required' using errcode='42501';
 end if;
 delete from public.omh_movie_list_items where user_id=u;
 delete from public.omh_movie_lists where user_id=u;
 delete from public.omh_owned_editions where user_id=u;
 delete from public.omh_owned_movie_copies where user_id=u;
 delete from public.omh_owned_movies where user_id=u;
 delete from public.omh_personal_films where user_id=u;
 delete from public.omh_diary_entries where user_id=u;
 delete from public.omh_person_follows where user_id=u;
 delete from public.watchlist_items where user_id=u;
 delete from public.reviews where user_id=u;
 delete from public.ratings where user_id=u;
 delete from public.rating_history where user_id=u;
 delete from public.member_notifications where user_id=u;
 delete from public.member_email_preferences where user_id=u;
 -- Clear only synchronized presentation preferences.
 update auth.users set raw_user_meta_data=jsonb_set(coalesce(raw_user_meta_data,'{}'::jsonb),'{omh_hidden_features_v1}','[]'::jsonb,true) where id=u;
 update public.profiles set display_name='Test Member',bio=null,avatar_url=null,username=null,profile_visibility='private',email_discoverable=false where id=u;
end $$;
revoke all on function omh_private.reset_own_test_account() from public,anon,authenticated;
grant execute on function omh_private.reset_own_test_account() to authenticated;
create or replace function public.omh_is_test_account() returns boolean language sql stable security invoker set search_path='' as $$
 select omh_private.is_test_account(auth.uid());
$$;
create or replace function public.omh_reset_test_account() returns void language sql security invoker set search_path='' as $$
 select omh_private.reset_own_test_account();
$$;
revoke all on function public.omh_is_test_account(),public.omh_reset_test_account() from public,anon,authenticated;
grant execute on function public.omh_is_test_account(),public.omh_reset_test_account() to authenticated;
commit;
