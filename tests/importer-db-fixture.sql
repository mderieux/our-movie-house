\set ON_ERROR_STOP on
-- Run only in a fresh disposable PostgreSQL database. No real user records or credentials.
create role anon nologin;
create role authenticated nologin;
create schema auth;
create schema private;
grant usage on schema auth,public to anon,authenticated;
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
create table public.omh_catalog_admins(user_id uuid primary key);
insert into public.omh_catalog_admins values ('00000000-0000-4000-8000-000000000001');
grant select on public.omh_catalog_admins to authenticated;
alter table public.omh_catalog_admins enable row level security;
create policy own_admin on public.omh_catalog_admins for select to authenticated using(user_id=auth.uid());
create table public.movies(id uuid primary key default gen_random_uuid(),movie_id text unique not null,title text not null,release_year integer,runtime_minutes integer,genre_1 text,genre_2 text,production_studio text,poster_url text,wikidata_id text unique,tmdb_id integer unique,wikidata_checked_at timestamptz,wikidata_imported_fields text[],updated_at timestamptz default now(),publication_exception_reason text);
create table public.people(id uuid primary key,person_id text unique not null,wikidata_id text unique);
create table public.movie_cast(movie_id text references public.movies(movie_id),person_id text references public.people(person_id),credit_type text,role_importance text,character_name text);
create table public.movie_credits(movie_id uuid references public.movies(id),person_id uuid references public.people(id),credit_type text,role_importance text,character_name text);
create table public.omh_wikidata_credit_sources(movie_id uuid,person_id uuid,credit_role text,movie_qid text,person_qid text,primary key(movie_id,person_id,credit_role));
create table public.award_events(id uuid primary key,event_year integer not null);
create table public.movie_awards(movie_id uuid references public.movies(id),award_event_id uuid references public.award_events(id),category text,result text,recipient text,source_url text,verification_status text,verification_notes text);
do $$ declare t text; begin
 foreach t in array array['movies','people','movie_cast','movie_credits','omh_wikidata_credit_sources','award_events','movie_awards'] loop
 execute format('alter table public.%I enable row level security',t);
 execute format('grant select on public.%I to anon,authenticated',t);
 execute format('grant insert,update on public.%I to authenticated',t);
 execute format('create policy public_read on public.%I for select to anon,authenticated using(true)',t);
 execute format('create policy admin_write on public.%I for all to authenticated using(exists(select 1 from public.omh_catalog_admins where user_id=auth.uid())) with check(exists(select 1 from public.omh_catalog_admins where user_id=auth.uid()))',t);
 end loop;
end $$;
-- Fixture models the live publication cutoff trigger; no claim that all live schema is reproduced.
create function private.cutoff_fixture() returns trigger language plpgsql as $$ begin
 if new.release_year is null or (new.release_year>1969 and length(coalesce(btrim(new.publication_exception_reason),''))<10) then raise exception 'Publication cutoff'; end if; return new;
end $$;
create trigger cutoff_fixture before insert or update of release_year on public.movies for each row execute function private.cutoff_fixture();
insert into public.movies(id,movie_id,title,release_year,wikidata_id,tmdb_id) values('00000000-0000-4000-8000-000000000010','fixture-film','Fixture Film',1940,'Q987654321',987654321);
insert into public.people values('00000000-0000-4000-8000-000000000020','fixture-person','Q987654322');
insert into public.award_events values('00000000-0000-4000-8000-000000000030',1941);
