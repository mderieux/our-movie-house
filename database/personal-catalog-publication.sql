-- Separate private titles from published catalog. Existing movies and ownership stay untouched.
create table public.omh_catalog_publication_settings (
 singleton boolean primary key default true check(singleton),
 cutoff_year integer not null default 1969 check(cutoff_year between 1880 and 2100),
 updated_at timestamptz not null default now()
);
insert into public.omh_catalog_publication_settings(singleton,cutoff_year) values(true,1969);
alter table public.omh_catalog_publication_settings enable row level security;
revoke all on public.omh_catalog_publication_settings from public,anon,authenticated;
grant select on public.omh_catalog_publication_settings to authenticated;
grant update(cutoff_year,updated_at) on public.omh_catalog_publication_settings to authenticated;
create policy publication_settings_read on public.omh_catalog_publication_settings for select to authenticated using(true);
create policy publication_settings_admin_update on public.omh_catalog_publication_settings for update to authenticated
 using(exists(select 1 from public.omh_catalog_admins a where a.user_id=(select auth.uid())))
 with check(exists(select 1 from public.omh_catalog_admins a where a.user_id=(select auth.uid())));
alter table public.movies add column publication_exception_reason text check(publication_exception_reason is null or char_length(btrim(publication_exception_reason)) between 10 and 1000);
grant insert(publication_exception_reason),update(publication_exception_reason) on public.movies to authenticated;
create function private.omh_guard_publication_cutoff() returns trigger language plpgsql security invoker set search_path='' as $$
declare cutoff integer;
begin
 if tg_op='UPDATE' then
  if new.release_year is not distinct from old.release_year and new.publication_exception_reason is not distinct from old.publication_exception_reason then return new; end if;
 end if;
 select cutoff_year into cutoff from public.omh_catalog_publication_settings where singleton=true;
 if cutoff is null then raise exception 'Catalog publication settings unavailable'; end if;
 if new.release_year is null or new.release_year not between 1880 and 2100 then raise exception 'A verified original release year is required to publish a movie'; end if;
 if new.release_year>cutoff and coalesce(char_length(btrim(new.publication_exception_reason)),0)<10 then
  raise exception 'Newer titles require explicit administrator exception approval and a reason';
 end if;
 return new;
end $$;
revoke all on function private.omh_guard_publication_cutoff() from public,anon,authenticated;
create trigger omh_guard_publication_cutoff before insert or update of release_year,publication_exception_reason on public.movies for each row execute function private.omh_guard_publication_cutoff();

create table public.omh_personal_films (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
 title text not null check(char_length(btrim(title)) between 1 and 200),
 release_year integer not null check(release_year between 1880 and 2100),
 created_at timestamptz not null default now(),
 unique(user_id,id)
);
create unique index omh_personal_films_identity on public.omh_personal_films(user_id,lower(btrim(title)),release_year);
alter table public.omh_personal_films enable row level security;
revoke all on public.omh_personal_films from public,anon,authenticated;
grant select,delete on public.omh_personal_films to authenticated;
grant insert(title,release_year),update(title,release_year) on public.omh_personal_films to authenticated;
create policy personal_films_read on public.omh_personal_films for select to authenticated using(user_id=(select auth.uid()));
create policy personal_films_insert on public.omh_personal_films for insert to authenticated with check(user_id=(select auth.uid()));
create policy personal_films_update on public.omh_personal_films for update to authenticated using(user_id=(select auth.uid())) with check(user_id=(select auth.uid()));
create policy personal_films_delete on public.omh_personal_films for delete to authenticated using(user_id=(select auth.uid()));

-- Requests are explicit submissions, not a window into someone's collection.
create table public.omh_publication_requests (
 id uuid primary key default gen_random_uuid(),
 requester_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
 title text not null check(char_length(btrim(title)) between 1 and 200),
 release_year integer not null check(release_year between 1880 and 2100),
 status text not null default 'pending' check(status in ('pending','approved','declined')),
 approved_movie_id uuid references public.movies(id) on delete set null,
 source_url text check(source_url is null or char_length(source_url)<=1000),
 review_note text check(review_note is null or char_length(review_note)<=1000),
 reviewed_by uuid references public.omh_catalog_admins(user_id) on delete set null,
 reviewed_at timestamptz,
 created_at timestamptz not null default now()
);
create unique index omh_publication_one_pending on public.omh_publication_requests(requester_id,lower(btrim(title)),release_year) where status='pending';
create index omh_publication_queue on public.omh_publication_requests(status,created_at,id);
alter table public.omh_publication_requests enable row level security;
revoke all on public.omh_publication_requests from public,anon,authenticated;
grant select on public.omh_publication_requests to authenticated;
grant insert(title,release_year) on public.omh_publication_requests to authenticated;
grant update(status,approved_movie_id,source_url,review_note,reviewed_by,reviewed_at) on public.omh_publication_requests to authenticated;
create policy publication_request_read on public.omh_publication_requests for select to authenticated using(requester_id=(select auth.uid()) or exists(select 1 from public.omh_catalog_admins a where a.user_id=(select auth.uid())));
create policy publication_request_insert on public.omh_publication_requests for insert to authenticated with check(requester_id=(select auth.uid()) and status='pending' and approved_movie_id is null and reviewed_at is null);
create policy publication_request_admin_review on public.omh_publication_requests for update to authenticated
 using(status='pending' and exists(select 1 from public.omh_catalog_admins a where a.user_id=(select auth.uid())))
 with check(status in ('approved','declined') and reviewed_by=(select auth.uid()) and reviewed_at is not null and exists(select 1 from public.omh_catalog_admins a where a.user_id=(select auth.uid())));

create function public.omh_review_publication(p_request uuid,p_decision text,p_source text,p_note text,p_synopsis text,p_exception text) returns uuid language plpgsql security invoker set search_path='' as $$
declare req public.omh_publication_requests%rowtype; movie uuid; matches integer; cutoff integer;
begin
 if auth.uid() is null or not exists(select 1 from public.omh_catalog_admins where user_id=auth.uid()) then raise exception 'Administrator required'; end if;
 if p_decision not in ('link','publish','decline') then raise exception 'Invalid decision'; end if;
 select * into req from public.omh_publication_requests where id=p_request and status='pending' for update;
 if not found then raise exception 'Pending request unavailable'; end if;
 if p_decision='decline' then
  if char_length(btrim(coalesce(p_note,''))) not between 1 and 1000 then raise exception 'Review note required'; end if;
 else
  if coalesce(p_source,'') !~ '^https://[^[:space:]]+$' or char_length(p_source)>1000 then raise exception 'HTTPS verification source required'; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(lower(btrim(req.title))||':'||req.release_year::text,0));
  select count(*) into matches from public.movies where lower(btrim(title))=lower(btrim(req.title)) and release_year=req.release_year;
  if p_decision='link' then
   if matches<>1 then raise exception 'Exactly one matching public movie required'; end if;
   select id into movie from public.movies where lower(btrim(title))=lower(btrim(req.title)) and release_year=req.release_year;
  else
   if matches<>0 then raise exception 'Matching public movie exists; link or resolve duplicate instead'; end if;
   if char_length(btrim(coalesce(p_synopsis,''))) not between 40 and 5000 then raise exception 'Curated synopsis of 40–5000 characters required'; end if;
   select cutoff_year into cutoff from public.omh_catalog_publication_settings where singleton=true for share;
   if req.release_year>cutoff and char_length(btrim(coalesce(p_exception,''))) not between 10 and 1000 then raise exception 'Newer film requires an explicit exception reason'; end if;
   insert into public.movies(movie_id,title,release_year,synopsis,publication_exception_reason)
    values('OMH-'||gen_random_uuid()::text,btrim(req.title),req.release_year,btrim(p_synopsis),case when req.release_year>cutoff then btrim(p_exception) else null end)
    returning id into movie;
  end if;
 end if;
 update public.omh_publication_requests set status=case when p_decision='decline' then 'declined' else 'approved' end,
 approved_movie_id=movie, source_url=case when p_decision='decline' then null else p_source end,review_note=nullif(btrim(coalesce(p_note,'')),''),
 reviewed_by=auth.uid(),reviewed_at=now() where id=req.id;
 return movie;
end $$;
revoke all on function public.omh_review_publication(uuid,text,text,text,text,text) from public,anon,authenticated;
grant execute on function public.omh_review_publication(uuid,text,text,text,text,text) to authenticated;
