-- Enforce profile input bounds at the Data API boundary, not just in the website form.
begin;
set local lock_timeout='5s';
alter table public.profiles
 add constraint omh_profile_name_bounds check (char_length(btrim(display_name)) between 1 and 60),
 add constraint omh_profile_bio_bounds check (bio is null or char_length(bio)<=2000),
 add constraint omh_profile_avatar_bounds check (avatar_url is null or avatar_url in ('/brand/avatars/reel.svg','/brand/avatars/star.svg','/brand/avatars/ticket.svg','/brand/avatars/clapper.svg','/brand/avatars/popcorn.svg') or (char_length(avatar_url)<=16000 and avatar_url ~ '^data:image/jpeg;base64,/9j/[A-Za-z0-9+/]*={0,2}(avatar_url)<=2048 and avatar_url ~* '^https://[^[:space:]/?#@]+([/?#][^[:space:]]*)?$' and avatar_url !~ '[[:cntrl:]]'));
commit;
 and (char_length(avatar_url)-23)%4=0) or (char_length(avatar_url)<=2048 and avatar_url ~* '^https://[^[:space:]/?#@]+([/?#][^[:space:]]*)?$' and avatar_url !~ '[[:cntrl:]]'));
commit;
