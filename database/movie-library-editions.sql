-- Additive edition storage. The legacy table remains intact and readable through the combined view.
create table public.omh_owned_editions (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
 movie_id uuid references public.movies(id) on delete cascade,
 personal_film_id uuid,
 format text not null check(format in ('4K UHD','Blu-ray','DVD','Digital','VHS','LaserDisc','HD DVD','Betamax','Other')),
 edition text check(char_length(edition)<=200),
 quantity integer not null default 1 check(quantity between 1 and 1000),
 acquired_on date,
 distributor text check(char_length(distributor)<=120),
 barcode text check(barcode is null or barcode ~ '^[0-9]{8,14}$'),
 location text check(char_length(location)<=120),
 notes text check(char_length(notes)<=2000),
 created_at timestamptz not null default now(),
 check(num_nonnulls(movie_id,personal_film_id)=1),
 foreign key(user_id,personal_film_id) references public.omh_personal_films(user_id,id) on delete restrict
);
create index omh_owned_editions_user_movie on public.omh_owned_editions(user_id,movie_id);
create index omh_owned_editions_user_personal on public.omh_owned_editions(user_id,personal_film_id);
alter table public.omh_owned_editions enable row level security;
revoke all on public.omh_owned_editions from public,anon,authenticated;
grant select,delete on public.omh_owned_editions to authenticated;
grant insert(movie_id,personal_film_id,format,edition,quantity,acquired_on,distributor,barcode,location,notes),update(format,edition,quantity,acquired_on,distributor,barcode,location,notes) on public.omh_owned_editions to authenticated;
create policy editions_read on public.omh_owned_editions for select to authenticated using(user_id=(select auth.uid()));
create policy editions_insert on public.omh_owned_editions for insert to authenticated with check(user_id=(select auth.uid()));
create policy editions_update on public.omh_owned_editions for update to authenticated using(user_id=(select auth.uid())) with check(user_id=(select auth.uid()));
create policy editions_delete on public.omh_owned_editions for delete to authenticated using(user_id=(select auth.uid()));
create view public.omh_collection_editions with (security_invoker=true) as
 select user_id,'catalog'::text as kind,movie_id as film_id,'legacy:'||movie_id::text||':'||format as record_key,null::uuid as edition_id,format,edition,1 as quantity,acquired_on,null::text as distributor,null::text as barcode,null::text as location,null::text as notes,created_at from public.omh_owned_movies
 union all
 select user_id,case when movie_id is not null then 'catalog' else 'personal' end,coalesce(movie_id,personal_film_id),'edition:'||id::text,id,format,edition,quantity,acquired_on,distributor,barcode,location,notes,created_at from public.omh_owned_editions;
revoke all on public.omh_collection_editions from public,anon,authenticated;
grant select on public.omh_collection_editions to authenticated;
create view public.omh_collection_titles with (security_invoker=true) as
 with films as (
 select 'catalog'::text kind,id film_id,title,release_year from public.movies
 union all select 'personal',id,title,release_year from public.omh_personal_films where user_id=(select auth.uid())
 ), counts as (
 select kind,film_id,count(*)::integer edition_count,sum(quantity)::bigint copy_count,array_agg(distinct format order by format) formats from public.omh_collection_editions where user_id=(select auth.uid()) group by kind,film_id
 )
 select f.kind,f.film_id,f.title,f.release_year,f.title||' '||coalesce(f.release_year::text,'') as search_text,coalesce(c.edition_count,0) edition_count,coalesce(c.copy_count,0) copy_count,coalesce(c.formats,array[]::text[]) formats from films f left join counts c using(kind,film_id);
revoke all on public.omh_collection_titles from public,anon,authenticated;
grant select on public.omh_collection_titles to authenticated;
create function public.omh_collection_stats() returns table(films bigint,editions bigint,copies bigint,physical_copies bigint) language sql stable security invoker set search_path='' as $$
 select count(distinct (kind,film_id)),count(*),coalesce(sum(quantity),0),coalesce(sum(quantity) filter(where format<>'Digital' and format<>'Other'),0) from public.omh_collection_editions where user_id=(select auth.uid());
$$;
revoke all on function public.omh_collection_stats() from public,anon,authenticated;
grant execute on function public.omh_collection_stats() to authenticated;
