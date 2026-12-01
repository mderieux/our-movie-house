\set ON_ERROR_STOP on
\ir ../database/admin-wikidata-character-review.sql
\ir ../database/admin-movie-studio-import.sql
\ir ../database/admin-movie-trailers.sql
\ir ../database/admin-award-discovery.sql

-- Fail if any tested function exposes execution to anon or PUBLIC.
do $$ declare f regprocedure; begin
 for f in select oid::regprocedure from pg_proc where pronamespace='public'::regnamespace and proname in ('omh_admin_add_wikidata_credit_with_character','omh_admin_import_wikidata_with_studio','omh_admin_import_tmdb_with_studio','omh_admin_save_movie_trailer','omh_admin_save_discovered_award') loop
 if has_function_privilege('anon',f,'EXECUTE') or not has_function_privilege('authenticated',f,'EXECUTE') then raise exception 'Incorrect function grants: %',f;end if;
 end loop;
end $$;
set role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',false);
do $$ begin
 begin perform public.omh_admin_save_movie_trailer('00000000-0000-4000-8000-000000000010','fixture0001',null);raise exception 'Unprivileged trailer accepted'; exception when others then if sqlerrm<>'Administrator required' then raise;end if;end;
 begin perform public.omh_admin_import_tmdb_with_studio(987654320,'Unauthorized',1940,90,'Drama',null,null,null);raise exception 'Unprivileged import accepted'; exception when others then if sqlerrm<>'Administrator required' then raise;end if;end;
 begin perform public.omh_admin_import_wikidata_with_studio('Q987654323','Unauthorized',1940,90,'Drama',null,null,null);raise exception 'Unprivileged import accepted'; exception when others then if sqlerrm<>'Administrator required' then raise;end if;end;
 begin perform public.omh_admin_add_wikidata_credit_with_character('00000000-0000-4000-8000-000000000010','00000000-0000-4000-8000-000000000020','Q987654321','Q987654322','Performer','Fixture character');raise exception 'Unprivileged credit accepted'; exception when others then if sqlerrm<>'Administrator required' then raise;end if;end;
 begin perform public.omh_admin_save_discovered_award('00000000-0000-4000-8000-000000000010','00000000-0000-4000-8000-000000000030','Q987654321','Q987654324','Fixture award','Won',null,'https://example.invalid/evidence','Fixture');raise exception 'Unprivileged award accepted'; exception when others then if sqlerrm<>'Administrator required' then raise;end if;end;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',false);
do $$ declare film uuid:='00000000-0000-4000-8000-000000000010'; person uuid:='00000000-0000-4000-8000-000000000020'; event uuid:='00000000-0000-4000-8000-000000000030'; imported uuid; begin
 perform public.omh_admin_import_wikidata_with_studio('Q987654321','Fixture Film',1940,90,'Drama',null,'Fixture Studio',film);
 perform public.omh_admin_import_wikidata_with_studio('Q987654321','Fixture Film',1940,99,'Comedy',null,'Replacement Studio',film);
 if not exists(select 1 from public.movies where id=film and runtime_minutes=90 and genre_1='Drama' and production_studio='Fixture Studio') then raise exception 'Metadata overwrite or save failure';end if;
 imported:=public.omh_admin_import_tmdb_with_studio(987654320,'Another Fixture',1942,95,'Drama',null,null,'Second Studio');
 if not exists(select 1 from public.movies where id=imported and production_studio='Second Studio') then raise exception 'TMDB studio not saved';end if;
 begin perform public.omh_admin_import_tmdb_with_studio(987654320,'Another Fixture',1942,95,'Drama',null,null,null);raise exception 'Duplicate accepted';exception when others then if sqlerrm<>'Existing movie: review manually' then raise;end if;end;
 begin perform public.omh_admin_import_tmdb_with_studio(987654319,'Newer Fixture',1970,95,'Drama',null,null,null);raise exception 'Newer title accepted';exception when others then if sqlerrm<>'Publication cutoff' then raise;end if;end;
 perform public.omh_admin_add_wikidata_credit_with_character(film,person,'Q987654321','Q987654322','Performer','Fixture character');
 if not exists(select 1 from public.movie_cast where movie_id='fixture-film' and character_name='Fixture character') or not exists(select 1 from public.movie_credits where movie_id=film and character_name='Fixture character') then raise exception 'Character not saved in both credit tables';end if;
 begin perform public.omh_admin_add_wikidata_credit_with_character(film,person,'Q987654321','Q987654322','Performer','Replacement');raise exception 'Duplicate credit accepted';exception when others then if sqlerrm<>'Existing credit: review manually' then raise;end if;end;
 perform public.omh_admin_save_movie_trailer(film,'fixture0001',987654321);
 if not exists(select 1 from public.movies where id=film and trailer_url='https://www.youtube.com/watch?v=fixture0001' and trailer_source='TMDB' and trailer_reviewed_at is not null) then raise exception 'Trailer not saved';end if;
 begin perform public.omh_admin_save_movie_trailer(film,'fixture0002',null);raise exception 'Trailer replaced';exception when others then if sqlerrm<>'Movie mismatch or existing trailer' then raise;end if;end;
 perform public.omh_admin_save_discovered_award(film,event,'Q987654321','Q987654324','Fixture award','Won',null,'https://example.invalid/evidence','Fixture');
 if not exists(select 1 from public.movie_awards where movie_id=film and verification_status='pending') then raise exception 'Pending award not saved';end if;
 begin perform public.omh_admin_save_discovered_award(film,event,'Q987654321','Q987654324','fixture award','Nominated',null,'https://example.invalid/evidence','Fixture');raise exception 'Conflicting award accepted';exception when others then if sqlerrm<>'Existing or conflicting award' then raise;end if;end;
end $$;
reset role;
select 'Importer database fixture checks passed' as result;
