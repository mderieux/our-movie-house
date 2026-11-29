-- Preserve existing National Film Registry awards. Explicit administrator confirmation required.
begin;
create function public.omh_admin_verify_registry(p_movie uuid,p_release_year integer,p_induction_year integer,p_manual boolean default false)
returns uuid language plpgsql security invoker set search_path='' as $$
declare existing_id uuid; existing_year integer; existing_status text; event_id uuid; result_id uuid; n integer; film_year integer; evidence text;
begin
 if not exists(select 1 from public.omh_catalog_admins where user_id=(select auth.uid())) then raise exception 'Administrator required';end if;
 if p_release_year is null or p_induction_year is null or p_release_year<1880 or p_induction_year<1989 or p_induction_year>extract(year from current_date)::integer or p_release_year>p_induction_year then raise exception 'Invalid registry dates';end if;
 evidence:=case when p_manual then 'Administrator attested manual review of official listing.' else 'Administrator reviewed exact title and release year match from official listing.' end;
 perform pg_catalog.pg_advisory_xact_lock(773440194::bigint);
 select release_year into strict film_year from public.movies where id=p_movie;
 if film_year is distinct from p_release_year then raise exception 'Film year mismatch';end if;
 select count(*) into n from public.movie_awards a join public.award_events e on e.id=a.award_event_id where a.movie_id=p_movie and e.organization='Library of Congress' and e.event_name='National Film Registry' and a.category='National Film Registry induction';
 if n>1 then raise exception 'Duplicate registry records: review manually';end if;
 if n=1 then
  select a.id,e.event_year,a.verification_status into strict existing_id,existing_year,existing_status from public.movie_awards a join public.award_events e on e.id=a.award_event_id where a.movie_id=p_movie and e.organization='Library of Congress' and e.event_name='National Film Registry' and a.category='National Film Registry induction';
  if existing_year<>p_induction_year or existing_status='disputed' or not exists(select 1 from public.movie_awards where id=existing_id and result='Selected') then raise exception 'Conflicting registry record: review manually';end if;
  if existing_status<>'verified' then update public.movie_awards set verification_status='verified',source_url='https://www.loc.gov/programs/national-film-preservation-board/film-registry/complete-national-film-registry-listing/',verified_at=now(),verification_notes=concat_ws(' ',nullif(verification_notes,''),evidence) where id=existing_id;end if;
  return existing_id;
 end if;
 select count(*) into n from public.award_events where organization='Library of Congress' and event_name='National Film Registry' and event_year=p_induction_year;
 if n>1 then raise exception 'Duplicate registry ceremony: review manually';end if;
 select id into event_id from public.award_events where organization='Library of Congress' and event_name='National Film Registry' and event_year=p_induction_year;
 if event_id is null then insert into public.award_events(organization,event_name,event_year) values('Library of Congress','National Film Registry',p_induction_year) returning id into event_id;end if;
 insert into public.movie_awards(movie_id,award_event_id,category,result,source_url,verified_at,verification_status,verification_notes) values(p_movie,event_id,'National Film Registry induction','Selected','https://www.loc.gov/programs/national-film-preservation-board/film-registry/complete-national-film-registry-listing/',now(),'verified',evidence) returning id into result_id;
 return result_id;
end $$;
revoke all on function public.omh_admin_verify_registry(uuid,integer,integer,boolean) from public,anon;
grant execute on function public.omh_admin_verify_registry(uuid,integer,integer,boolean) to authenticated;
commit;
