-- Enforce profile input bounds at the Data API boundary, not just in the website form.
begin;
set local lock_timeout='5s';
alter table public.profiles
 add constraint omh_profile_name_bounds check (char_length(btrim(display_name)) between 1 and 60),
 add constraint omh_profile_bio_bounds check (bio is null or char_length(bio)<=2000),
 add constraint omh_profile_avatar_bounds check (avatar_url is null or (char_length(avatar_url)<=2048 and avatar_url ~* '^https://[^[:space:]/?#@]+([/?#][^[:space:]]*)?$' and avatar_url !~ '[[:cntrl:]]'));
commit;
