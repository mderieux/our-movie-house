-- Apply after the Wikidata movie and people migrations.
begin;
alter table public.movies add column commons_image_credit jsonb;
alter table public.people add column commons_image_credit jsonb;
grant select(commons_image_credit) on public.movies,public.people to anon,authenticated;
grant update(commons_image_credit) on public.movies,public.people to authenticated;
-- Clear stale attribution if an administrator changes a URL outside the managed workflow.
create function public.omh_clear_stale_commons_credit() returns trigger language plpgsql security invoker set search_path='' as $$
declare current_url text;
begin
 current_url:=case when tg_table_name='movies' then to_jsonb(new)->>'poster_url' else to_jsonb(new)->>'photo_url' end;
 if new.commons_image_credit is not null and (new.commons_image_credit->>'url' is distinct from current_url) then new.commons_image_credit:=null;end if;
 return new;
end $$;
revoke all on function public.omh_clear_stale_commons_credit() from public,anon,authenticated;
create trigger omh_movies_commons_credit before update on public.movies for each row execute function public.omh_clear_stale_commons_credit();
create trigger omh_people_commons_credit before update on public.people for each row execute function public.omh_clear_stale_commons_credit();
create function public.omh_admin_approve_commons_image(p_kind text,p_target uuid,p_url text,p_source text,p_filename text,p_license text,p_license_url text,p_author text,p_notes text)
returns void language plpgsql security invoker set search_path='' as $$
declare credit jsonb; expected_license text; current_url text;
begin
 if not exists(select 1 from public.omh_catalog_admins where user_id=(select auth.uid())) then raise exception 'Administrator required';end if;
 expected_license:=case p_license when 'CC0' then 'https://creativecommons.org/publicdomain/zero/1.0/' when 'CC BY 3.0' then 'https://creativecommons.org/licenses/by/3.0/' when 'CC BY 4.0' then 'https://creativecommons.org/licenses/by/4.0/' when 'CC BY-SA 3.0' then 'https://creativecommons.org/licenses/by-sa/3.0/' when 'CC BY-SA 4.0' then 'https://creativecommons.org/licenses/by-sa/4.0/' end;
 if expected_license is null or p_license_url is distinct from expected_license or p_url is null or length(p_url)>2000 or p_url !~ '^https://upload[.]wikimedia[.]org/wikipedia/commons/[^?#[:space:]]+$' or p_source is null or length(p_source)>2000 or p_source !~ '^https://commons[.]wikimedia[.]org/wiki/File(%3A|:)[^?#[:space:]]+$' or p_filename is null or length(btrim(p_filename)) not between 1 and 255 or p_author is null or length(btrim(p_author)) not between 1 and 1000 or length(coalesce(p_notes,''))>1000 then raise exception 'Invalid image provenance';end if;
 credit:=jsonb_build_object('url',p_url,'source',p_source,'filename',p_filename,'license',p_license,'license_url',p_license_url,'author',btrim(p_author),'notes',coalesce(p_notes,''),'checked_at',now());
 if p_kind='movie' then
  select poster_url into strict current_url from public.movies where id=p_target for update;
  if nullif(btrim(current_url),'') is not null and current_url<>p_url then raise exception 'Existing poster is preserved';end if;
  update public.movies set poster_url=p_url,commons_image_credit=credit where id=p_target;
 elsif p_kind='person' then
  select photo_url into strict current_url from public.people where id=p_target for update;
  if nullif(btrim(current_url),'') is not null and current_url<>p_url then raise exception 'Existing photograph is preserved';end if;
  update public.people set photo_url=p_url,commons_image_credit=credit where id=p_target;
 else raise exception 'Invalid record kind';end if;
end $$;
revoke all on function public.omh_admin_approve_commons_image(text,uuid,text,text,text,text,text,text,text) from public,anon;
grant execute on function public.omh_admin_approve_commons_image(text,uuid,text,text,text,text,text,text,text) to authenticated;
create function public.omh_admin_remove_commons_image(p_kind text,p_target uuid)
returns void language plpgsql security invoker set search_path='' as $$
declare changed integer;
begin
 if not exists(select 1 from public.omh_catalog_admins where user_id=(select auth.uid())) then raise exception 'Administrator required';end if;
 if p_kind='movie' then update public.movies set poster_url=null,commons_image_credit=null where id=p_target and commons_image_credit->>'url'=poster_url;
 elsif p_kind='person' then update public.people set photo_url=null,commons_image_credit=null where id=p_target and commons_image_credit->>'url'=photo_url;
 else raise exception 'Invalid record kind';end if;
 get diagnostics changed=row_count;if changed<>1 then raise exception 'No managed image to remove';end if;
end $$;
revoke all on function public.omh_admin_remove_commons_image(text,uuid) from public,anon;
grant execute on function public.omh_admin_remove_commons_image(text,uuid) to authenticated;
commit;
