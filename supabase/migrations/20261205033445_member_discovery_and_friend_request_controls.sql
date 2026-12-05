-- Discovery controls default on. Existing exact-email and profile-sharing choices stay untouched.
alter table public.profiles add column if not exists member_discoverable boolean not null default true;
alter table public.profiles add column if not exists accepts_friend_requests boolean not null default true;
grant insert(member_discoverable,accepts_friend_requests),update(member_discoverable,accepts_friend_requests) on public.profiles to authenticated;

-- Established relationships keep access to identity labels, even when discovery is disabled.
create or replace function private.omh_can_find_identity(p_target uuid)
returns boolean language sql stable security definer set search_path='' as $$
 select auth.uid() is not null and (p_target=auth.uid() or (
 not omh_private.is_test_account(p_target) and not omh_private.is_test_account(auth.uid()) and exists(
 select 1 from public.profiles p where p.id=p_target and (p.member_discoverable
 or exists(select 1 from public.friendships f where f.user_low_id=least(auth.uid(),p_target) and f.user_high_id=greatest(auth.uid(),p_target))
 or exists(select 1 from public.friend_requests r where r.status='pending' and ((r.from_user_id=auth.uid() and r.to_user_id=p_target) or (r.to_user_id=auth.uid() and r.from_user_id=p_target)))
 or exists(select 1 from public.family_group_members a join public.family_group_members b on a.group_id=b.group_id where a.user_id=auth.uid() and b.user_id=p_target)
 or exists(select 1 from public.classroom_members a join public.classroom_members b on a.classroom_id=b.classroom_id where a.user_id=auth.uid() and b.user_id=p_target)
 or exists(select 1 from public.movie_night_invitations i where (i.host_id=auth.uid() and i.invitee_id=p_target) or (i.invitee_id=auth.uid() and i.host_id=p_target))
 or exists(select 1 from public.movie_night_invitations a join public.movie_night_invitations b on a.event_id=b.event_id where a.invitee_id=auth.uid() and b.invitee_id=p_target)
 ))));
$$;
revoke all on function private.omh_can_find_identity(uuid) from public,anon;
grant execute on function private.omh_can_find_identity(uuid) to authenticated,service_role;
drop policy if exists "Public can view profiles" on public.profiles;
create policy "Members see discoverable or connected identities" on public.profiles for select to authenticated using (private.omh_can_find_identity(id));

create or replace function private.omh_can_view_profile(p_target uuid)
returns boolean language sql stable security definer set search_path='' as $$
 select private.omh_can_find_identity(p_target) and (auth.uid()=p_target or exists(
 select 1 from public.profiles p where p.id=p_target and (
 p.profile_visibility='members' or (p.profile_visibility='connections' and (
 exists(select 1 from public.friendships f where f.user_low_id=least(auth.uid(),p_target) and f.user_high_id=greatest(auth.uid(),p_target))
 or exists(select 1 from public.family_group_members a join public.family_group_members b on a.group_id=b.group_id where a.user_id=auth.uid() and b.user_id=p_target)
 )))));
$$;
create or replace function omh_private.member_directory()
returns table(id uuid,display_name text,avatar_url text,bio text)
language sql stable security definer set search_path='' as $$
 select p.id,p.display_name,
 case when private.omh_can_view_profile(p.id) then p.avatar_url else null::text end,
 case when private.omh_can_view_profile(p.id) then p.bio else null::text end
 from public.profiles p where private.omh_can_find_identity(p.id);
$$;
create or replace function private.omh_search_members(p_query text,p_mode text)
returns table(id uuid,display_name text,avatar_url text,bio text,username text)
language sql stable security definer set search_path='' as $$
 with input as (select lower(btrim(p_query)) q), terms as (select q,regexp_replace(q,'^@','') handle from input)
 select p.id,p.display_name,case when private.omh_can_view_profile(p.id) then p.avatar_url end,case when private.omh_can_view_profile(p.id) then p.bio end,p.username
 from public.profiles p cross join terms t
 where auth.uid() is not null and not omh_private.is_test_account(auth.uid()) and p.id<>auth.uid() and not omh_private.is_test_account(p.id) and p.member_discoverable and char_length(t.q) between 2 and 254
 and ((p_mode in ('all','name') and position(t.q in lower(p.display_name))>0)
 or (p_mode in ('all','username') and char_length(t.handle)>=2 and position(t.handle in coalesce(p.username,''))>0)
 or (p_mode in ('all','email') and p.email_discoverable and t.q ~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$' and exists(select 1 from auth.users u where u.id=p.id and u.email_confirmed_at is not null and lower(u.email)=t.q)))
 order by (coalesce(p.username,'')=t.handle or lower(p.display_name)=t.q) desc,p.display_name,p.id limit 25;
$$;
create or replace function private.omh_own_contact_settings()
returns table(member_discoverable boolean,accepts_friend_requests boolean)
language sql stable security definer set search_path='' as $$
 select p.member_discoverable,p.accepts_friend_requests from public.profiles p where p.id=auth.uid();
$$;
revoke all on function private.omh_own_contact_settings() from public,anon;
grant execute on function private.omh_own_contact_settings() to authenticated,service_role;
create or replace function public.omh_get_my_contact_settings()
returns table(member_discoverable boolean,accepts_friend_requests boolean)
language sql stable security invoker set search_path='' as $$
 select * from private.omh_own_contact_settings();
$$;
revoke all on function public.omh_get_my_contact_settings() from public,anon;
grant execute on function public.omh_get_my_contact_settings() to authenticated,service_role;

-- Apply to direct REST writes as well as website actions.
create or replace function private.omh_check_friend_contact()
returns trigger language plpgsql security definer set search_path='' as $$
 begin
 if auth.uid() is not null and (new.from_user_id<>auth.uid() or not private.omh_can_find_identity(new.to_user_id) or not exists(select 1 from public.profiles p where p.id=new.to_user_id and p.accepts_friend_requests)) then
 raise exception 'This member is not accepting new friend requests.' using errcode='42501';
 end if;
 return new;
 end;
$$;
revoke all on function private.omh_check_friend_contact() from public,anon,authenticated;
drop trigger if exists omh_check_friend_contact on public.friend_requests;
create trigger omh_check_friend_contact before insert on public.friend_requests for each row execute function private.omh_check_friend_contact();
grant delete on public.friend_requests to authenticated;
drop policy if exists "Sender can cancel pending requests" on public.friend_requests;
create policy "Sender can cancel pending requests" on public.friend_requests for delete to authenticated using (from_user_id=(select auth.uid()) and status='pending');
