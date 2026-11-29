-- Apply with the external catalog management release.
begin;
create table public.omh_history_reviews(
 id uuid primary key default gen_random_uuid(),
 movie_id uuid references public.movies(id) on delete cascade,
 person_id uuid references public.people(id) on delete cascade,
 field_name text not null,
 reviewed_value jsonb not null,
 status text not null check(status in ('pending','verified','disputed')),
 source_url text check(source_url is null or (length(source_url)<=2000 and source_url ~ '^https://[^[:space:]]+$')),
 notes text not null check(length(btrim(notes)) between 1 and 2000),
 reviewed_at timestamptz not null default clock_timestamp(),
 check((movie_id is null)<>(person_id is null)),
 check(status<>'verified' or (source_url is not null and reviewed_value<>'null'::jsonb)),
 check((movie_id is not null and field_name in ('title','release_year','runtime_minutes','genre_1','genre_2','production_studio','mpaa_rating','film_type_color_b&w','synopsis','setting','major_themes','central_message','directors_intent','three_interesting_facts')) or (person_id is not null and field_name in ('name','birth_year','birth_date','death_year','death_date','biography')))
);
create index omh_history_movie_idx on public.omh_history_reviews(movie_id,field_name,reviewed_at desc,id desc);
create index omh_history_person_idx on public.omh_history_reviews(person_id,field_name,reviewed_at desc,id desc);
alter table public.omh_history_reviews enable row level security;
revoke all on public.omh_history_reviews from public,anon,authenticated;
grant select on public.omh_history_reviews to authenticated;
create policy history_admin_read on public.omh_history_reviews for select to authenticated using(exists(select 1 from public.omh_catalog_admins where user_id=(select auth.uid())));
-- The narrow private definer captures the actual current field and does not alter catalog records.
create function omh_private.record_history_review(p_kind text,p_target uuid,p_field text,p_status text,p_source text,p_notes text,p_expected jsonb)
returns uuid language plpgsql security definer set search_path='' as $$
declare v jsonb; result_id uuid;
begin
 if not exists(select 1 from public.omh_catalog_admins where user_id=(select auth.uid())) then raise exception 'Administrator required';end if;
 if p_kind='movie' and p_field in ('title','release_year','runtime_minutes','genre_1','genre_2','production_studio','mpaa_rating','film_type_color_b&w','synopsis','setting','major_themes','central_message','directors_intent','three_interesting_facts') then
  select to_jsonb(m)->p_field into strict v from public.movies m where id=p_target for share;
 elsif p_kind='person' and p_field in ('name','birth_year','birth_date','death_year','death_date','biography') then
  select to_jsonb(p)->p_field into strict v from public.people p where id=p_target for share;
 else raise exception 'Invalid field';end if;
 if v is distinct from coalesce(p_expected,'null'::jsonb) then raise exception 'Catalog value changed: review again';end if;
 if p_status='verified' and (v='null'::jsonb or v='""'::jsonb or (jsonb_typeof(v)='string' and btrim(v#>>'{}')='')) then raise exception 'Missing value cannot be verified';end if;
 insert into public.omh_history_reviews(movie_id,person_id,field_name,reviewed_value,status,source_url,notes) values(case when p_kind='movie' then p_target end,case when p_kind='person' then p_target end,p_field,v,p_status,nullif(btrim(p_source),''),btrim(p_notes)) returning id into result_id;
 return result_id;
end $$;
revoke all on function omh_private.record_history_review(text,uuid,text,text,text,text,jsonb) from public,anon,authenticated;
grant execute on function omh_private.record_history_review(text,uuid,text,text,text,text,jsonb) to authenticated;
create function public.omh_record_history_review(p_kind text,p_target uuid,p_field text,p_status text,p_source text,p_notes text,p_expected jsonb)
returns uuid language sql security invoker set search_path='' as $$select omh_private.record_history_review(p_kind,p_target,p_field,p_status,p_source,p_notes,p_expected);$$;
revoke all on function public.omh_record_history_review(text,uuid,text,text,text,text,jsonb) from public,anon,authenticated;
grant execute on function public.omh_record_history_review(text,uuid,text,text,text,text,jsonb) to authenticated;
create view public.omh_latest_history_reviews with(security_invoker=true) as
select r.id,r.movie_id,r.person_id,r.field_name,r.reviewed_value,r.status,r.source_url,r.notes,r.reviewed_at,
 case when r.movie_id is not null then m.title else p.name end as record_name,
 case when (case when r.movie_id is not null then to_jsonb(m)->r.field_name else to_jsonb(p)->r.field_name end) is distinct from r.reviewed_value then 'stale' else r.status end as current_status
from (select distinct on (movie_id,person_id,field_name) * from public.omh_history_reviews order by movie_id,person_id,field_name,reviewed_at desc,id desc) r
left join public.movies m on m.id=r.movie_id left join public.people p on p.id=r.person_id;
revoke all on public.omh_latest_history_reviews from public,anon,authenticated;
grant select on public.omh_latest_history_reviews to authenticated;
create trigger omh_log_catalog_change after insert on public.omh_history_reviews for each row execute function omh_private.log_catalog_change();
commit;
