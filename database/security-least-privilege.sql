-- Reviewed 2026-11-30. Apply only with verified recoverable backup and regression checks.
-- Application roles have no need to create triggers, foreign keys, or truncate tables.
begin;
set local lock_timeout='5s';
revoke truncate, trigger, references on all tables in schema public from anon,authenticated;
do $$ begin
 if exists(select 1 from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relkind in ('r','p') and (has_table_privilege('anon',c.oid,'TRUNCATE,TRIGGER,REFERENCES') or has_table_privilege('authenticated',c.oid,'TRUNCATE,TRIGGER,REFERENCES'))) then raise exception 'Unexpected inherited application role privilege remains'; end if;
end $$;
commit;
