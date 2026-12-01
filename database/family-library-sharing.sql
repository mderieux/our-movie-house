-- STAGED ONLY. Apply after test-account-personal-workflows.sql and release approval.
-- No backfill: every member must explicitly consent for each family.
begin;
set local lock_timeout='5s';

create table private.omh_family_library_consent (
  membership_id uuid primary key references public.family_group_members(id) on delete cascade,
  shared_at timestamptz not null default now()
);
alter table private.omh_family_library_consent enable row level security;
revoke all on private.omh_family_library_consent from public,anon,authenticated;

-- Revoke consent if a membership is reassigned rather than deleted.
create function private.omh_clear_reassigned_library_consent()
returns trigger language plpgsql security definer set search_path='' as $$
begin
  if old.group_id is distinct from new.group_id or old.user_id is distinct from new.user_id then
    delete from private.omh_family_library_consent where membership_id=old.id;
  end if;
  return new;
end;
$$;
revoke all on function private.omh_clear_reassigned_library_consent() from public,anon,authenticated;
create trigger omh_clear_reassigned_library_consent
after update of group_id,user_id on public.family_group_members
for each row execute function private.omh_clear_reassigned_library_consent();

create function private.omh_family_library_sharing(p_group uuid,p_enabled boolean default null)
returns boolean language plpgsql security definer set search_path='' as $$
declare v_member uuid; v_user uuid:=auth.uid();
begin
  if v_user is null or omh_private.is_test_account(v_user) then
    raise exception 'Family library access denied' using errcode='42501';
  end if;
  select id into v_member from public.family_group_members
    where group_id=p_group and user_id=v_user for update;
  if not found then raise exception 'Family library access denied' using errcode='42501'; end if;
  if p_enabled is true then
    insert into private.omh_family_library_consent(membership_id) values(v_member)
      on conflict(membership_id) do nothing;
  elsif p_enabled is false then
    delete from private.omh_family_library_consent where membership_id=v_member;
  end if;
  return exists(select 1 from private.omh_family_library_consent where membership_id=v_member);
end;
$$;

create function private.omh_family_library_rows(
  p_group uuid,p_query text default '',p_format text default '',p_owner uuid default null,
  p_offset integer default 0,p_limit integer default 30,
 p_genre text default '',p_decade integer default null
)
returns table(owner_id uuid,owner_name text,kind text,film_id uuid,title text,
 release_year integer,format text,edition text,quantity integer)
language plpgsql stable security definer set search_path='' as $$
declare v_user uuid:=auth.uid(); v_query text:=lower(btrim(coalesce(p_query,'')));
begin
  if v_user is null or omh_private.is_test_account(v_user) or not exists(
    select 1 from public.family_group_members m where m.group_id=p_group and m.user_id=v_user
  ) then raise exception 'Family library access denied' using errcode='42501'; end if;
  if char_length(v_query)>200 or coalesce(p_offset,-1)<0 or coalesce(p_limit,0) not between 1 and 5001
     or char_length(coalesce(p_genre,''))>100
     or (p_decade is not null and (p_decade<1880 or p_decade>2100 or p_decade%10<>0))
     or coalesce(p_format,'') not in ('','4K UHD','Blu-ray','DVD','Digital','VHS','LaserDisc','HD DVD','Betamax','Other')
  then raise exception 'Invalid library filter' using errcode='22023'; end if;

  return query
  with shared as (
    select m.user_id,coalesce(nullif(btrim(p.display_name),''),'Family member') as member_name
    from public.family_group_members m
    join private.omh_family_library_consent c on c.membership_id=m.id
    join public.profiles p on p.id=m.user_id
    where m.group_id=p_group and not omh_private.is_test_account(m.user_id)
      and (p_owner is null or m.user_id=p_owner)
  ), inventory as (
    select s.user_id,s.member_name,e.kind,e.film_id,
      coalesce(m.title,f.title) as film_title,coalesce(m.release_year,f.release_year) as film_year,
      e.format,e.edition,e.quantity,e.record_key
    from shared s join public.omh_collection_editions e on e.user_id=s.user_id
    left join public.movies m on e.kind='catalog' and m.id=e.film_id
    left join public.omh_personal_films f on e.kind='personal' and f.id=e.film_id and f.user_id=s.user_id
    where coalesce(m.title,f.title) is not null
      and (coalesce(p_format,'')='' or e.format=p_format)
      and (coalesce(p_genre,'')='' or (e.kind='catalog' and (lower(btrim(m.genre_1))=lower(btrim(p_genre)) or lower(btrim(m.genre_2))=lower(btrim(p_genre)))))
      and (p_decade is null or coalesce(m.release_year,f.release_year) between p_decade and p_decade+9)
  )
  select i.user_id,i.member_name,i.kind,i.film_id,i.film_title,i.film_year,i.format,i.edition,i.quantity
  from inventory i
  where v_query='' or position(v_query in lower(concat_ws(' ',i.film_title,i.film_year)))>0
    or position(v_query in lower(i.member_name))>0
  order by lower(i.film_title),i.film_year nulls last,i.kind,i.film_id,i.user_id,i.record_key
  offset p_offset limit p_limit;
end;
$$;

-- Public API functions are invokers; privileged implementations remain in private.
create function public.omh_family_library_sharing(p_group uuid,p_enabled boolean default null)
returns boolean language sql security invoker set search_path='' as $$
 select private.omh_family_library_sharing(p_group,p_enabled);
$$;
create function public.omh_family_library_rows(
 p_group uuid,p_query text default '',p_format text default '',p_owner uuid default null,
 p_offset integer default 0,p_limit integer default 30,
 p_genre text default '',p_decade integer default null
)
returns table(owner_id uuid,owner_name text,kind text,film_id uuid,title text,
 release_year integer,format text,edition text,quantity integer)
language plpgsql stable security invoker set search_path='' as $$
begin
 if coalesce(p_limit,0) not between 1 and 101 then
   raise exception 'Invalid library page size' using errcode='22023';
 end if;
 return query select * from private.omh_family_library_rows(p_group,p_query,p_format,p_owner,p_offset,p_limit,p_genre,p_decade);
end;
$$;
revoke all on function private.omh_family_library_sharing(uuid,boolean),
 public.omh_family_library_sharing(uuid,boolean),
 private.omh_family_library_rows(uuid,text,text,uuid,integer,integer,text,integer),
 public.omh_family_library_rows(uuid,text,text,uuid,integer,integer,text,integer) from public,anon,authenticated;
grant execute on function private.omh_family_library_sharing(uuid,boolean),
 public.omh_family_library_sharing(uuid,boolean),
 private.omh_family_library_rows(uuid,text,text,uuid,integer,integer,text,integer),
 public.omh_family_library_rows(uuid,text,text,uuid,integer,integer,text,integer) to authenticated;
-- Aggregate after authorization and filtering, before pagination. Private title IDs remain distinct.
create function private.omh_family_library_titles(
  p_group uuid,p_query text default '',p_format text default '',p_owner uuid default null,
  p_offset integer default 0,p_limit integer default 30,
 p_exclude_self boolean default false,p_catalog_film uuid default null,
 p_genre text default '',p_decade integer default null
)
returns table(kind text,film_id uuid,title text,release_year integer,owner_count bigint,copy_count bigint,edition_count bigint,formats text[],holdings jsonb,total_titles bigint)
language plpgsql stable security definer set search_path='' as $$
declare v_user uuid:=auth.uid(); v_query text:=lower(btrim(coalesce(p_query,'')));
begin
  if v_user is null or omh_private.is_test_account(v_user) or not exists(
    select 1 from public.family_group_members m where m.group_id=p_group and m.user_id=v_user
  ) then raise exception 'Family library access denied' using errcode='42501'; end if;
  if char_length(v_query)>200 or coalesce(p_offset,-1)<0 or coalesce(p_limit,0) not between 1 and 101
     or char_length(coalesce(p_genre,''))>100
     or (p_decade is not null and (p_decade<1880 or p_decade>2100 or p_decade%10<>0))
     or coalesce(p_format,'') not in ('','4K UHD','Blu-ray','DVD','Digital','VHS','LaserDisc','HD DVD','Betamax','Other')
  then raise exception 'Invalid library filter' using errcode='22023'; end if;

  return query
  with shared as (
    select m.user_id,coalesce(nullif(btrim(p.display_name),''),'Family member') as member_name
    from public.family_group_members m
    join private.omh_family_library_consent c on c.membership_id=m.id
    join public.profiles p on p.id=m.user_id
    where m.group_id=p_group and not omh_private.is_test_account(m.user_id)
      and (p_owner is null or m.user_id=p_owner)
      and (not coalesce(p_exclude_self,false) or m.user_id<>v_user)
  ), inventory as (
    select s.user_id,s.member_name,e.kind,e.film_id,
      coalesce(m.title,f.title) as film_title,coalesce(m.release_year,f.release_year) as film_year,
      e.format,e.edition,e.quantity,e.record_key
    from shared s join public.omh_collection_editions e on e.user_id=s.user_id
    left join public.movies m on e.kind='catalog' and m.id=e.film_id
    left join public.omh_personal_films f on e.kind='personal' and f.id=e.film_id and f.user_id=s.user_id
    where coalesce(m.title,f.title) is not null
      and (coalesce(p_format,'')='' or e.format=p_format)
      and (coalesce(p_genre,'')='' or (e.kind='catalog' and (lower(btrim(m.genre_1))=lower(btrim(p_genre)) or lower(btrim(m.genre_2))=lower(btrim(p_genre)))))
      and (p_decade is null or coalesce(m.release_year,f.release_year) between p_decade and p_decade+9)
      and (p_catalog_film is null or (e.kind='catalog' and e.film_id=p_catalog_film))
  ),
  matching as (
    select i.* from inventory i
    where v_query='' or position(v_query in lower(concat_ws(' ',i.film_title,i.film_year)))>0
      or position(v_query in lower(i.member_name))>0
  ), titles as (
    select i.kind,i.film_id,i.film_title,i.film_year,
      count(distinct i.user_id) as owners,sum(i.quantity)::bigint as copies,count(*) as editions,
      array_agg(distinct i.format order by i.format) as film_formats,
      jsonb_agg(jsonb_build_object('owner_id',i.user_id,'owner_name',i.member_name,
        'format',i.format,'edition',i.edition,'quantity',i.quantity)
        order by lower(i.member_name),i.user_id,i.format,i.record_key) as film_holdings
    from matching i
    group by i.kind,i.film_id,i.film_title,i.film_year
  )
  select t.kind,t.film_id,t.film_title,t.film_year,t.owners,t.copies,t.editions,
    t.film_formats,t.film_holdings,count(*) over()
  from titles t
  order by lower(t.film_title),t.film_year nulls last,t.kind,t.film_id
  offset p_offset limit p_limit;
end;
$$;

create function public.omh_family_library_titles(
 p_group uuid,p_query text default '',p_format text default '',p_owner uuid default null,
 p_offset integer default 0,p_limit integer default 30,
 p_exclude_self boolean default false,p_catalog_film uuid default null,
 p_genre text default '',p_decade integer default null
)
returns table(kind text,film_id uuid,title text,release_year integer,owner_count bigint,copy_count bigint,edition_count bigint,formats text[],holdings jsonb,total_titles bigint)
language sql stable security invoker set search_path='' as $$
 select * from private.omh_family_library_titles(p_group,p_query,p_format,p_owner,p_offset,p_limit,p_exclude_self,p_catalog_film,p_genre,p_decade);
$$;
revoke all on function private.omh_family_library_titles(uuid,text,text,uuid,integer,integer,boolean,uuid,text,integer),
 public.omh_family_library_titles(uuid,text,text,uuid,integer,integer,boolean,uuid,text,integer) from public,anon,authenticated;
grant execute on function private.omh_family_library_titles(uuid,text,text,uuid,integer,integer,boolean,uuid,text,integer),
 public.omh_family_library_titles(uuid,text,text,uuid,integer,integer,boolean,uuid,text,integer) to authenticated;
-- Single statement snapshot: authorize and filter through the same edition projection.
-- A scalar JSON result avoids REST row truncation; oversized requests fail without a partial file.
create function public.omh_family_library_export(
 p_group uuid,p_query text default '',p_format text default '',p_owner uuid default null,
 p_genre text default '',p_decade integer default null
)
returns jsonb language sql stable security invoker set search_path='' as $$
 select jsonb_build_object('too_large',count(*)>5000,'rows',
   case when count(*)>5000 then '[]'::jsonb
   else coalesce(jsonb_agg(jsonb_build_object(
      'title',r.title,'release_year',r.release_year,'owner_name',r.owner_name,
      'format',r.format,'edition',r.edition,'quantity',r.quantity,'kind',r.kind
    ) order by r.ordinality),'[]'::jsonb) end)
 from private.omh_family_library_rows(p_group,p_query,p_format,p_owner,0,5001,p_genre,p_decade) with ordinality r;
$$;
revoke all on function public.omh_family_library_export(uuid,text,text,uuid,text,integer) from public,anon,authenticated;
grant execute on function public.omh_family_library_export(uuid,text,text,uuid,text,integer) to authenticated;
commit;
