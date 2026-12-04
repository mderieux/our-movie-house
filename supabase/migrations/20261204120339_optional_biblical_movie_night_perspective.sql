alter table public.movie_nights add column if not exists biblical_perspective jsonb;
grant select(biblical_perspective) on public.movie_nights to authenticated,service_role;
revoke select(biblical_perspective) on public.movie_nights from anon;
create or replace function public.omh_save_movie_night_biblical(p_event uuid,p_movie uuid,p_enabled boolean,p_scripture text[],p_before text[],p_after text[],p_reset boolean)
returns boolean language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid();
begin
 if actor is null or coalesce((auth.jwt()->>'is_anonymous')::boolean,false) or p_enabled is null or p_reset is null then raise exception 'Not authorized'; end if;
 if not p_reset and (p_scripture is null or p_before is null or p_after is null or cardinality(p_scripture)>10 or cardinality(p_before)>10 or cardinality(p_after)>10 or exists(select 1 from unnest(p_scripture||p_before||p_after) q where q is null or length(btrim(q)) not between 1 and 400)) then raise exception 'Invalid reflection guide'; end if;
 update public.movie_nights e set biblical_perspective=jsonb_build_object('movie_id',p_movie,'enabled',p_enabled)||case when p_reset then '{}'::jsonb else jsonb_build_object('scripture',to_jsonb(p_scripture),'before',to_jsonb(p_before),'after',to_jsonb(p_after)) end
 where e.id=p_event and e.movie_id=p_movie and not e.cancelled and (e.host_id=actor or private.omh_is_movie_night_cohost(e.id));
 if not found then raise exception 'Not authorized or film changed'; end if;
 return true;
end $$;
revoke all on function public.omh_save_movie_night_biblical(uuid,uuid,boolean,text[],text[],text[],boolean) from public,anon,authenticated;
grant execute on function public.omh_save_movie_night_biblical(uuid,uuid,boolean,text[],text[],text[],boolean) to authenticated;
