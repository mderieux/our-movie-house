-- Apply after admin-wikidata.sql. Preserve existing names and life dates.
begin;
alter table public.people add column wikidata_id text check(wikidata_id ~ '^Q[1-9][0-9]{0,11}$'),add column wikidata_checked_at timestamptz,add column wikidata_imported_fields text[];
create unique index people_wikidata_id_unique on public.people(wikidata_id) where wikidata_id is not null;
grant select(wikidata_id,wikidata_checked_at,wikidata_imported_fields) on public.people to anon,authenticated;
grant insert(wikidata_id,wikidata_checked_at,wikidata_imported_fields),update(wikidata_id,wikidata_checked_at,wikidata_imported_fields) on public.people to authenticated;
create function public.omh_admin_import_wikidata_person(p_qid text,p_name text,p_birth_year integer,p_birth_date date,p_death_year integer,p_death_date date,p_target uuid default null)
returns uuid language plpgsql security invoker set search_path='' as $$
declare result_id uuid; current_person public.people%rowtype; fields text[]:=array[]::text[]; byear integer; dyear integer; bdate date; ddate date;
begin
 if not exists(select 1 from public.omh_catalog_admins where user_id=(select auth.uid())) then raise exception 'Administrator required'; end if;
 if p_qid is null or p_qid !~ '^Q[1-9][0-9]{0,11}$' or p_name is null or length(btrim(p_name)) not between 1 and 250 or (p_birth_year is not null and p_birth_year not between 1000 and extract(year from current_date)::int) or (p_death_year is not null and p_death_year not between 1000 and extract(year from current_date)::int) or (p_birth_date is not null and (p_birth_year is distinct from extract(year from p_birth_date)::int or p_birth_date>current_date)) or (p_death_date is not null and (p_death_year is distinct from extract(year from p_death_date)::int or p_death_date>current_date)) or p_birth_year>p_death_year or p_birth_date>p_death_date then raise exception 'Invalid person metadata'; end if;
 perform pg_catalog.pg_advisory_xact_lock(773440193::bigint);
 if p_target is null then
  if exists(select 1 from public.people where wikidata_id=p_qid or lower(btrim(name))=lower(btrim(p_name))) then raise exception 'Existing person: review manually';end if;
  fields:=array['name'];
  if p_birth_year is not null then fields:=array_append(fields,'birth_year');end if;
  if p_birth_date is not null then fields:=array_append(fields,'birth_date');end if;
  if p_death_year is not null then fields:=array_append(fields,'death_year');end if;
  if p_death_date is not null then fields:=array_append(fields,'death_date');end if;
  insert into public.people(person_id,name,birth_year,birth_date,death_year,death_date,wikidata_id,wikidata_checked_at,wikidata_imported_fields) values('OMH-P-'||gen_random_uuid()::text,btrim(p_name),p_birth_year,p_birth_date,p_death_year,p_death_date,p_qid,now(),fields) returning id into result_id;
 else
  select * into strict current_person from public.people where id=p_target for update;
  if (current_person.wikidata_id is not null and current_person.wikidata_id<>p_qid) or (current_person.wikidata_id is null and lower(btrim(current_person.name))<>lower(btrim(p_name))) or exists(select 1 from public.people where wikidata_id=p_qid and id<>p_target) then raise exception 'Existing person does not match';end if;
  if (coalesce(current_person.birth_year,extract(year from current_person.birth_date)::int) is not null and p_birth_year is not null and coalesce(current_person.birth_year,extract(year from current_person.birth_date)::int)<>p_birth_year) or (coalesce(current_person.death_year,extract(year from current_person.death_date)::int) is not null and p_death_year is not null and coalesce(current_person.death_year,extract(year from current_person.death_date)::int)<>p_death_year) or (current_person.birth_date is not null and p_birth_date is not null and current_person.birth_date<>p_birth_date) or (current_person.death_date is not null and p_death_date is not null and current_person.death_date<>p_death_date) then raise exception 'Conflicting life dates: review manually';end if;
  byear:=coalesce(current_person.birth_year,extract(year from current_person.birth_date)::int,p_birth_year);
  dyear:=coalesce(current_person.death_year,extract(year from current_person.death_date)::int,p_death_year);
  bdate:=coalesce(current_person.birth_date,p_birth_date);ddate:=coalesce(current_person.death_date,p_death_date);
  if byear>dyear or bdate>ddate then raise exception 'Conflicting life dates';end if;
  fields:=coalesce(current_person.wikidata_imported_fields,array[]::text[]);
  if current_person.birth_year is null and current_person.birth_date is null and p_birth_year is not null then fields:=array_append(fields,'birth_year');end if;
  if current_person.birth_date is null and p_birth_date is not null then fields:=array_append(fields,'birth_date');end if;
  if current_person.death_year is null and current_person.death_date is null and p_death_year is not null then fields:=array_append(fields,'death_year');end if;
  if current_person.death_date is null and p_death_date is not null then fields:=array_append(fields,'death_date');end if;
  update public.people set birth_year=byear,death_year=dyear,birth_date=bdate,death_date=ddate,wikidata_id=p_qid,wikidata_checked_at=now(),wikidata_imported_fields=array(select distinct x from unnest(fields) x order by x) where id=p_target returning id into result_id;
 end if;
 return result_id;
end $$;
revoke all on function public.omh_admin_import_wikidata_person(text,text,integer,date,integer,date,uuid) from public,anon;
grant execute on function public.omh_admin_import_wikidata_person(text,text,integer,date,integer,date,uuid) to authenticated;
-- Source provenance for newly approved credits. Keep both existing credit tables synchronized.
create table public.omh_wikidata_credit_sources(movie_id uuid references public.movies(id) on delete cascade,person_id uuid references public.people(id) on delete cascade,credit_role text not null check(credit_role in ('Director','Performer')),movie_qid text not null check(movie_qid ~ '^Q[1-9][0-9]{0,11}$'),person_qid text not null check(person_qid ~ '^Q[1-9][0-9]{0,11}$'),checked_at timestamptz not null default now(),primary key(movie_id,person_id,credit_role));
create index omh_wikidata_credit_sources_person_idx on public.omh_wikidata_credit_sources(person_id);
alter table public.omh_wikidata_credit_sources enable row level security;
revoke all on public.omh_wikidata_credit_sources from public,anon,authenticated;
grant select on public.omh_wikidata_credit_sources to anon,authenticated;
grant insert(movie_id,person_id,credit_role,movie_qid,person_qid) on public.omh_wikidata_credit_sources to authenticated;
create policy wikidata_credit_public_read on public.omh_wikidata_credit_sources for select to anon,authenticated using(true);
create policy wikidata_credit_admin_insert on public.omh_wikidata_credit_sources for insert to authenticated with check(exists(select 1 from public.omh_catalog_admins where user_id=(select auth.uid())));
create function public.omh_admin_add_wikidata_credit(p_movie uuid,p_person uuid,p_movie_qid text,p_person_qid text,p_role text)
returns void language plpgsql security invoker set search_path='' as $$
declare lm text;lp text; existing_type text;
begin
 if not exists(select 1 from public.omh_catalog_admins where user_id=(select auth.uid())) then raise exception 'Administrator required';end if;
 if p_role is null or p_role not in ('Director','Performer') then raise exception 'Invalid credit role';end if;
 select movie_id into strict lm from public.movies where id=p_movie and wikidata_id=p_movie_qid;
 select person_id into strict lp from public.people where id=p_person and wikidata_id=p_person_qid;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_movie::text||p_person::text||lower(p_role),0));
 if exists(select 1 from public.movie_cast where movie_id=lm and person_id=lp and (case when p_role='Director' then lower(btrim(credit_type)) in ('director','co-director') else lower(btrim(credit_type)) in ('actor','actress','lead actor','lead actress','supporting actor','supporting actress','performer','voice actor','voice actress') end)) or exists(select 1 from public.movie_credits where movie_id=p_movie and person_id=p_person and (case when p_role='Director' then lower(btrim(credit_type)) in ('director','co-director') else lower(btrim(credit_type)) in ('actor','actress','lead actor','lead actress','supporting actor','supporting actress','performer','voice actor','voice actress') end)) then raise exception 'Existing credit: review manually';end if;
 perform public.omh_admin_add_credit(p_movie,p_person,p_role,null,null);
 insert into public.omh_wikidata_credit_sources(movie_id,person_id,credit_role,movie_qid,person_qid) values(p_movie,p_person,p_role,p_movie_qid,p_person_qid);
end $$;
revoke all on function public.omh_admin_add_wikidata_credit(uuid,uuid,text,text,text) from public,anon;
grant execute on function public.omh_admin_add_wikidata_credit(uuid,uuid,text,text,text) to authenticated;
commit;
