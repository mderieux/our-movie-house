-- Apply after backup verification. Preserve existing recognition records.
begin;
create function public.omh_admin_save_discovered_award(p_movie uuid,p_event uuid,p_film_qid text,p_award_qid text,p_category text,p_result text,p_recipient text,p_source text,p_notes text)
returns void language plpgsql security invoker set search_path='' as $$
begin
 if not exists(select 1 from public.omh_catalog_admins where user_id=(select auth.uid())) then raise exception 'Administrator required';end if;
 if p_film_qid is null or p_film_qid !~ '^Q[1-9][0-9]{0,11}$' or p_award_qid is null or p_award_qid !~ '^Q[1-9][0-9]{0,11}$' or p_category is null or length(btrim(p_category)) not between 1 and 250 or p_result is null or p_result not in ('Won','Nominated') or length(coalesce(p_recipient,''))>500 or p_source is null or length(p_source)>2000 or p_source !~ '^https://[^/[:space:]]+' or p_notes is null or length(btrim(p_notes)) not between 1 and 1000 then raise exception 'Invalid recognition';end if;
 if not exists(select 1 from public.movies m join public.award_events e on e.id=p_event where m.id=p_movie and m.wikidata_id=p_film_qid and e.event_year>=coalesce(m.release_year,1880)) then raise exception 'Invalid film or event';end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_movie::text||p_event::text,0));
 if exists(select 1 from public.movie_awards a where a.movie_id=p_movie and a.award_event_id=p_event and lower(btrim(a.category))=lower(btrim(p_category)) and lower(coalesce(nullif(btrim(a.recipient),''),''))=lower(coalesce(nullif(btrim(p_recipient),''),''))) then raise exception 'Existing or conflicting award';end if;
 insert into public.movie_awards(movie_id,award_event_id,category,result,recipient,source_url,verification_status,verification_notes) values(p_movie,p_event,btrim(p_category),p_result,nullif(btrim(p_recipient),''),p_source,'pending','Wikidata candidate: https://www.wikidata.org/wiki/'||p_film_qid||' ; award item: https://www.wikidata.org/wiki/'||p_award_qid||' ; review: '||btrim(p_notes));
end $$;
revoke all on function public.omh_admin_save_discovered_award(uuid,uuid,text,text,text,text,text,text,text) from public,anon;
grant execute on function public.omh_admin_save_discovered_award(uuid,uuid,text,text,text,text,text,text,text) to authenticated;
commit;
