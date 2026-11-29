-- Direct in-site invitations, preserving existing seven-day token links.
begin;
alter table public.family_group_invitations add column declined_at timestamptz;
create index family_invitation_email_lookup on public.family_group_invitations(lower(invited_email),expires_at) where accepted_at is null and revoked_at is null;
create function omh_private.omh_send_family_invite(g uuid, email text)
returns uuid language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); recipient uuid; invite_id uuid; e text:=lower(btrim(email)); tok text;
begin
 if actor is null or e is null or length(e)>254 or e !~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$' then raise exception 'Enter a valid email address.';end if;
 perform 1 from public.family_groups where id=g for update;
 if not exists(select 1 from public.family_group_members where group_id=g and user_id=actor and role in ('owner','admin')) then raise exception 'Only a group owner or admin can invite members.';end if;
 select u.id into recipient from auth.users u join public.profiles p on p.id=u.id where lower(u.email)=e and u.email_confirmed_at is not null;
 if recipient is null then raise exception 'No confirmed member account found for that email.';end if;
 if exists(select 1 from public.family_group_members where group_id=g and user_id=recipient) then raise exception 'That person is already a member of this group.';end if;
 select id into invite_id from public.family_group_invitations where group_id=g and lower(invited_email)=e and accepted_at is null and revoked_at is null and expires_at>now() order by created_at desc limit 1;
 if invite_id is not null then
  insert into public.member_notifications(user_id,kind,source_key) values(recipient,'family_invitation',invite_id::text) on conflict(user_id,kind,source_key) do update set read_at=null;
  return invite_id;
 end if;
 tok:=replace(gen_random_uuid()::text,'-','')||replace(gen_random_uuid()::text,'-','')||replace(gen_random_uuid()::text,'-','')||replace(gen_random_uuid()::text,'-','');
 insert into public.family_group_invitations(group_id,invited_email,token_hash,invited_by,expires_at) values(g,e,encode(sha256(convert_to(tok,'UTF8')),'hex'),actor,now()+interval '7 days') returning id into invite_id;
 -- Existing insert trigger delivers the notification.
 return invite_id;
end $$;
create function omh_private.omh_pending_family_invites()
returns table(id uuid,group_name text,inviter_name text,expires_at timestamptz)
language sql stable security definer set search_path='' as $$
 select i.id,g.name,p.display_name,i.expires_at
 from public.family_group_invitations i join public.family_groups g on g.id=i.group_id join public.profiles p on p.id=i.invited_by
 join auth.users u on u.id=auth.uid() and u.email_confirmed_at is not null and lower(u.email)=lower(i.invited_email)
 where i.accepted_at is null and i.revoked_at is null and i.expires_at>now()
 order by i.created_at desc,i.id
$$;
create function omh_private.omh_respond_family_invite(invite uuid, response text)
returns uuid language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); e text; g uuid;
begin
 if actor is null or response is null or response not in ('accept','decline') then raise exception 'Invalid response.';end if;
 select lower(email) into e from auth.users where id=actor and email_confirmed_at is not null;
 select group_id into g from public.family_group_invitations where id=invite and lower(invited_email)=e;
 if g is null then raise exception 'Invitation unavailable.';end if;
 perform 1 from public.family_groups where id=g for update;
 if response='accept' then
  update public.family_group_invitations set accepted_at=now(),accepted_by=actor where id=invite and lower(invited_email)=e and accepted_at is null and revoked_at is null and expires_at>now();
  if not found then raise exception 'Invitation unavailable.';end if;
  insert into public.family_group_members(group_id,user_id,role) values(g,actor,'member') on conflict(group_id,user_id) do nothing;
 else
  update public.family_group_invitations set declined_at=now(),revoked_at=now() where id=invite and lower(invited_email)=e and accepted_at is null and revoked_at is null and expires_at>now();
  if not found then raise exception 'Invitation unavailable.';end if;
 end if;
 update public.member_notifications set read_at=coalesce(read_at,now()) where user_id=actor and kind='family_invitation' and source_key=invite::text;
 return g;
end $$;
create function omh_private.omh_delete_family_group(g uuid, confirmation text)
returns void language plpgsql security definer set search_path='' as $$
declare group_name text;
begin
 select name into group_name from public.family_groups where id=g for update;
 if auth.uid() is null or group_name is null or confirmation is distinct from group_name or not exists(select 1 from public.family_group_members where group_id=g and user_id=auth.uid() and role='owner') then raise exception 'Only the owner can delete a group after confirming its name.';end if;
 delete from public.member_notifications n using public.family_group_invitations i where i.group_id=g and n.kind='family_invitation' and n.source_key=i.id::text;
 delete from public.member_notifications n using public.family_friend_invitations i where i.group_id=g and n.kind='family_friend_invitation' and n.source_key=i.id::text;
 delete from public.family_groups where id=g;
end $$;
create function public.omh_send_family_invite(g uuid,email text) returns uuid language sql security invoker set search_path='' as $$select omh_private.omh_send_family_invite(g,email)$$;
create function public.omh_pending_family_invites() returns table(id uuid,group_name text,inviter_name text,expires_at timestamptz) language sql stable security invoker set search_path='' as $$select * from omh_private.omh_pending_family_invites()$$;
create function public.omh_respond_family_invite(invite uuid,response text) returns uuid language sql security invoker set search_path='' as $$select omh_private.omh_respond_family_invite(invite,response)$$;
create function public.omh_delete_family_group(g uuid,confirmation text) returns void language sql security invoker set search_path='' as $$select omh_private.omh_delete_family_group(g,confirmation)$$;
revoke all on function omh_private.omh_send_family_invite(uuid,text),omh_private.omh_pending_family_invites(),omh_private.omh_respond_family_invite(uuid,text),omh_private.omh_delete_family_group(uuid,text),public.omh_send_family_invite(uuid,text),public.omh_pending_family_invites(),public.omh_respond_family_invite(uuid,text),public.omh_delete_family_group(uuid,text) from public,anon,authenticated;
grant execute on function omh_private.omh_send_family_invite(uuid,text),omh_private.omh_pending_family_invites(),omh_private.omh_respond_family_invite(uuid,text),omh_private.omh_delete_family_group(uuid,text),public.omh_send_family_invite(uuid,text),public.omh_pending_family_invites(),public.omh_respond_family_invite(uuid,text),public.omh_delete_family_group(uuid,text) to authenticated;
commit;
