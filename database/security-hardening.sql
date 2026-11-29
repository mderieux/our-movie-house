-- Preserve existing REST names and result columns while isolating privileged operations.
begin;
create function omh_private.community_rating_summary()
returns table(movie_id uuid,average numeric,rating_count integer)
language sql stable security definer set search_path='' as $$
 select r.movie_id,round(avg(r.score),3),count(*)::integer
 from public.ratings r group by r.movie_id having count(distinct r.user_id)>=3;
$$;
revoke all on function omh_private.community_rating_summary() from public,anon,authenticated;
grant execute on function omh_private.community_rating_summary() to anon,authenticated,service_role;
create or replace view public.omh_community_rating_summary with(security_invoker=true) as select * from omh_private.community_rating_summary();

create function omh_private.member_directory()
returns table(id uuid,display_name text,avatar_url text,bio text)
language sql stable security definer set search_path='' as $$
 select p.id,p.display_name,
 case when private.omh_can_view_profile(p.id) then p.avatar_url else null::text end,
 case when private.omh_can_view_profile(p.id) then p.bio else null::text end
 from public.profiles p where auth.uid() is not null;
$$;
revoke all on function omh_private.member_directory() from public,anon,authenticated;
grant execute on function omh_private.member_directory() to authenticated,service_role;
create or replace view public.omh_member_directory with(security_invoker=true) as select * from omh_private.member_directory();
revoke all on public.omh_member_directory from public,anon;
grant select on public.omh_member_directory to authenticated,service_role;

-- Keep the original invitation implementations and checks; public API wrappers run as caller.
alter function public.create_family_group_invitation(uuid,text) set schema omh_private;
alter function public.accept_family_group_invitation(text) set schema omh_private;
revoke all on function omh_private.create_family_group_invitation(uuid,text),omh_private.accept_family_group_invitation(text) from public,anon,authenticated;
grant execute on function omh_private.create_family_group_invitation(uuid,text),omh_private.accept_family_group_invitation(text) to authenticated,service_role;
grant usage on schema omh_private to service_role;
create function public.create_family_group_invitation(p_group_id uuid,p_invited_email text)
returns text language sql security invoker set search_path='' as $$select omh_private.create_family_group_invitation(p_group_id,p_invited_email);$$;
create function public.accept_family_group_invitation(p_token_hash text)
returns uuid language sql security invoker set search_path='' as $$select omh_private.accept_family_group_invitation(p_token_hash);$$;
revoke all on function public.create_family_group_invitation(uuid,text),public.accept_family_group_invitation(text) from public,anon,authenticated;
grant execute on function public.create_family_group_invitation(uuid,text),public.accept_family_group_invitation(text) to authenticated,service_role;
commit;
