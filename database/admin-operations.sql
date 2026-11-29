-- Apply only after the earlier admin migrations, in release order.
begin;
create schema if not exists omh_private;
revoke all on schema omh_private from public,anon,authenticated;

create table public.omh_admin_activity (
 id uuid primary key default gen_random_uuid(),
 actor_id uuid,
 entity_table text not null,
 entity_id text,
 operation text not null check(operation in ('INSERT','UPDATE','DELETE')),
 occurred_at timestamptz not null default now()
);
alter table public.omh_admin_activity enable row level security;
revoke all on public.omh_admin_activity from public,anon,authenticated;
grant select on public.omh_admin_activity to authenticated;
create policy admin_read_activity on public.omh_admin_activity for select to authenticated
 using(exists(select 1 from public.omh_catalog_admins where user_id=(select auth.uid())));
create index omh_admin_activity_time_idx on public.omh_admin_activity(occurred_at desc,id);

-- Trigger-only logging, no private row contents or credentials are retained.
create function omh_private.log_catalog_change() returns trigger
language plpgsql security definer set search_path='' as $$
declare target text;
begin
 if TG_OP='DELETE' then
  target:=coalesce(to_jsonb(OLD)->>'id',to_jsonb(OLD)->>'singleton');
 else
  target:=coalesce(to_jsonb(NEW)->>'id',to_jsonb(NEW)->>'singleton');
 end if;
 insert into public.omh_admin_activity(actor_id,entity_table,entity_id,operation)
 values(auth.uid(),TG_TABLE_NAME,target,TG_OP);
 if TG_OP='DELETE' then return OLD; end if;
 return NEW;
end $$;
revoke all on function omh_private.log_catalog_change() from public,anon,authenticated;
do $$ declare t text; begin
 foreach t in array array['movies','people','movie_cast','movie_credits','movie_awards','award_events','omh_featured_film'] loop
  execute format('create trigger omh_log_catalog_change after insert or update or delete on public.%I for each row execute function omh_private.log_catalog_change()',t);
 end loop;
end $$;

create table public.omh_site_settings (
 singleton boolean primary key default true check(singleton),
 announcement text check(char_length(announcement)<=300),
 announcement_enabled boolean not null default false
);
insert into public.omh_site_settings(singleton) values(true);
alter table public.omh_site_settings enable row level security;
revoke all on public.omh_site_settings from public,anon,authenticated;
grant select on public.omh_site_settings to anon,authenticated;
grant update(announcement,announcement_enabled) on public.omh_site_settings to authenticated;
create policy public_settings_read on public.omh_site_settings for select to anon,authenticated using(announcement_enabled);
create policy admin_settings_read on public.omh_site_settings for select to authenticated using(exists(select 1 from public.omh_catalog_admins where user_id=(select auth.uid())));
create policy admin_settings_update on public.omh_site_settings for update to authenticated
 using(exists(select 1 from public.omh_catalog_admins where user_id=(select auth.uid())))
 with check(exists(select 1 from public.omh_catalog_admins where user_id=(select auth.uid())));
create trigger omh_log_catalog_change after update on public.omh_site_settings for each row execute function omh_private.log_catalog_change();

-- Reports deliberately target public film pages only in this first version.
create table public.omh_catalog_reports (
 id uuid primary key default gen_random_uuid(),
 reporter_id uuid references auth.users(id) on delete set null default auth.uid(),
 movie_id uuid not null references public.movies(id) on delete cascade,
 category text not null check(category in ('Incorrect information','Image concern','Inappropriate content','Other')),
 description text not null check(char_length(btrim(description)) between 10 and 1000),
 status text not null default 'open' check(status in ('open','reviewing','resolved','dismissed')),
 created_at timestamptz not null default now()
);
alter table public.omh_catalog_reports enable row level security;
revoke all on public.omh_catalog_reports from public,anon,authenticated;
grant select on public.omh_catalog_reports to authenticated;
grant insert(movie_id,category,description) on public.omh_catalog_reports to authenticated;
grant update(status) on public.omh_catalog_reports to authenticated;
create policy reporter_read_own on public.omh_catalog_reports for select to authenticated using(reporter_id=(select auth.uid()));
create policy admin_read_reports on public.omh_catalog_reports for select to authenticated using(exists(select 1 from public.omh_catalog_admins where user_id=(select auth.uid())));
create policy member_submit_report on public.omh_catalog_reports for insert to authenticated with check(reporter_id=(select auth.uid()) and status='open');
create policy admin_review_report on public.omh_catalog_reports for update to authenticated using(exists(select 1 from public.omh_catalog_admins where user_id=(select auth.uid()))) with check(exists(select 1 from public.omh_catalog_admins where user_id=(select auth.uid())));
create index omh_catalog_reports_status_time_idx on public.omh_catalog_reports(status,created_at desc);
create trigger omh_log_catalog_change after update of status on public.omh_catalog_reports for each row execute function omh_private.log_catalog_change();
commit;
