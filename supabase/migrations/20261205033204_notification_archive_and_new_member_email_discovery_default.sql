-- Personal notification archive; existing messages and discovery choices retained.
alter table public.member_notifications add column if not exists archived_at timestamptz;
grant select(archived_at),update(archived_at) on public.member_notifications to authenticated;
create index if not exists omh_notifications_active_idx on public.member_notifications(user_id,created_at desc,id desc) where archived_at is null;
alter table public.profiles alter column email_discoverable set default true;
