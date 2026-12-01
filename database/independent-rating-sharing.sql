-- STAGED ONLY. Apply AFTER test-account-personal-workflows.sql and verified backup.
-- Keep profile visibility independent. Preserve legacy individual access without broadening it.
begin;
set local lock_timeout='5s';
create table public.omh_rating_sharing_preferences(
 user_id uuid primary key default auth.uid() references public.profiles(id) on delete cascade,
 visibility text not null default 'private' check(visibility in ('private','friends','family','public','connections','members')),
 updated_at timestamptz not null default now()
);
-- Legacy connections/members retain their prior signed-in individual audience.
-- Public aggregate contribution requires explicit Public selection; no automatic opt-in.
insert into public.omh_rating_sharing_preferences(user_id,visibility)
 select id,case when profile_visibility='connections' then 'connections' when profile_visibility='members' then 'members' else 'private' end from public.profiles where not omh_private.is_test_account(id);
alter table public.omh_rating_sharing_preferences enable row level security;
revoke all on public.omh_rating_sharing_preferences from public,anon,authenticated;
grant select on public.omh_rating_sharing_preferences to authenticated;
grant insert(user_id,visibility),update(visibility,updated_at) on public.omh_rating_sharing_preferences to authenticated;
create policy rating_preference_read on public.omh_rating_sharing_preferences for select to authenticated using(user_id=(select auth.uid()));
create policy rating_preference_insert on public.omh_rating_sharing_preferences for insert to authenticated with check(user_id=(select auth.uid()) and not omh_private.is_test_account((select auth.uid())) and visibility in ('private','friends','family','public'));
create policy rating_preference_update on public.omh_rating_sharing_preferences for update to authenticated using(user_id=(select auth.uid()) and not omh_private.is_test_account((select auth.uid()))) with check(user_id=(select auth.uid()) and not omh_private.is_test_account((select auth.uid())) and visibility in ('private','friends','family','public'));
-- Narrow non-exposed helper: derive viewer from auth.uid, never a supplied viewer ID.
create function private.omh_can_view_rating(p_target uuid) returns boolean language sql stable security definer set search_path='' as $$
 select auth.uid() is not null and (
 auth.uid()=p_target or (
 not omh_private.is_test_account(p_target) and not omh_private.is_test_account(auth.uid()) and exists(
 select 1 from public.omh_rating_sharing_preferences p where p.user_id=p_target and (
 p.visibility in ('public','members') or
 (p.visibility in ('friends','connections') and exists(select 1 from public.friendships f where f.user_low_id=least(auth.uid(),p_target) and f.user_high_id=greatest(auth.uid(),p_target))) or
 (p.visibility in ('family','connections') and exists(select 1 from public.family_group_members a join public.family_group_members b on a.group_id=b.group_id where a.user_id=auth.uid() and b.user_id=p_target))
 ))));
$$;
revoke all on function private.omh_can_view_rating(uuid) from public,anon,authenticated;
grant execute on function private.omh_can_view_rating(uuid) to authenticated;
drop policy "Members see ratings according to sharing preference" on public.ratings;
create policy "Members see ratings according to independent sharing" on public.ratings for select to authenticated using(private.omh_can_view_rating(user_id));
-- Keep the existing threshold and test account exclusion. Other visibility choices do not contribute.
create or replace function omh_private.community_rating_summary()
returns table(movie_id uuid,average numeric,rating_count integer)
language sql stable security definer set search_path='' as $$
 select r.movie_id,round(avg(r.score),3),count(*)::integer from public.ratings r
 join public.omh_rating_sharing_preferences p on p.user_id=r.user_id
 where p.visibility='public' and not omh_private.is_test_account(r.user_id)
 group by r.movie_id having count(distinct r.user_id)>=3;
$$;
-- New users without a preference row have private ratings. Profile changes do not affect ratings.
commit;
