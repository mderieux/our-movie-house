-- Phase 1 test-account isolation extension. Staged: review and test on restored backup before production.
begin;
set local lock_timeout = '5s';
-- Reuse the existing deny-by-default test actor guard on the newly audited tables.
do $guard$
declare t text;
begin
  foreach t in array array['omh_classic_suggestions',
    'omh_direct_email_outbox',
    'omh_direct_email_preferences',
    'omh_direct_messages',
    'omh_dm_preferences',
    'omh_dm_settings',
    'omh_external_guest_credentials',
    'omh_external_invitation_delivery',
    'omh_external_invitation_suppressions',
    'omh_external_movie_night_guests',
    'omh_family_message_preferences',
    'omh_family_messages',
    'omh_family_nomination_votes',
    'omh_family_nominations',
    'omh_film_experiences',
    'omh_film_trivia',
    'omh_group_announcements',
    'omh_group_email_preferences',
    'omh_group_recommendations',
    'omh_handbook_snapshots',
    'omh_message_reports',
    'omh_movie_night_cohosts',
    'omh_photo_permission_queue',
    'omh_rating_sharing_preferences',
    'omh_star_treats',
    'omh_welcome_email_deliveries'] loop
    if to_regclass(format('public.%I',t)) is null then
      raise exception 'Missing audited table: %',t;
    end if;
    if not exists(select 1 from pg_catalog.pg_trigger g
      where g.tgrelid=to_regclass(format('public.%I',t)) and g.tgname='omh_guard_test_write' and not g.tgisinternal) then
      execute format('create trigger omh_guard_test_write before insert or update or delete on public.%I for each row execute function omh_private.guard_test_write()',t);
    end if;
  end loop;
end $guard$;
-- Separately prevent ordinary accounts and service-side jobs from targeting test identities.
-- Do not change real-member permissions or use user-editable metadata.
create or replace function omh_private.guard_test_recipient_v2()
returns trigger language plpgsql security definer set search_path='' as $recipient$
declare r jsonb:=to_jsonb(NEW); target uuid; field text;
begin
  if TG_TABLE_NAME in ('omh_direct_email_outbox','omh_welcome_email_deliveries') then
    if omh_private.is_test_account((r->>'user_id')::uuid) then
      if TG_OP='INSERT' then return null; end if;
      raise exception 'Test account email delivery disabled' using errcode='42501';
    end if;
  elsif TG_TABLE_NAME='omh_external_movie_night_guests' then
    if exists(select 1 from auth.users u join omh_private.test_accounts t on t.user_id=u.id
      where lower(btrim(u.email))=lower(btrim(r->>'email'))) then
      raise exception 'Test account cannot receive external invitations' using errcode='42501';
    end if;
    if omh_private.is_test_account((r->>'host_id')::uuid) then
      raise exception 'Test account cannot host external invitations' using errcode='42501';
    end if;
  else
    foreach field in array array['sender_id','recipient_id','user_id','reporter_id','reported_sender'] loop
      target := (r->>field)::uuid;
      if omh_private.is_test_account(target) then
        raise exception 'Test account cannot participate in shared activity' using errcode='42501';
      end if;
    end loop;
  end if;
  return NEW;
end $recipient$;
revoke all on function omh_private.guard_test_recipient_v2() from public,anon,authenticated;
do $targets$
declare t text;
begin
  foreach t in array array['omh_direct_email_outbox','omh_welcome_email_deliveries','omh_external_movie_night_guests','omh_direct_messages','omh_movie_night_cohosts','omh_message_reports'] loop
    if not exists(select 1 from pg_catalog.pg_trigger g where g.tgrelid=to_regclass(format('public.%I',t)) and g.tgname='omh_guard_test_recipient_v2' and not g.tgisinternal) then
      execute format('create trigger omh_guard_test_recipient_v2 before insert or update on public.%I for each row execute function omh_private.guard_test_recipient_v2()',t);
    end if;
  end loop;
end $targets$;
-- Fail the release if another public base table was introduced without actor isolation.
do $coverage$
declare missing text;
begin
  select string_agg(c.relname,', ' order by c.relname) into missing
    from pg_catalog.pg_class c join pg_catalog.pg_namespace n on n.oid=c.relnamespace
    where n.nspname='public' and c.relkind in ('r','p')
    and not exists(select 1 from pg_catalog.pg_trigger g
      where g.tgrelid=c.oid and g.tgname='omh_guard_test_write' and not g.tgisinternal
      and g.tgenabled in ('O','A') and g.tgfoid='omh_private.guard_test_write()'::regprocedure);
  if missing is not null then raise exception 'Test-account guard missing: %',missing; end if;
end $coverage$;
commit;
