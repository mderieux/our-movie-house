alter table public.movie_nights add column if not exists discussion_questions jsonb;
grant select(discussion_questions) on public.movie_nights to authenticated,service_role;
revoke select(discussion_questions) on public.movie_nights from anon;
create or replace function public.omh_save_movie_night_questions(p_event uuid,p_movie uuid,p_before text[],p_after text[],p_reset boolean)
returns boolean language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid();
begin
 if actor is null or coalesce((auth.jwt()->>'is_anonymous')::boolean,false) or p_reset is null then raise exception 'Not authorized'; end if;
 if not p_reset and (p_before is null or p_after is null or cardinality(p_before)>10 or cardinality(p_after)>10 or exists(select 1 from unnest(p_before||p_after) q where q is null or length(btrim(q)) not between 1 and 400)) then raise exception 'Invalid questions'; end if;
 update public.movie_nights e set discussion_questions=case when p_reset then null else jsonb_build_object('movie_id',p_movie,'before',to_jsonb(p_before),'after',to_jsonb(p_after)) end
 where e.id=p_event and e.movie_id=p_movie and not e.cancelled and (e.host_id=actor or private.omh_is_movie_night_cohost(e.id));
 if not found then raise exception 'Not authorized or film changed'; end if;
 return true;
end $$;
revoke all on function public.omh_save_movie_night_questions(uuid,uuid,text[],text[],boolean) from public,anon,authenticated;
grant execute on function public.omh_save_movie_night_questions(uuid,uuid,text[],text[],boolean) to authenticated;
