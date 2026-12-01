-- Apply after backup verification. Existing trailers remain unchanged.
begin;
alter table public.movies add column if not exists trailer_url text;
alter table public.movies add column if not exists trailer_source text;
alter table public.movies add column if not exists trailer_reviewed_at timestamptz;
grant select(trailer_url,trailer_source,trailer_reviewed_at) on public.movies to anon,authenticated;
grant update(trailer_url,trailer_source,trailer_reviewed_at) on public.movies to authenticated;
create function public.omh_admin_save_movie_trailer(p_movie uuid,p_key text,p_tmdb integer default null)
returns void language plpgsql security invoker set search_path='' as $$
begin
 if not exists(select 1 from public.omh_catalog_admins where user_id=(select auth.uid())) then raise exception 'Administrator required'; end if;
 if p_key is null or p_key !~ '^[A-Za-z0-9_-]{11}$' or (p_tmdb is not null and p_tmdb<=0) then raise exception 'Invalid trailer'; end if;
 update public.movies set trailer_url='https://www.youtube.com/watch?v='||p_key,trailer_source=case when p_tmdb is null then 'Administrator reviewed' else 'TMDB' end,trailer_reviewed_at=now(),updated_at=now()
 where id=p_movie and nullif(btrim(trailer_url),'') is null and (p_tmdb is null or tmdb_id=p_tmdb);
 if not found then raise exception 'Movie mismatch or existing trailer'; end if;
end $$;
revoke all on function public.omh_admin_save_movie_trailer(uuid,text,integer) from public,anon;
grant execute on function public.omh_admin_save_movie_trailer(uuid,text,integer) to authenticated;
commit;
