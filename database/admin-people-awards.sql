-- Apply after admin-catalog.sql, as part of the approved admin release.
begin;
do $$ declare t text; begin
 foreach t in array array['people','movie_cast','movie_credits','movie_awards','award_events'] loop
  execute format('alter table public.%I enable row level security',t);
  execute format('create policy catalog_admin_insert on public.%I for insert to authenticated with check (exists(select 1 from public.omh_catalog_admins a where a.user_id=(select auth.uid())))',t);
  if t in ('people','movie_awards','award_events') then
   execute format('create policy catalog_admin_update on public.%I for update to authenticated using (exists(select 1 from public.omh_catalog_admins a where a.user_id=(select auth.uid()))) with check (exists(select 1 from public.omh_catalog_admins a where a.user_id=(select auth.uid())))',t);
  end if;
 end loop;
end $$;
grant insert (person_id,name,birth_year,death_year,birth_date,death_date,biography,photo_url) on public.people to authenticated;
grant update (name,birth_year,death_year,birth_date,death_date,biography,photo_url) on public.people to authenticated;
grant insert (movie_id,person_id,credit_type,role_importance,character_name) on public.movie_cast,public.movie_credits to authenticated;
grant insert (organization,event_name,event_year) on public.award_events to authenticated;
grant update (organization,event_name,event_year) on public.award_events to authenticated;
grant insert (movie_id,award_event_id,category,result,recipient,source_url,verification_status,verification_notes) on public.movie_awards to authenticated;
grant update (category,result,recipient,source_url,verification_status,verification_notes,verified_at) on public.movie_awards to authenticated;

-- Dual credit tables use different identifiers. Insert both or neither.
create function public.omh_admin_add_credit(p_movie uuid,p_person uuid,p_type text,p_role text,p_character text)
returns void language plpgsql security invoker set search_path='' as $$
declare legacy_movie text; legacy_person text;
begin
 if not exists(select 1 from public.omh_catalog_admins where user_id=(select auth.uid())) then raise exception 'Administrator required'; end if;
 if p_type is null or length(btrim(p_type)) not between 1 and 100 or length(coalesce(p_role,''))>150 or length(coalesce(p_character,''))>250 then raise exception 'Invalid credit'; end if;
 select movie_id into strict legacy_movie from public.movies where id=p_movie;
 select person_id into strict legacy_person from public.people where id=p_person;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_movie::text||p_person::text||lower(btrim(p_type)),0));
 if exists(select 1 from public.movie_cast where movie_id=legacy_movie and person_id=legacy_person and lower(btrim(credit_type))=lower(btrim(p_type)))
 or exists(select 1 from public.movie_credits where movie_id=p_movie and person_id=p_person and lower(btrim(credit_type))=lower(btrim(p_type))) then raise exception 'Existing credit: review before adding'; end if;
 insert into public.movie_cast(movie_id,person_id,credit_type,role_importance,character_name) values(legacy_movie,legacy_person,btrim(p_type),nullif(btrim(p_role),''),nullif(btrim(p_character),''));
 insert into public.movie_credits(movie_id,person_id,credit_type,role_importance,character_name) values(p_movie,p_person,btrim(p_type),nullif(btrim(p_role),''),nullif(btrim(p_character),''));
end $$;
revoke all on function public.omh_admin_add_credit(uuid,uuid,text,text,text) from public,anon;
grant execute on function public.omh_admin_add_credit(uuid,uuid,text,text,text) to authenticated;
commit;
