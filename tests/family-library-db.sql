\set ON_ERROR_STOP on
-- Disposable CI database. Model selected production constraints and use the actual existing edition view.
create schema auth;
create schema private;
create schema omh_private;
grant usage on schema auth,private,omh_private,public to authenticated,anon;
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
create table public.profiles(id uuid primary key,display_name text not null,bio text);
create table public.family_group_members(id uuid primary key,group_id uuid not null,user_id uuid not null references public.profiles(id),role text not null,unique(group_id,user_id));
create table public.movies(id uuid primary key,title text,release_year integer,genre_1 text,genre_2 text);
create table public.omh_personal_films(id uuid primary key,user_id uuid not null,title text,release_year integer);
create table public.omh_owned_movies(user_id uuid,movie_id uuid,format text,edition text,acquired_on date,created_at timestamptz default now(),primary key(user_id,movie_id,format));
create table public.omh_owned_editions(id uuid primary key default gen_random_uuid(),user_id uuid,movie_id uuid,personal_film_id uuid,format text,edition text,quantity integer,acquired_on date,distributor text,barcode text,location text,notes text,created_at timestamptz default now(),check(num_nonnulls(movie_id,personal_film_id)=1));
create table omh_private.test_accounts(user_id uuid primary key);
create function omh_private.is_test_account(p_user uuid) returns boolean language sql stable security definer set search_path='' as $$ select exists(select 1 from omh_private.test_accounts where user_id=p_user) $$;
grant select on public.movies,public.profiles,public.family_group_members to authenticated;
do $$ declare t text;begin foreach t in array array['omh_owned_movies','omh_owned_editions','omh_personal_films'] loop
 execute format('alter table public.%I enable row level security',t);
 execute format('grant select,insert,update,delete on public.%I to authenticated',t);
 execute format('create policy owner_only on public.%I for all to authenticated using(user_id=auth.uid()) with check(user_id=auth.uid())',t);
end loop;end $$;
create view public.omh_collection_editions with (security_invoker=true) as
 select user_id,'catalog'::text as kind,movie_id as film_id,'legacy:'||movie_id::text||':'||format as record_key,null::uuid as edition_id,format,edition,1 as quantity,acquired_on,null::text as distributor,null::text as barcode,null::text as location,null::text as notes,created_at from public.omh_owned_movies
 union all
 select user_id,case when movie_id is not null then 'catalog' else 'personal' end,coalesce(movie_id,personal_film_id),'edition:'||id::text,id,format,edition,quantity,acquired_on,distributor,barcode,location,notes,created_at from public.omh_owned_editions;
revoke all on public.omh_collection_editions from public,anon,authenticated;
grant select on public.omh_collection_editions to authenticated;

insert into public.profiles values ('00000000-0000-4000-8000-000000000001','Member 1','SECRET BIO'),('00000000-0000-4000-8000-000000000002','Member 2','SECRET BIO'),('00000000-0000-4000-8000-000000000003','Member 3','SECRET BIO'),('00000000-0000-4000-8000-000000000004','Member 4','SECRET BIO'),('00000000-0000-4000-8000-000000000005','Member 5','SECRET BIO'),('00000000-0000-4000-8000-000000000006','Member 6','SECRET BIO');
insert into public.family_group_members values ('20000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000001','owner'),('20000000-0000-4000-8000-000000000002','10000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000002','member'),('20000000-0000-4000-8000-000000000003','10000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000003','member'),('20000000-0000-4000-8000-000000000004','10000000-0000-4000-8000-000000000002','00000000-0000-4000-8000-000000000003','owner'),('20000000-0000-4000-8000-000000000005','10000000-0000-4000-8000-000000000002','00000000-0000-4000-8000-000000000004','member'),('20000000-0000-4000-8000-000000000006','10000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000005','member');
insert into omh_private.test_accounts values ('00000000-0000-4000-8000-000000000005');
insert into public.movies values ('30000000-0000-4000-8000-000000000001','Fixture Classic',1942,'Drama','Romance'),('30000000-0000-4000-8000-000000000002','Another Classic',1950,'Western',null);
insert into public.omh_personal_films values ('30000000-0000-4000-8000-000000000003','00000000-0000-4000-8000-000000000001','Later Fixture',2001),('30000000-0000-4000-8000-000000000004','00000000-0000-4000-8000-000000000002','Later Fixture',2001);
insert into public.omh_owned_movies(user_id,movie_id,format,edition) values ('00000000-0000-4000-8000-000000000001','30000000-0000-4000-8000-000000000001','DVD','Legacy');
insert into public.omh_owned_editions(user_id,movie_id,personal_film_id,format,edition,quantity,notes,barcode,location) values
 ('00000000-0000-4000-8000-000000000001','30000000-0000-4000-8000-000000000001',null,'Blu-ray','Restored',2,'SECRET NOTE','12345678','SECRET LOCATION'),
 ('00000000-0000-4000-8000-000000000002','30000000-0000-4000-8000-000000000001',null,'VHS','Original',1,null,null,null),
 ('00000000-0000-4000-8000-000000000001',null,'30000000-0000-4000-8000-000000000003','Digital','Private edition',1,null,null,null),
 ('00000000-0000-4000-8000-000000000002',null,'30000000-0000-4000-8000-000000000004','DVD','Private edition',1,null,null,null),
 ('00000000-0000-4000-8000-000000000003','30000000-0000-4000-8000-000000000002',null,'DVD','Unshared',3,null,null,null),
 ('00000000-0000-4000-8000-000000000004','30000000-0000-4000-8000-000000000002',null,'DVD','Other group',4,null,null,null),
 ('00000000-0000-4000-8000-000000000005','30000000-0000-4000-8000-000000000002',null,'DVD','Test',5,null,null,null);
\ir ../database/family-library-sharing.sql
do $$ begin if (not has_function_privilege('anon','public.omh_family_library_export(uuid,text,text,uuid,text,integer)','EXECUTE') and not has_table_privilege('authenticated','private.omh_family_library_consent','SELECT')) is not true then raise exception 'Unsafe grants'; end if; end $$;
reset role;
set role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',false);
do $$ begin if (not public.omh_family_library_sharing('10000000-0000-4000-8000-000000000001',null)) is not true then raise exception 'Default sharing enabled'; end if; end $$;
do $$ begin if ((select count(*) from public.omh_family_library_rows('10000000-0000-4000-8000-000000000001'))=0) is not true then raise exception 'Unshared rows leaked'; end if; end $$;
do $$ begin if (public.omh_family_library_sharing('10000000-0000-4000-8000-000000000001',true)) is not true then raise exception 'Owner opt-in failed'; end if; end $$;
reset role;
set role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',false);
do $$ begin if ((select count(*) from public.omh_family_library_rows('10000000-0000-4000-8000-000000000001'))=3) is not true then raise exception 'Owner shared editions not visible'; end if; end $$;
do $$ begin if (public.omh_family_library_sharing('10000000-0000-4000-8000-000000000001',true)) is not true then raise exception 'Second opt-in failed'; end if; end $$;
do $$ begin if ((select count(*) from public.omh_collection_editions where user_id='00000000-0000-4000-8000-000000000001')=0) is not true then raise exception 'Direct ownership leak'; end if; end $$;
do $$ begin begin perform (select membership_id from private.omh_family_library_consent limit 1); raise exception 'Unauthorized request succeeded'; exception when insufficient_privilege then null; end; end $$;
-- Shopping checks exclude the viewer before aggregation and match exact catalog identity.
do $$ begin if (exists(select 1 from public.omh_family_library_titles('10000000-0000-4000-8000-000000000001','', '', null,0,30,true,'30000000-0000-4000-8000-000000000001') where copy_count=3 and owner_count=1 and edition_count=2 and total_titles=1)) is not true then raise exception 'Shopping check includes own copies or wrong movie';end if;end $$;
do $$ begin if ((select count(*) from public.omh_family_library_titles('10000000-0000-4000-8000-000000000001','', '', null,0,30,true,'30000000-0000-4000-8000-000000000003'))=0) is not true then raise exception 'Private identity treated as public film';end if;end $$;
do $$ begin if ((select count(*) from public.omh_family_library_titles('10000000-0000-4000-8000-000000000001','', '', null,0,30,true))=2) is not true then raise exception 'Shopping check failed to exclude own private title';end if;end $$;
reset role;
set role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000003',false);
do $$ begin if ((select count(*) from public.omh_family_library_rows('10000000-0000-4000-8000-000000000001'))=5) is not true then raise exception 'Incorrect shared count'; end if; end $$;
do $$ begin if (exists(select 1 from public.omh_family_library_titles('10000000-0000-4000-8000-000000000001') where film_id='30000000-0000-4000-8000-000000000001' and copy_count=4 and owner_count=2 and edition_count=3 and cardinality(formats)=3 and jsonb_array_length(holdings)=3 and total_titles=3)) is not true then raise exception 'Incorrect aggregate'; end if; end $$;
do $$ begin if ((select count(*) from public.omh_family_library_titles('10000000-0000-4000-8000-000000000001', 'Later Fixture'))=2) is not true then raise exception 'Private identities merged'; end if; end $$;
-- Filter before aggregation and export, including the secondary genre.
do $$ begin if (exists(select 1 from public.omh_family_library_titles('10000000-0000-4000-8000-000000000001',p_genre=>'romance',p_decade=>1940) where copy_count=4 and total_titles=1)) is not true then raise exception 'Genre or decade aggregation failed';end if;end $$;
do $$ begin if ((select count(*) from public.omh_family_library_titles('10000000-0000-4000-8000-000000000001',p_decade=>2000))=2) is not true then raise exception 'Private release decade failed';end if;end $$;
do $$ begin if ((select count(*) from public.omh_family_library_titles('10000000-0000-4000-8000-000000000001',p_genre=>'Drama',p_decade=>2000))=0) is not true then raise exception 'Private title invented genre';end if;end $$;
do $$ begin if (jsonb_array_length(public.omh_family_library_export('10000000-0000-4000-8000-000000000001',p_genre=>'Drama',p_decade=>1940)->'rows')=3) is not true then raise exception 'Filtered CSV count mismatch';end if;end $$;
do $$ begin begin perform public.omh_family_library_export('10000000-0000-4000-8000-000000000001',p_decade=>1942);raise exception 'Invalid decade accepted';exception when invalid_parameter_value then null;end;end $$;
do $$ begin if ((select count(*) from public.omh_family_library_titles('10000000-0000-4000-8000-000000000001', '', 'DVD'))=2) is not true then raise exception 'Format filter wrong'; end if; end $$;
do $$ begin if ((select count(*) from public.omh_family_library_rows('10000000-0000-4000-8000-000000000001', '%_'))=0) is not true then raise exception 'Wildcard search not literal'; end if; end $$;
do $$ begin if ((select count(*) from public.omh_family_library_rows('10000000-0000-4000-8000-000000000001', '', '', '00000000-0000-4000-8000-000000000001'))=3) is not true then raise exception 'Owner filter wrong'; end if; end $$;
do $$ begin if (jsonb_array_length(public.omh_family_library_export('10000000-0000-4000-8000-000000000001')->'rows')=5 and (public.omh_family_library_export('10000000-0000-4000-8000-000000000001')->>'too_large')='false') is not true then raise exception 'Export mismatch'; end if; end $$;
do $$ begin if (position('SECRET' in public.omh_family_library_export('10000000-0000-4000-8000-000000000001')::text)=0 and position('12345678' in public.omh_family_library_export('10000000-0000-4000-8000-000000000001')::text)=0) is not true then raise exception 'Private fields exported'; end if; end $$;
do $$ begin if (jsonb_array_length(public.omh_family_library_export('10000000-0000-4000-8000-000000000001', 'Fixture Classic', 'Blu-ray')->'rows')=1) is not true then raise exception 'Filtered export mismatch'; end if; end $$;
do $$ begin if ((select count(*) from public.omh_family_library_rows('10000000-0000-4000-8000-000000000002'))=0) is not true then raise exception 'Overlapping family leak'; end if; end $$;
do $$ begin begin perform * from public.omh_family_library_rows('10000000-0000-4000-8000-000000000001', '', '', null, 0, 102); raise exception 'Oversize page allowed'; exception when invalid_parameter_value then null; end;end $$;
reset role;
set role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000004',false);
do $$ begin begin perform public.omh_family_library_export('10000000-0000-4000-8000-000000000001'); raise exception 'Unauthorized request succeeded'; exception when insufficient_privilege then null; end; end $$;
do $$ begin begin perform public.omh_family_library_sharing('10000000-0000-4000-8000-000000000001',true); raise exception 'Unauthorized request succeeded'; exception when insufficient_privilege then null; end; end $$;
do $$ begin if (public.omh_family_library_sharing('10000000-0000-4000-8000-000000000002',true)) is not true then raise exception 'Other group consent failed'; end if; end $$;
reset role;
set role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000005',false);
do $$ begin begin perform public.omh_family_library_export('10000000-0000-4000-8000-000000000001'); raise exception 'Unauthorized request succeeded'; exception when insufficient_privilege then null; end; end $$;
do $$ begin begin perform public.omh_family_library_sharing('10000000-0000-4000-8000-000000000001',true); raise exception 'Unauthorized request succeeded'; exception when insufficient_privilege then null; end; end $$;
reset role;
set role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',false);
do $$ begin if (not public.omh_family_library_sharing('10000000-0000-4000-8000-000000000001',false)) is not true then raise exception 'Revocation failed'; end if; end $$;
reset role;
set role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000003',false);
do $$ begin if (jsonb_array_length(public.omh_family_library_export('10000000-0000-4000-8000-000000000001')->'rows')=2) is not true then raise exception 'Revocation not reflected in export'; end if; end $$;
reset role;
delete from public.family_group_members where id='20000000-0000-4000-8000-000000000002';
insert into public.family_group_members values ('20000000-0000-4000-8000-000000000007','10000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000002','member');
reset role;
set role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',false);
do $$ begin if (not public.omh_family_library_sharing('10000000-0000-4000-8000-000000000001',null)) is not true then raise exception 'Consent restored after rejoining'; end if; end $$;
do $$ begin if ((select count(*) from public.omh_family_library_rows('10000000-0000-4000-8000-000000000001'))=0) is not true then raise exception 'Rejoin leaked old inventory'; end if; end $$;
do $$ begin if (public.omh_family_library_sharing('10000000-0000-4000-8000-000000000001',true)) is not true then raise exception 'Fresh consent failed'; end if; end $$;
reset role;
update public.family_group_members set group_id='10000000-0000-4000-8000-000000000002' where id='20000000-0000-4000-8000-000000000007';
reset role;
set role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',false);
do $$ begin if (not public.omh_family_library_sharing('10000000-0000-4000-8000-000000000002',null)) is not true then raise exception 'Reassignment retained consent'; end if; end $$;
do $$ begin begin perform public.omh_family_library_export('10000000-0000-4000-8000-000000000001'); raise exception 'Unauthorized request succeeded'; exception when insufficient_privilege then null; end; end $$;
do $$ begin if (public.omh_family_library_sharing('10000000-0000-4000-8000-000000000002',true)) is not true then raise exception 'New group opt-in failed'; end if; end $$;
reset role;
insert into public.omh_owned_editions(user_id,movie_id,format,quantity) select '00000000-0000-4000-8000-000000000004','30000000-0000-4000-8000-000000000002','DVD',1 from generate_series(1,5001);
reset role;
set role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000003',false);
do $$ begin if ((public.omh_family_library_export('10000000-0000-4000-8000-000000000002')->>'too_large')='true' and jsonb_array_length(public.omh_family_library_export('10000000-0000-4000-8000-000000000002')->'rows')=0) is not true then raise exception 'Oversized export not rejected'; end if; end $$;
reset role;
select 'Family library database regression passed' as result;
