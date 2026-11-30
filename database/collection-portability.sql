-- Exports and imports only use the caller's RLS-restricted collection.
create view public.omh_collection_export with (security_invoker=true) as
 select e.user_id,e.record_key,t.title,t.release_year,e.kind,e.format,e.edition,e.quantity,e.acquired_on,e.distributor,e.barcode,e.location,e.notes
 from public.omh_collection_editions e join public.omh_collection_titles t using(kind,film_id)
 where e.user_id=(select auth.uid());
revoke all on public.omh_collection_export from public,anon,authenticated;
grant select on public.omh_collection_export to authenticated;

create function public.omh_import_collection(p_rows jsonb,p_commit boolean default false) returns jsonb
language plpgsql security invoker set search_path='' as $$
declare
 r jsonb; line_no integer:=0; results jsonb:='[]'; seen jsonb:='[]'; sig jsonb;
 t text; yr integer; fmt text; ed text; qty integer; acquired date; dist text; code text; loc text; note text;
 m uuid; personal uuid; matches integer; status text; detail text; is_new boolean;
begin
 if auth.uid() is null then raise exception 'Sign in required'; end if;
 if p_rows is null or jsonb_typeof(p_rows)<>'array' or jsonb_array_length(p_rows) not between 1 and 500 or octet_length(p_rows::text)>1000000 then raise exception 'Import must contain 1–500 rows and be below 1 MB'; end if;
 if p_commit is true then perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('omh-import:'||auth.uid()::text,0)); end if;
 for r in select value from jsonb_array_elements(p_rows) loop
  line_no:=line_no+1;t:=null;yr:=null;fmt:=null;qty:=null;status:='invalid';detail:='Invalid row';m:=null;personal:=null;is_new:=false;
  begin
   t:=btrim(r->>'title');fmt:=btrim(r->>'format');
   if coalesce(t,'')='' or char_length(t)>200 or coalesce(r->>'year','') !~ '^[0-9]{4}$' or coalesce(r->>'quantity','') !~ '^[0-9]{1,4}$' then raise exception 'Title, year and whole-number quantity required';end if;
   yr:=(r->>'year')::integer;qty:=(r->>'quantity')::integer;
   ed:=nullif(btrim(r->>'edition'),'');dist:=nullif(btrim(r->>'distributor'),'');code:=nullif(btrim(r->>'barcode'),'');loc:=nullif(btrim(r->>'location'),'');note:=nullif(btrim(r->>'notes'),'');
   acquired:=null;if coalesce(r->>'acquired_on','')<>'' then if r->>'acquired_on' !~ '^\d{4}-\d{2}-\d{2}$' then raise exception 'Use YYYY-MM-DD for acquisition date';end if;acquired:=(r->>'acquired_on')::date;end if;
   if yr not between 1880 and 2100 or qty not between 1 and 1000 or fmt is null or fmt not in ('4K UHD','Blu-ray','DVD','Digital','VHS','LaserDisc','HD DVD','Betamax','Other') or char_length(ed)>200 or char_length(dist)>120 or char_length(loc)>120 or char_length(note)>2000 or (code is not null and code !~ '^[0-9]{8,14}$') then raise exception 'Check year, format, quantity or optional field lengths';end if;
   select count(*) into matches from public.movies where lower(btrim(title))=lower(t) and release_year=yr;
   select id into personal from public.omh_personal_films where user_id=auth.uid() and lower(btrim(title))=lower(t) and release_year=yr;
   if matches>1 or (matches=1 and personal is not null) then status:='ambiguous';detail:='Multiple title/year matches; resolve manually';
   else
    if matches=1 then select id into m from public.movies where lower(btrim(title))=lower(t) and release_year=yr;end if;
    sig:=jsonb_build_array(lower(t),yr,fmt,ed,qty,acquired,dist,code,loc,note);
    if seen @> jsonb_build_array(sig) or exists(select 1 from public.omh_collection_editions e where e.user_id=auth.uid() and ((m is not null and e.kind='catalog' and e.film_id=m) or (personal is not null and e.kind='personal' and e.film_id=personal)) and e.format=fmt and e.quantity=qty and e.edition is not distinct from ed and e.acquired_on is not distinct from acquired and e.distributor is not distinct from dist and e.barcode is not distinct from code and e.location is not distinct from loc and e.notes is not distinct from note) then
     status:='duplicate';detail:='Identical edition already recorded or repeated in file';
    else
     is_new:=m is null and personal is null;
     if p_commit is true then
      if is_new then insert into public.omh_personal_films(title,release_year) values(t,yr) returning id into personal;end if;
      insert into public.omh_owned_editions(movie_id,personal_film_id,format,edition,quantity,acquired_on,distributor,barcode,location,notes) values(m,personal,fmt,ed,qty,acquired,dist,code,loc,note);
      status:='imported';detail:=case when is_new then 'Private title and edition saved' else 'Edition saved' end;
     else status:='ready';detail:=case when is_new then 'New private title' when m is not null then 'Existing public catalog title' else 'Existing private title' end;end if;
     seen:=seen||jsonb_build_array(sig);
    end if;
   end if;
  exception when others then status:='invalid';detail:=case when sqlstate='P0001' then sqlerrm else 'Invalid date, field, or conflicting record; nothing saved for this row' end;
  end;
  results:=results||jsonb_build_array(jsonb_build_object('row',line_no,'title',left(coalesce(t,''),200),'year',yr,'format',left(coalesce(fmt,''),50),'quantity',qty,'status',status,'detail',detail));
 end loop;
 return results;
end $$;
revoke all on function public.omh_import_collection(jsonb,boolean) from public,anon,authenticated;
grant execute on function public.omh_import_collection(jsonb,boolean) to authenticated;
