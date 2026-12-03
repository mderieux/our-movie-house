-- Apply after independent-rating-sharing.sql. Individual rating RLS and sharing preferences are unchanged.
-- The existing non-exposed function returns only film ID, rounded mean, and count.
-- Three distinct real members required; test accounts and null scores excluded.
create or replace function omh_private.community_rating_summary()
returns table(movie_id uuid,average numeric,rating_count integer)
language sql stable security definer set search_path='' as $$
 select r.movie_id,round(avg(r.score),2),count(*)::integer
 from public.ratings r
 where r.score is not null and not omh_private.is_test_account(r.user_id)
 group by r.movie_id having count(distinct r.user_id)>=3;
$$;
