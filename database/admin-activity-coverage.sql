-- Apply after existing admin operations, community and publication migrations.
-- Adds metadata-only audit coverage; never copies private member contents or votes.
begin;
-- Bound the time spent waiting for production table locks.
set local lock_timeout = '5s';

create or replace function omh_private.log_catalog_change()
returns trigger language plpgsql security definer set search_path='' as $$
declare target text;
declare row_data jsonb;
begin
 if TG_OP='DELETE' then row_data:=to_jsonb(OLD); else row_data:=to_jsonb(NEW); end if;
 target:=coalesce(row_data->>'id',row_data->>'singleton');
 if TG_TABLE_NAME='omh_editorial_collection_items' then
  target:=concat(row_data->>'collection_id','/',row_data->>'movie_id');
 end if;
 insert into public.omh_admin_activity(actor_id,entity_table,entity_id,operation)
 values(auth.uid(),TG_TABLE_NAME,target,TG_OP);
 if TG_OP='DELETE' then return OLD; end if;
 return NEW;
end $$;
revoke all on function omh_private.log_catalog_change() from public,anon,authenticated;

-- Publication requests are submitted by members; log only administrative reviews.
drop trigger if exists omh_log_catalog_change on public.omh_publication_requests;
create trigger omh_log_catalog_change after update of status on public.omh_publication_requests
for each row when (old.status is distinct from new.status)
execute function omh_private.log_catalog_change();

drop trigger if exists omh_log_catalog_change on public.omh_catalog_publication_settings;
create trigger omh_log_catalog_change after update on public.omh_catalog_publication_settings
for each row when (old.cutoff_year is distinct from new.cutoff_year)
execute function omh_private.log_catalog_change();

drop trigger if exists omh_log_catalog_change on public.omh_editorial_collection_items;
create trigger omh_log_catalog_change after insert or delete on public.omh_editorial_collection_items
for each row execute function omh_private.log_catalog_change();

-- These are administrative definitions, never candidate nominations or member votes.
do $$ declare t text; begin
 foreach t in array array['omh_monthly_ballots','omh_polls','omh_poll_options'] loop
  execute format('drop trigger if exists omh_log_catalog_change on public.%I',t);
  execute format('create trigger omh_log_catalog_change after insert or update or delete on public.%I for each row execute function omh_private.log_catalog_change()',t);
 end loop;
end $$;

-- Support common activity filters without duplicating private data.
create index if not exists omh_admin_activity_area_time_idx on public.omh_admin_activity(entity_table,occurred_at desc,id);
commit;
