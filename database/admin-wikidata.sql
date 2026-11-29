-- Apply before deploying the Wikidata administration tools.
begin;
alter table public.movies add column wikidata_id text check(wikidata_id ~ '^Q[1-9][0-9]{0,11}$'),add column wikidata_checked_at timestamptz,add column wikidata_imported_fields text[];
create unique index movies_wikidata_id_unique on public.movies(wikidata_id) where wikidata_id is not null;
grant insert(wikidata_id,wikidata_checked_at,wikidata_imported_fields),update(wikidata_id,wikidata_checked_at,wikidata_imported_fields) on public.movies to authenticated;
grant select(wikidata_id,wikidata_checked_at,wikidata_imported_fields) on public.movies to anon,authenticated;
create function public.omh_admin_import_wikidata(p_qid text,p_title text,p_year integer,p_runtime integer,p_genre1 text,p_genre2 text,p_target uuid default null)
returns uuid language plpgsql security invoker set search_path='' as $$
declare new_id uuid; current_movie public.movies%rowtype; fields text[]:=array[]::text[];
begin
 if not exists(select 1 from public.omh_catalog_admins where user_id=(select auth.uid())) then raise exception 'Administrator required'; end if;
 if p_qid is null or p_qid !~ '^Q[1-9][0-9]{0,11}$' or p_title is null or length(btrim(p_title)) not between 1 and 250 or p_year is null or p_year not between 1880 and extract(year from current_date)::int+10 or (p_runtime is not null and p_runtime not between 1 and 10000) or length(coalesce(p_genre1,''))>100 or length(coalesce(p_genre2,''))>100 then raise exception 'Invalid metadata'; end if;
 perform pg_catalog.pg_advisory_xact_lock(773440192::bigint);
 if p_target is null then
  if exists(select 1 from public.movies where wikidata_id=p_qid or (lower(btrim(title))=lower(btrim(p_title)) and (release_year=p_year or release_year is null))) then raise exception 'Existing movie: review manually'; end if;
  fields:=array['title','release_year']::text[];
  if p_runtime is not null then fields:=array_append(fields,'runtime_minutes');end if;
  if p_genre1 is not null then fields:=array_append(fields,'genre_1');end if;
  if p_genre2 is not null then fields:=array_append(fields,'genre_2');end if;
  insert into public.movies(movie_id,title,release_year,runtime_minutes,genre_1,genre_2,wikidata_id,wikidata_checked_at,wikidata_imported_fields) values('OMH-'||gen_random_uuid()::text,btrim(p_title),p_year,p_runtime,p_genre1,p_genre2,p_qid,now(),fields) returning id into new_id;
 else
  select * into strict current_movie from public.movies where id=p_target for update;
  if (current_movie.wikidata_id is not null and current_movie.wikidata_id<>p_qid) or (current_movie.wikidata_id is null and (lower(btrim(current_movie.title))<>lower(btrim(p_title)) or (current_movie.release_year is not null and current_movie.release_year<>p_year))) or exists(select 1 from public.movies where wikidata_id=p_qid and id<>p_target) then raise exception 'Existing movie does not match'; end if;
  fields:=coalesce(current_movie.wikidata_imported_fields,array[]::text[]);
  if current_movie.release_year is null then fields:=array_append(fields,'release_year');end if;
  if current_movie.runtime_minutes is null and p_runtime is not null then fields:=array_append(fields,'runtime_minutes');end if;
  if nullif(btrim(current_movie.genre_1),'') is null and p_genre1 is not null then fields:=array_append(fields,'genre_1');end if;
  if nullif(btrim(current_movie.genre_2),'') is null and p_genre2 is not null and lower(p_genre2) is distinct from lower(coalesce(nullif(btrim(current_movie.genre_1),''),p_genre1)) then fields:=array_append(fields,'genre_2');end if;
  update public.movies set release_year=coalesce(release_year,p_year),runtime_minutes=coalesce(runtime_minutes,p_runtime),genre_1=case when nullif(btrim(genre_1),'') is null and p_genre1 is not null then p_genre1 else genre_1 end,genre_2=case when nullif(btrim(genre_2),'') is null and lower(p_genre2) is distinct from lower(coalesce(nullif(btrim(genre_1),''),p_genre1)) then p_genre2 else genre_2 end,wikidata_id=p_qid,wikidata_checked_at=now(),wikidata_imported_fields=array(select distinct x from unnest(fields) x order by x) where id=p_target returning id into new_id;
 end if;
 return new_id;
end $$;
revoke all on function public.omh_admin_import_wikidata(text,text,integer,integer,text,text,uuid) from public,anon;
grant execute on function public.omh_admin_import_wikidata(text,text,integer,integer,text,text,uuid) to authenticated;
commit;
