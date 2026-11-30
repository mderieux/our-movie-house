-- Read-only administrator authorization regression checks.
-- Run as a privileged database operator in one transaction, never from the app.
-- All simulated JWT claims are transaction-local. No member data is changed.
begin read only;

do $$
begin
 if exists(select 1 from pg_tables where schemaname='public' and not rowsecurity) then
  raise exception 'Public table missing row-level security';
 end if;
 if not exists(select 1 from public.omh_catalog_admins) then
  raise exception 'No registered administrator available for positive control';
 end if;
 if exists(select 1 from public.omh_catalog_admins where user_id='00000000-0000-4000-8000-000000000001'::uuid) then
  raise exception 'Choose a different synthetic non-admin identifier';
 end if;
end $$;

set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-000000000001","role":"authenticated"}';
do $$
begin
 if auth.uid() is distinct from '00000000-0000-4000-8000-000000000001'::uuid then
  raise exception 'Synthetic identity not applied';
 end if;
 if exists(select 1 from public.omh_catalog_admins) then
  raise exception 'Non-admin sees administrator membership';
 end if;
 if exists(select 1 from public.omh_admin_activity) then
  raise exception 'Non-admin sees admin activity';
 end if;
 if exists(select 1 from public.omh_catalog_reports) then
  raise exception 'Non-admin sees unrelated reports';
 end if;
 if has_any_column_privilege(current_user,'public.omh_catalog_admins','INSERT')
 or has_any_column_privilege(current_user,'public.omh_catalog_admins','UPDATE')
 or has_table_privilege(current_user,'public.omh_catalog_admins','DELETE')
 or has_any_column_privilege(current_user,'public.omh_admin_activity','INSERT')
 or has_any_column_privilege(current_user,'public.omh_admin_activity','UPDATE')
 or has_table_privilege(current_user,'public.omh_admin_activity','DELETE') then
  raise exception 'Unexpected administrative write privileges';
 end if;
end $$;

reset role;
-- Do not output the real administrator UUID.
do $$
begin
 perform set_config('request.jwt.claims',(select json_build_object('sub',user_id,'role','authenticated')::text from public.omh_catalog_admins order by user_id limit 1),true);
end $$;
set local role authenticated;
do $$
begin
 if (select count(*) from public.omh_catalog_admins) <> 1 then
  raise exception 'Registered administrator cannot see own membership';
 end if;
end $$;

reset role;
select 'PASS: administrator authorization regression checks' as result;
rollback;
