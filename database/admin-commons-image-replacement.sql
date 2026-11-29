-- Explicit admin image replacement and manual public-domain review.
create or replace function public.omh_admin_approve_commons_image_v2(p_kind text,p_target uuid,p_url text,p_source text,p_filename text,p_license text,p_license_url text,p_author text,p_notes text,p_replace boolean)
returns void language plpgsql security invoker set search_path='' as $$
declare credit jsonb; expected_license text; current_url text;
begin
 if not exists(select 1 from public.omh_catalog_admins where user_id=(select auth.uid())) then raise exception 'Administrator required';end if;
 expected_license:=case p_license when 'Public domain' then 'https://creativecommons.org/publicdomain/mark/1.0/' when 'CC0' then 'https://creativecommons.org/publicdomain/zero/1.0/' when 'CC BY 2.0' then 'https://creativecommons.org/licenses/by/2.0/' when 'CC BY-SA 2.0' then 'https://creativecommons.org/licenses/by-sa/2.0/' when 'CC BY 2.5' then 'https://creativecommons.org/licenses/by/2.5/' when 'CC BY-SA 2.5' then 'https://creativecommons.org/licenses/by-sa/2.5/' when 'CC BY 3.0' then 'https://creativecommons.org/licenses/by/3.0/' when 'CC BY 4.0' then 'https://creativecommons.org/licenses/by/4.0/' when 'CC BY-SA 3.0' then 'https://creativecommons.org/licenses/by-sa/3.0/' when 'CC BY-SA 4.0' then 'https://creativecommons.org/licenses/by-sa/4.0/' end;
 if (p_license='Public domain' and length(btrim(coalesce(p_notes,'')))=0) or expected_license is null or p_license_url is distinct from expected_license or p_url is null or length(p_url)>2000 or p_url !~ '^https://upload[.]wikimedia[.]org/wikipedia/commons/[^?#[:space:]]+$' or p_source is null or length(p_source)>2000 or p_source !~ '^https://commons[.]wikimedia[.]org/wiki/File(%3A|:)[^?#[:space:]]+$' or p_filename is null or length(btrim(p_filename)) not between 1 and 255 or p_author is null or length(btrim(p_author)) not between 1 and 1000 or length(coalesce(p_notes,''))>1000 then raise exception 'Invalid image provenance';end if;
 credit:=jsonb_build_object('url',p_url,'source',p_source,'filename',p_filename,'license',p_license,'license_url',p_license_url,'author',btrim(p_author),'notes',coalesce(p_notes,''),'checked_at',now());
 if p_kind='movie' then
  select poster_url into strict current_url from public.movies where id=p_target for update;
  if nullif(btrim(current_url),'') is not null and current_url<>p_url and p_replace is distinct from true then raise exception 'Existing poster is preserved';end if;
  update public.movies set poster_url=p_url,commons_image_credit=credit||jsonb_build_object('previous_photo_url',current_url) where id=p_target;
 elsif p_kind='person' then
  select photo_url into strict current_url from public.people where id=p_target for update;
  if nullif(btrim(current_url),'') is not null and current_url<>p_url and p_replace is distinct from true then raise exception 'Existing photograph is preserved';end if;
  update public.people set photo_url=p_url,commons_image_credit=credit||jsonb_build_object('previous_photo_url',current_url) where id=p_target;
 else raise exception 'Invalid record kind';end if;
end $$;
revoke all on function public.omh_admin_approve_commons_image_v2(text,uuid,text,text,text,text,text,text,text,boolean) from public,anon;
grant execute on function public.omh_admin_approve_commons_image_v2(text,uuid,text,text,text,text,text,text,text,boolean) to authenticated;
