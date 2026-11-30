-- Append to test-account-personal-workflows.sql instead of its final COMMIT; never execute standalone.

insert into auth.users(id,created_at,updated_at) values('00000000-0000-4000-8000-000000000002',now(),now());
insert into public.profiles(id,display_name) values('00000000-0000-4000-8000-000000000002','Rollback fixture');
insert into omh_private.test_accounts(user_id) values('00000000-0000-4000-8000-000000000002');
create temp table omh_test_summary_before as select * from omh_private.community_rating_summary();
set local role authenticated;
set local request.jwt.claims='{"sub":"00000000-0000-4000-8000-000000000001","role":"authenticated"}';
do $$ begin
 if public.omh_is_test_account() then raise exception 'Ordinary member identified as test'; end if;
 begin perform public.omh_reset_test_account(); raise exception 'Ordinary member reset unexpectedly allowed';
 exception when insufficient_privilege then null; end;
end $$;
set local request.jwt.claims='{"sub":"00000000-0000-4000-8000-000000000002","role":"authenticated"}';
do $$ declare m uuid; begin
 if not public.omh_is_test_account() then raise exception 'Fixture not identified'; end if;
 select id into strict m from public.movies order by id limit 1;
 insert into public.ratings(movie_id,user_id,score,story_score,performances_score,direction_visuals_score,dialogue_writing_score,themes_timelessness_score,overall_impression_score,would_watch_again)
 values(m,auth.uid(),9,9,9,9,9,9,9,true);
 update public.ratings set story_score=8 where user_id=auth.uid() and movie_id=m;
 if not exists(select 1 from public.rating_history where user_id=auth.uid()) then raise exception 'Test rating history missing'; end if;
 insert into public.watchlist_items(user_id,movie_id) values(auth.uid(),m);
 if not exists(select 1 from public.watchlist_items where user_id=auth.uid()) then raise exception 'Test watchlist missing'; end if;
end $$;
reset role;
do $$ begin
 if exists((select * from omh_test_summary_before except select * from omh_private.community_rating_summary()) union all (select * from omh_private.community_rating_summary() except select * from omh_test_summary_before)) then raise exception 'Community rating summary changed'; end if;
 begin insert into public.omh_polls(question) values('Rollback fixture'); raise exception 'Shared write unexpectedly allowed'; exception when insufficient_privilege then null; end;
end $$;
set local role authenticated;
set local request.jwt.claims='{"sub":"00000000-0000-4000-8000-000000000001","role":"authenticated"}';
do $$ begin
 if exists(select 1 from public.profiles where id='00000000-0000-4000-8000-000000000002') then raise exception 'Fixture profile visible'; end if;
 if exists(select 1 from public.ratings where user_id='00000000-0000-4000-8000-000000000002') then raise exception 'Fixture rating visible'; end if;
end $$;
set local request.jwt.claims='{"sub":"00000000-0000-4000-8000-000000000002","role":"authenticated"}';
select public.omh_reset_test_account();
do $$ begin
 if exists(select 1 from public.ratings where user_id=auth.uid()) or exists(select 1 from public.rating_history where user_id=auth.uid()) or exists(select 1 from public.watchlist_items where user_id=auth.uid()) then raise exception 'Reset left personal data'; end if;
 if not public.omh_is_test_account() then raise exception 'Reset lost registration'; end if;
end $$;
reset role;
select 'PASS: identity, ratings, history, watchlist, aggregate isolation, shared write guard and self-reset' as result;

update auth.users set raw_user_meta_data='{"omh_hidden_features_v1":["community"],"unrelated_fixture":"preserve"}'::jsonb where id='00000000-0000-4000-8000-000000000002';
set local role authenticated;
set local request.jwt.claims='{"sub":"00000000-0000-4000-8000-000000000002","role":"authenticated"}';
do $$ declare m uuid; personal uuid; list uuid; begin
 select id into strict m from public.movies order by id limit 1;
 insert into public.omh_owned_editions(movie_id,format) values(m,'DVD'),(m,'Blu-ray');
 insert into public.omh_personal_films(title,release_year) values('Temporary private title',2020) returning id into personal;
 insert into public.omh_owned_editions(personal_film_id,format) values(personal,'Digital');
 insert into public.omh_movie_lists(name) values('Temporary list') returning id into list;
 update public.omh_movie_lists set visibility='public' where id=list;
 insert into public.omh_movie_list_items(list_id,movie_id) values(list,m);
 insert into public.omh_diary_entries(movie_id,watched_on) values(m,current_date);
 if (select count(*) from public.omh_owned_editions where user_id=auth.uid())<>3 then raise exception 'Multiple editions failed'; end if;
 if not exists(select 1 from public.omh_movie_lists where user_id=auth.uid() and visibility='private') then raise exception 'List not forced private'; end if;
end $$;
select public.omh_reset_test_account();
do $$ begin
 if exists(select 1 from public.omh_owned_editions where user_id=auth.uid()) or exists(select 1 from public.omh_personal_films where user_id=auth.uid()) or exists(select 1 from public.omh_movie_lists where user_id=auth.uid()) or exists(select 1 from public.omh_movie_list_items where user_id=auth.uid()) or exists(select 1 from public.omh_diary_entries where user_id=auth.uid()) then raise exception 'Reset left library data'; end if;
 if not public.omh_is_test_account() then raise exception 'Reset lost registration'; end if;
end $$;
reset role;
do $$ begin
 if not exists(select 1 from auth.users where id='00000000-0000-4000-8000-000000000002' and raw_user_meta_data->'omh_hidden_features_v1'='[]'::jsonb and raw_user_meta_data->>'unrelated_fixture'='preserve') then raise exception 'Metadata reset failed'; end if;
end $$;
select 'PASS: multiple editions, private title, list, diary and account preference reset' as result;
rollback;
