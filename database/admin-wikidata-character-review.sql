-- Apply after backup verification and before deploying the character import UI.
begin;
create function public.omh_admin_add_wikidata_credit_with_character(p_movie uuid,p_person uuid,p_movie_qid text,p_person_qid text,p_role text,p_character text)
returns void language plpgsql security invoker set search_path='' as $$
declare lm text;lp text; existing_type text;
begin
 if not exists(select 1 from public.omh_catalog_admins where user_id=(select auth.uid())) then raise exception 'Administrator required';end if;
 if p_role is null or p_role not in ('Director','Performer') then raise exception 'Invalid credit role';end if;
 if length(coalesce(p_character,''))>250 or (p_role='Director' and nullif(btrim(p_character),'') is not null) then raise exception 'Invalid character';end if;
 select movie_id into strict lm from public.movies where id=p_movie and wikidata_id=p_movie_qid;
 select person_id into strict lp from public.people where id=p_person and wikidata_id=p_person_qid;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_movie::text||p_person::text||lower(p_role),0));
 if exists(select 1 from public.movie_cast where movie_id=lm and person_id=lp and (case when p_role='Director' then lower(btrim(credit_type)) in ('director','co-director') else lower(btrim(credit_type)) in ('actor','actress','lead actor','lead actress','supporting actor','supporting actress','performer','voice actor','voice actress') end)) or exists(select 1 from public.movie_credits where movie_id=p_movie and person_id=p_person and (case when p_role='Director' then lower(btrim(credit_type)) in ('director','co-director') else lower(btrim(credit_type)) in ('actor','actress','lead actor','lead actress','supporting actor','supporting actress','performer','voice actor','voice actress') end)) then raise exception 'Existing credit: review manually';end if;
 perform public.omh_admin_add_credit(p_movie,p_person,p_role,null,nullif(btrim(p_character),''));
 insert into public.omh_wikidata_credit_sources(movie_id,person_id,credit_role,movie_qid,person_qid) values(p_movie,p_person,p_role,p_movie_qid,p_person_qid);
end $$;
revoke all on function public.omh_admin_add_wikidata_credit_with_character(uuid,uuid,text,text,text,text) from public,anon;
grant execute on function public.omh_admin_add_wikidata_credit_with_character(uuid,uuid,text,text,text,text) to authenticated;
commit;
