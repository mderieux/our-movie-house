-- Apply after verified backup and before the importer release.
begin;
create function public.omh_admin_import_wikidata_with_studio(p_qid text,p_title text,p_year integer,p_runtime integer,p_genre1 text,p_genre2 text,p_studio text,p_target uuid default null)
returns uuid language plpgsql security invoker set search_path='' as $$
declare new_id uuid; current_movie public.movies%rowtype; fields text[]:=array[]::text[];
begin
 if not exists(select 1 from public.omh_catalog_admins where user_id=(select auth.uid())) then raise exception 'Administrator required'; end if;
 if p_qid is null or p_qid !~ '^Q[1-9][0-9]{0,11}$' or p_title is null or length(btrim(p_title)) not between 1 and 250 or p_year is null or p_year not between 1880 and extract(year from current_date)::int+10 or (p_runtime is not null and p_runtime not between 1 and 10000) or length(coalesce(p_genre1,''))>100 or length(coalesce(p_genre2,''))>100 then raise exception 'Invalid metadata'; end if;
 if length(coalesce(p_studio,''))>250 then raise exception 'Invalid studio';end if;
 perform pg_catalog.pg_advisory_xact_lock(773440192::bigint);
 if p_target is null then
  if exists(select 1 from public.movies where wikidata_id=p_qid or (lower(btrim(title))=lower(btrim(p_title)) and (release_year=p_year or release_year is null))) then raise exception 'Existing movie: review manually'; end if;
  fields:=array['title','release_year']::text[];
  if p_runtime is not null then fields:=array_append(fields,'runtime_minutes');end if;
  if p_genre1 is not null then fields:=array_append(fields,'genre_1');end if;
  if p_genre2 is not null then fields:=array_append(fields,'genre_2');end if;
  if nullif(btrim(p_studio),'') is not null then fields:=array_append(fields,'production_studio');end if;
  insert into public.movies(production_studio,movie_id,title,release_year,runtime_minutes,genre_1,genre_2,wikidata_id,wikidata_checked_at,wikidata_imported_fields) values(nullif(btrim(p_studio),''),'OMH-'||gen_random_uuid()::text,btrim(p_title),p_year,p_runtime,p_genre1,p_genre2,p_qid,now(),fields) returning id into new_id;
 else
  select * into strict current_movie from public.movies where id=p_target for update;
  if (current_movie.wikidata_id is not null and current_movie.wikidata_id<>p_qid) or (current_movie.wikidata_id is null and (lower(btrim(current_movie.title))<>lower(btrim(p_title)) or (current_movie.release_year is not null and current_movie.release_year<>p_year))) or exists(select 1 from public.movies where wikidata_id=p_qid and id<>p_target) then raise exception 'Existing movie does not match'; end if;
  fields:=coalesce(current_movie.wikidata_imported_fields,array[]::text[]);
  if current_movie.release_year is null then fields:=array_append(fields,'release_year');end if;
  if current_movie.runtime_minutes is null and p_runtime is not null then fields:=array_append(fields,'runtime_minutes');end if;
  if nullif(btrim(current_movie.genre_1),'') is null and p_genre1 is not null then fields:=array_append(fields,'genre_1');end if;
  if nullif(btrim(current_movie.genre_2),'') is null and p_genre2 is not null and lower(p_genre2) is distinct from lower(coalesce(nullif(btrim(current_movie.genre_1),''),p_genre1)) then fields:=array_append(fields,'genre_2');end if;
  if nullif(btrim(current_movie.production_studio),'') is null and nullif(btrim(p_studio),'') is not null then fields:=array_append(fields,'production_studio');end if;
  update public.movies set production_studio=case when nullif(btrim(production_studio),'') is null and nullif(btrim(p_studio),'') is not null then btrim(p_studio) else production_studio end,release_year=coalesce(release_year,p_year),runtime_minutes=coalesce(runtime_minutes,p_runtime),genre_1=case when nullif(btrim(genre_1),'') is null and p_genre1 is not null then p_genre1 else genre_1 end,genre_2=case when nullif(btrim(genre_2),'') is null and lower(p_genre2) is distinct from lower(coalesce(nullif(btrim(genre_1),''),p_genre1)) then p_genre2 else genre_2 end,wikidata_id=p_qid,wikidata_checked_at=now(),wikidata_imported_fields=array(select distinct x from unnest(fields) x order by x) where id=p_target returning id into new_id;
 end if;
 return new_id;
end $$;
revoke all on function public.omh_admin_import_wikidata_with_studio(text,text,integer,integer,text,text,text,uuid) from public,anon;
grant execute on function public.omh_admin_import_wikidata_with_studio(text,text,integer,integer,text,text,text,uuid) to authenticated;

create function public.omh_admin_import_tmdb_with_studio(p_id integer,p_title text,p_year integer,p_runtime integer,p_genre1 text,p_genre2 text,p_poster text,p_studio text)
returns uuid language plpgsql security invoker set search_path='' as $$
declare new_id uuid;
begin
 if not exists(select 1 from public.omh_catalog_admins where user_id=(select auth.uid())) then raise exception 'Administrator required'; end if;
 if p_id is null or p_id<=0 or p_title is null or length(btrim(p_title)) not between 1 and 250 or p_year is null or p_year not between 1880 and extract(year from current_date)::int+10 or (p_runtime is not null and p_runtime not between 1 and 10000) or length(coalesce(p_genre1,''))>100 or length(coalesce(p_genre2,''))>100 or (p_poster is not null and p_poster !~ '^https://image[.]tmdb[.]org/t/p/w500/[A-Za-z0-9_.-]+$') then raise exception 'Invalid metadata'; end if;
 if length(coalesce(p_studio,''))>250 then raise exception 'Invalid studio';end if;
 perform pg_catalog.pg_advisory_xact_lock(773440192::bigint);
 if exists(select 1 from public.movies where tmdb_id=p_id or (lower(btrim(title))=lower(btrim(p_title)) and (release_year=p_year or release_year is null))) then raise exception 'Existing movie: review manually'; end if;
 insert into public.movies(production_studio,movie_id,tmdb_id,title,release_year,runtime_minutes,genre_1,genre_2,poster_url) values(nullif(btrim(p_studio),''),'OMH-'||gen_random_uuid()::text,p_id,btrim(p_title),p_year,p_runtime,p_genre1,p_genre2,p_poster) returning id into new_id;
 return new_id;
end $$;
revoke all on function public.omh_admin_import_tmdb_with_studio(integer,text,integer,integer,text,text,text,text) from public,anon;
grant execute on function public.omh_admin_import_tmdb_with_studio(integer,text,integer,integer,text,text,text,text) to authenticated;
commit;
