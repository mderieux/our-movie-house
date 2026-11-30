-- Enforce profile input bounds while preserving confirmed signup.
begin;
set local lock_timeout='5s';
do $migration$
declare original text; revised text;
begin
 select pg_get_functiondef('private.omh_create_member_profile()'::regprocedure) into original;
 revised:=regexp_replace(original,$pattern$COALESCE\([[:space:]]*NULLIF\([[:space:]]*TRIM\(NEW.raw_user_meta_data->>'display_name'\),[[:space:]]*''[[:space:]]*\),[[:space:]]*'Movie Member'[[:space:]]*\)$pattern$,$replacement$left(coalesce(nullif(btrim(NEW.raw_user_meta_data->>'display_name'),''),'Movie Member'),60)$replacement$,'i');
 if revised=original then raise exception 'Signup trigger differs from expected definition; review before applying'; end if;
 execute revised;
end $migration$;
alter table public.profiles
 add constraint omh_profile_name_bounds check (char_length(btrim(display_name)) between 1 and 60),
 add constraint omh_profile_bio_bounds check (bio is null or char_length(bio)<=2000),
 add constraint omh_profile_avatar_bounds check (avatar_url is null or avatar_url in ('/brand/avatars/reel.svg','/brand/avatars/star.svg','/brand/avatars/ticket.svg','/brand/avatars/clapper.svg','/brand/avatars/popcorn.svg') or (char_length(avatar_url)<=16000 and avatar_url ~ '^data:image/jpeg;base64,/9j/[A-Za-z0-9+/]*={0,2}$' and (char_length(avatar_url)-23)%4=0) or (char_length(avatar_url)<=2048 and avatar_url ~* '^https://[^[:space:]/?#@]+([/?#][^[:space:]]*)?$' and avatar_url !~ '[[:cntrl:]]'));
commit;
