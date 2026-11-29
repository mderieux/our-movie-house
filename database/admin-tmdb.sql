-- Apply after admin-catalog.sql and admin-import-featured.sql.
begin;
alter table public.movies add column tmdb_id integer check(tmdb_id>0);
create unique index movies_tmdb_id_unique on public.movies(tmdb_id) where tmdb_id is not null;
grant insert(tmdb_id) on public.movies to authenticated;
-- Same transaction lock as CSV importer. Never overwrite an existing record.
create function public.omh_admin_import_tmdb(p_id integer,p_title text,p_year integer,p_runtime integer,p_genre1 text,p_genre2 text,p_poster text)
returns uuid language plpgsql security invoker set search_path='' as $$
declare new_id uuid;
begin
 if not exists(select 1 from public.omh_catalog_admins where user_id=(select auth.uid())) then raise exception 'Administrator required'; end if;
 if p_id is null or p_id<=0 or p_title is null or length(btrim(p_title)) not between 1 and 250 or p_year is null or p_year not between 1880 and extract(year from current_date)::int+10 or (p_runtime is not null and p_runtime not between 1 and 10000) or length(coalesce(p_genre1,''))>100 or length(coalesce(p_genre2,''))>100 or (p_poster is not null and p_poster !~ '^https://image[.]tmdb[.]org/t/p/w500/[A-Za-z0-9_.-]+$') then raise exception 'Invalid metadata'; end if;
 perform pg_catalog.pg_advisory_xact_lock(773440192::bigint);
 if exists(select 1 from public.movies where tmdb_id=p_id or (lower(btrim(title))=lower(btrim(p_title)) and (release_year=p_year or release_year is null))) then raise exception 'Existing movie: review manually'; end if;
 insert into public.movies(movie_id,tmdb_id,title,release_year,runtime_minutes,genre_1,genre_2,poster_url) values('OMH-'||gen_random_uuid()::text,p_id,btrim(p_title),p_year,p_runtime,p_genre1,p_genre2,p_poster) returning id into new_id;
 return new_id;
end $$;
revoke all on function public.omh_admin_import_tmdb(integer,text,integer,integer,text,text,text) from public,anon;
grant execute on function public.omh_admin_import_tmdb(integer,text,integer,integer,text,text,text) to authenticated;
commit;
