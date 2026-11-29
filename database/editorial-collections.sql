-- Staged for cinema discovery release. No collections are published automatically.
begin;
create table public.omh_editorial_collections (
 id uuid primary key default gen_random_uuid(),
 name text not null check(char_length(btrim(name)) between 1 and 100),
 description text check(char_length(description)<=1000),
 season text not null default 'Any time' check(season in ('Any time','Winter','Spring','Summer','Fall','Christmas','Halloween')),
 published boolean not null default false,
 created_at timestamptz not null default now()
);
create table public.omh_editorial_collection_items (
 collection_id uuid not null references public.omh_editorial_collections(id) on delete cascade,
 movie_id uuid not null references public.movies(id) on delete cascade,
 added_at timestamptz not null default now(),
 primary key(collection_id,movie_id)
);
alter table public.omh_editorial_collections enable row level security;
alter table public.omh_editorial_collection_items enable row level security;
revoke all on public.omh_editorial_collections,public.omh_editorial_collection_items from public,anon,authenticated;
grant select on public.omh_editorial_collections,public.omh_editorial_collection_items to anon,authenticated;
grant insert(name,description,season),update(name,description,season,published) on public.omh_editorial_collections to authenticated;
grant insert(collection_id,movie_id),delete on public.omh_editorial_collection_items to authenticated;
create policy collections_public_read on public.omh_editorial_collections for select to anon,authenticated using(published);
create policy collections_admin_read on public.omh_editorial_collections for select to authenticated using(exists(select 1 from public.omh_catalog_admins where user_id=(select auth.uid())));
create policy collections_admin_insert on public.omh_editorial_collections for insert to authenticated with check(not published and exists(select 1 from public.omh_catalog_admins where user_id=(select auth.uid())));
create policy collections_admin_update on public.omh_editorial_collections for update to authenticated using(exists(select 1 from public.omh_catalog_admins where user_id=(select auth.uid()))) with check(exists(select 1 from public.omh_catalog_admins where user_id=(select auth.uid())));
create policy collection_items_public_read on public.omh_editorial_collection_items for select to anon,authenticated using(exists(select 1 from public.omh_editorial_collections c where c.id=collection_id and c.published));
create policy collection_items_admin_read on public.omh_editorial_collection_items for select to authenticated using(exists(select 1 from public.omh_catalog_admins where user_id=(select auth.uid())));
create policy collection_items_admin_insert on public.omh_editorial_collection_items for insert to authenticated with check(exists(select 1 from public.omh_catalog_admins where user_id=(select auth.uid())));
create policy collection_items_admin_delete on public.omh_editorial_collection_items for delete to authenticated using(exists(select 1 from public.omh_catalog_admins where user_id=(select auth.uid())));
create trigger omh_log_catalog_change after insert or update on public.omh_editorial_collections for each row execute function omh_private.log_catalog_change();
commit;
