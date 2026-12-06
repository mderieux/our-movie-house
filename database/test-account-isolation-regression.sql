-- Run only on a restored, email-disabled NON-PRODUCTION database.
-- psql -X -v ON_ERROR_STOP=1 -v isolated=1 -v tester_id=<uuid> -v control_id=<uuid> -f database/test-account-isolation-regression.sql
-- Both fixtures must be freshly created using the supported Auth admin workflow, with
-- @example.invalid emails, no existing data, and no admin privileges. Register only tester_id.
\if :{?isolated}
\else
  \echo 'Refusing to run without explicit isolated environment declaration.'
  \quit 1
\endif
\if :isolated
\else
  \quit 1
\endif
\set ON_ERROR_STOP on
begin;
set local statement_timeout='30s';
set local lock_timeout='5s';
select set_config('omh.regression_tester', :'tester_id', true);
select set_config('omh.regression_control', :'control_id', true);
do $preflight$
declare t uuid:=current_setting('omh.regression_tester')::uuid;
 c uuid:=current_setting('omh.regression_control')::uuid;
begin
 if t=c or (select count(*) from auth.users where id in (t,c) and email like '%@example.invalid')<>2
 or not omh_private.is_test_account(t) or omh_private.is_test_account(c)
 or exists(select 1 from public.omh_catalog_admins where user_id in (t,c))
 or (select count(*) from public.profiles where id in (t,c))<>2
 or exists(select 1 from public.ratings where user_id in (t,c))
 or exists(select 1 from public.watchlist_items where user_id in (t,c))
 then raise exception 'Fresh isolated fixture validation failed'; end if;
 if exists(select 1 from pg_catalog.pg_class k join pg_catalog.pg_namespace n on n.oid=k.relnamespace
 where n.nspname='public' and k.relkind in ('r','p') and not exists(select 1 from pg_catalog.pg_trigger g
 where g.tgrelid=k.oid and not g.tgisinternal and g.tgname='omh_guard_test_write' and g.tgenabled in ('O','A')
 and g.tgfoid='omh_private.guard_test_write()'::regprocedure and (g.tgtype::int & 31)=31))
 then raise exception 'Incomplete actor guard coverage'; end if;
 if (select count(*) from pg_catalog.pg_trigger g join pg_catalog.pg_class k on k.oid=g.tgrelid
 join pg_catalog.pg_namespace n on n.oid=k.relnamespace where n.nspname='public'
 and k.relname in ('omh_direct_email_outbox','omh_welcome_email_deliveries','omh_external_movie_night_guests','omh_direct_messages','omh_movie_night_cohosts','omh_message_reports')
 and g.tgname='omh_guard_test_recipient_v2' and not g.tgisinternal and g.tgenabled in ('O','A')
 and g.tgfoid='omh_private.guard_test_recipient_v2()'::regprocedure and (g.tgtype::int & 31)=23)<>6
 then raise exception 'Incomplete recipient guard coverage'; end if;
 if has_table_privilege('authenticated','omh_private.test_accounts','INSERT,UPDATE,DELETE')
 or has_function_privilege('anon','public.omh_reset_test_account()','EXECUTE')
 then raise exception 'Registry or reset grants unsafe'; end if;
end $preflight$;
create temporary table baseline_community on commit drop as select * from omh_private.community_rating_summary();
create temporary table baseline_real_ratings on commit drop as
 select * from public.ratings where user_id<>current_setting('omh.regression_tester')::uuid;
select set_config('request.jwt.claim.sub', current_setting('omh.regression_tester'), true);
select set_config('request.jwt.claims',jsonb_build_object('sub',current_setting('omh.regression_tester'),'role','authenticated')::text,true);
-- Privileged execution deliberately tests the trigger, not just direct table grants.
do $outbound$
declare t uuid:=current_setting('omh.regression_tester')::uuid; c uuid:=current_setting('omh.regression_control')::uuid;
begin
 if auth.uid() is distinct from t then raise exception 'Test JWT fixture not active'; end if;
 begin
 insert into public.omh_direct_messages(sender_id,recipient_id,body) values(t,c,'isolated regression');
 raise exception 'Tester sent direct message';
 exception when insufficient_privilege then null; end;
end $outbound$;
set local role authenticated;
do $personal$
declare t uuid:=auth.uid(); m uuid;
begin
 if not public.omh_is_test_account() then raise exception 'Test identity not recognized'; end if;
 select id into m from public.movies order by id limit 1;
 if m is null then raise exception 'Isolated copy must contain a catalog movie'; end if;
 insert into public.ratings(movie_id,user_id,score,story_score,performances_score,direction_visuals_score,dialogue_writing_score,themes_timelessness_score,overall_impression_score)
 values(m,t,8,8,8,8,8,8,8);
 insert into public.watchlist_items(user_id,movie_id) values(t,m);
 update public.profiles set profile_visibility='public',email_discoverable=true where id=t;
 if exists(select 1 from public.profiles where id=t and (profile_visibility<>'private' or email_discoverable))
 then raise exception 'Test profile visibility escaped guard'; end if;
end $personal$;
reset role;
do $aggregate$
begin
 if exists((select * from baseline_community except select * from omh_private.community_rating_summary())
 union all (select * from omh_private.community_rating_summary() except select * from baseline_community))
 then raise exception 'Community rating summary changed'; end if;
end $aggregate$;
select set_config('request.jwt.claim.sub', current_setting('omh.regression_control'), true);
select set_config('request.jwt.claims',jsonb_build_object('sub',current_setting('omh.regression_control'),'role','authenticated')::text,true);
do $inbound$
declare t uuid:=current_setting('omh.regression_tester')::uuid; c uuid:=auth.uid();
begin
 begin
 insert into public.omh_direct_messages(sender_id,recipient_id,body) values(c,t,'isolated regression');
 raise exception 'Ordinary member reached tester';
 exception when insufficient_privilege then null; end;
end $inbound$;
set local role authenticated;
do $ordinary$
declare t uuid:=current_setting('omh.regression_tester')::uuid;
begin
 if public.omh_is_test_account() then raise exception 'Control incorrectly marked tester'; end if;
 if exists(select 1 from public.ratings where user_id=t) or exists(select 1 from public.profiles where id=t)
 then raise exception 'Ordinary member sees tester data'; end if;
 begin
 perform public.omh_reset_test_account();
 raise exception 'Ordinary member reset unexpectedly allowed';
 exception when insufficient_privilege then null; end;
end $ordinary$;
reset role;
select set_config('request.jwt.claim.sub','',true);
select set_config('request.jwt.claims','{}',true);
do $email$
declare t uuid:=current_setting('omh.regression_tester')::uuid; n int;
begin
 insert into public.omh_welcome_email_deliveries(user_id) values(t);
 get diagnostics n=row_count;
 if n<>0 or exists(select 1 from public.omh_welcome_email_deliveries where user_id=t)
 then raise exception 'Tester welcome delivery not suppressed'; end if;
end $email$;
select set_config('request.jwt.claim.sub', current_setting('omh.regression_tester'), true);
select set_config('request.jwt.claims',jsonb_build_object('sub',current_setting('omh.regression_tester'),'role','authenticated')::text,true);
set local role authenticated;
select public.omh_reset_test_account();
reset role;
do $reset$
declare t uuid:=current_setting('omh.regression_tester')::uuid;
begin
 if exists(select 1 from public.ratings where user_id=t) or exists(select 1 from public.rating_history where user_id=t)
 or exists(select 1 from public.watchlist_items where user_id=t)
 or not exists(select 1 from auth.users where id=t)
 then raise exception 'Reset failed to clear personal records or retain identity'; end if;
 if exists((select * from baseline_real_ratings except select * from public.ratings where user_id<>t)
 union all (select * from public.ratings where user_id<>t except select * from baseline_real_ratings))
 then raise exception 'Other member ratings changed'; end if;
end $reset$;
rollback;
\echo 'PASS: coverage, registry grants, isolation, personal rating and watchlist, community totals, recipient block, email suppression, and reset; rolled back.'
