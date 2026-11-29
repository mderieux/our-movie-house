alter table public.member_notifications drop constraint member_notifications_kind_check;
alter table public.member_notifications add constraint member_notifications_kind_check check(kind in ('friend_request','recommendation','movie_night','family_invitation','event_cancelled','friend_accepted','event_rsvp','family_friend_invitation','group_announcement','group_watchlist','group_membership','site_update','new_movie','streaming_alert','monthly_nominations','monthly_voting','monthly_closed'));
alter table public.member_email_preferences add column if not exists monthly_ballot_email boolean not null default false;
create table if not exists public.omh_monthly_email_outbox (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references public.profiles(id) on delete cascade,
 ballot_id uuid not null references public.omh_monthly_ballots(id) on delete cascade,
 phase text not null check(phase in ('nominations','voting','closed')),
 month date not null,
 created_at timestamptz not null default now(),
 state text not null default 'pending' check(state in ('pending','sent','skipped')),
 attempts integer not null default 0,
 lease_until timestamptz,
 next_attempt_at timestamptz not null default now(),
 sent_at timestamptz,
 unique(user_id,ballot_id,phase)
);
alter table public.omh_monthly_email_outbox enable row level security;
revoke all on public.omh_monthly_email_outbox from public,anon,authenticated;
grant select,update on public.omh_monthly_email_outbox to service_role;
create index if not exists omh_monthly_email_pending_idx on public.omh_monthly_email_outbox(next_attempt_at) where state='pending';
create or replace function omh_private.notify_monthly_phase() returns trigger language plpgsql security definer set search_path='' as $$
declare notification_kind text;
begin
 if tg_op='UPDATE' then if old.phase=new.phase then return new; end if; end if;
 notification_kind:=case new.phase when 'nominations' then 'monthly_nominations' when 'voting' then 'monthly_voting' when 'closed' then 'monthly_closed' end;
 if notification_kind is null then return new; end if;
 insert into public.member_notifications(user_id,kind,source_key) select p.id,notification_kind,new.id::text from public.profiles p on conflict(user_id,kind,source_key) do nothing;
 update public.omh_monthly_email_outbox set state='skipped',lease_until=null where ballot_id=new.id and phase<>new.phase and state='pending';
 insert into public.omh_monthly_email_outbox(user_id,ballot_id,phase,month)
 select p.user_id,new.id,new.phase,new.month from public.member_email_preferences p where p.monthly_ballot_email
 on conflict(user_id,ballot_id,phase) do nothing;
 return new;
end $$;
revoke all on function omh_private.notify_monthly_phase() from public,anon,authenticated;
drop trigger if exists omh_monthly_phase_notification on public.omh_monthly_ballots;
create trigger omh_monthly_phase_notification after insert or update of phase on public.omh_monthly_ballots for each row execute function omh_private.notify_monthly_phase();
create or replace function omh_private.monthly_command(p_action text,p_ballot uuid,p_movie uuid,p_month date) returns void language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid(); current_phase text;
begin
 if uid is null then raise exception 'Sign in required'; end if;
 if p_action='create' then
  if not exists(select 1 from public.omh_catalog_admins where user_id=uid) then raise exception 'Administrator required'; end if;
  if p_month is null or extract(day from p_month)<>1 then raise exception 'Invalid month'; end if;
  insert into public.omh_monthly_ballots(month) values(p_month);return;
 end if;
 select phase into strict current_phase from public.omh_monthly_ballots where id=p_ballot for update;
 if p_action in ('open','close','delete') then
  if not exists(select 1 from public.omh_catalog_admins where user_id=uid) then raise exception 'Administrator required'; end if;
  if p_action='delete' then
   if current_phase<>'nominations' or exists(select 1 from public.omh_monthly_candidates where ballot_id=p_ballot) or exists(select 1 from public.omh_monthly_votes where ballot_id=p_ballot) then raise exception 'Only empty nomination ballots may be deleted'; end if;
   delete from public.member_notifications where kind='monthly_nominations' and source_key=p_ballot::text;
   delete from public.omh_monthly_ballots where id=p_ballot;
  elsif p_action='open' and current_phase='nominations' then
   if (select count(*) from public.omh_monthly_candidates where ballot_id=p_ballot)<2 then raise exception 'At least two candidates required'; end if;
   update public.omh_monthly_ballots set phase='voting' where id=p_ballot;
  elsif p_action='close' and current_phase='voting' then update public.omh_monthly_ballots set phase='closed' where id=p_ballot;
  else raise exception 'Invalid phase transition'; end if;
 elsif p_action='nominate' and current_phase='nominations' then
  if (select count(*) from public.omh_monthly_candidates where ballot_id=p_ballot and nominated_by=uid)>=3 then raise exception 'Nomination limit reached'; end if;
  insert into public.omh_monthly_candidates(ballot_id,movie_id,nominated_by) values(p_ballot,p_movie,uid);
 elsif p_action='vote' and current_phase='voting' then
  insert into public.omh_monthly_votes(ballot_id,movie_id,voter_id) values(p_ballot,p_movie,uid) on conflict(ballot_id,voter_id) do update set movie_id=excluded.movie_id;
 else raise exception 'Action unavailable'; end if;
end $$;
revoke all on function omh_private.monthly_command(text,uuid,uuid,date) from public,anon;
grant execute on function omh_private.monthly_command(text,uuid,uuid,date) to authenticated;
create or replace function public.omh_claim_monthly_emails(p_limit integer default 20) returns setof public.omh_monthly_email_outbox language plpgsql security invoker set search_path='' as $$
begin
 update public.omh_monthly_email_outbox set state='skipped',lease_until=null where state='pending' and (created_at<now()-interval '7 days' or attempts>=6);
 return query with ready as (select id from public.omh_monthly_email_outbox where state='pending' and next_attempt_at<=now() and (lease_until is null or lease_until<now()) order by created_at,id limit greatest(1,least(coalesce(p_limit,20),50)) for update skip locked)
 update public.omh_monthly_email_outbox o set lease_until=now()+interval '5 minutes',attempts=o.attempts+1 from ready where o.id=ready.id returning o.*;
end $$;
revoke all on function public.omh_claim_monthly_emails(integer) from public,anon,authenticated;
grant execute on function public.omh_claim_monthly_emails(integer) to service_role;
