-- Apply after admin-catalog.sql. No existing records are overwritten.
begin;
create table public.omh_featured_film (
 singleton boolean primary key default true check(singleton),
 movie_id uuid references public.movies(id) on delete set null
);
insert into public.omh_featured_film(singleton,movie_id) values(true,null);
alter table public.omh_featured_film enable row level security;
revoke all on public.omh_featured_film from public,anon,authenticated;
grant select on public.omh_featured_film to anon,authenticated;
grant update(movie_id) on public.omh_featured_film to authenticated;
create policy featured_public_read on public.omh_featured_film for select to anon,authenticated using(true);
create policy featured_admin_update on public.omh_featured_film for update to authenticated using(exists(select 1 from public.omh_catalog_admins where user_id=(select auth.uid()))) with check(exists(select 1 from public.omh_catalog_admins where user_id=(select auth.uid())));
-- Imports accept only new titles, never overwrite. Lock serializes concurrent imports.
create function public.omh_admin_import_movies(p_rows jsonb)
returns integer language plpgsql security invoker set search_path='' as $$
declare n integer;
begin
 if not exists(select 1 from public.omh_catalog_admins where user_id=(select auth.uid())) then raise exception 'Administrator required'; end if;
 if jsonb_typeof(p_rows) is distinct from 'array' then raise exception 'Invalid import'; end if;
 n:=jsonb_array_length(p_rows);
 if n not between 1 and 200 then raise exception 'Invalid batch size'; end if;
 perform pg_catalog.pg_advisory_xact_lock(773440192::bigint);
 if exists(select 1 from jsonb_to_recordset(p_rows) as r(title text,release_year integer,runtime_minutes integer,genre_1 text,genre_2 text) where title is null or char_length(btrim(title)) not between 1 and 250 or release_year is null or release_year not between 1880 and extract(year from current_date)::int+10 or (runtime_minutes is not null and runtime_minutes not between 1 and 10000) or char_length(coalesce(genre_1,''))>100 or char_length(coalesce(genre_2,''))>100) then raise exception 'Invalid film data'; end if;
 if exists(select 1 from jsonb_to_recordset(p_rows) as r(title text,release_year integer) group by lower(btrim(title)),release_year having count(*)>1) then raise exception 'Duplicate CSV title/year'; end if;
 if exists(select 1 from jsonb_to_recordset(p_rows) as r(title text,release_year integer) join public.movies m on lower(btrim(m.title))=lower(btrim(r.title)) and (m.release_year=r.release_year or m.release_year is null)) then raise exception 'Existing title: review manually'; end if;
 insert into public.movies(movie_id,title,release_year,runtime_minutes,genre_1,genre_2)
 select 'OMH-'||gen_random_uuid()::text,btrim(r.title),r.release_year,r.runtime_minutes,nullif(btrim(r.genre_1),''),nullif(btrim(r.genre_2),'') from jsonb_to_recordset(p_rows) as r(title text,release_year integer,runtime_minutes integer,genre_1 text,genre_2 text);
 return n;
end $$;
revoke all on function public.omh_admin_import_movies(jsonb) from public,anon;
grant execute on function public.omh_admin_import_movies(jsonb) to authenticated;
commit;
