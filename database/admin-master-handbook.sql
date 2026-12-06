-- Apply only with the matching handbook release. No member records or secrets.
begin;
create table if not exists public.omh_handbook_snapshots (
  snapshot_id text primary key,
  payload jsonb not null check (jsonb_typeof(payload) = 'object'),
  created_at timestamptz not null default now()
);
alter table public.omh_handbook_snapshots enable row level security;
revoke all on table public.omh_handbook_snapshots from public, anon, authenticated;
grant select on table public.omh_handbook_snapshots to authenticated;
drop policy if exists handbook_admin_read on public.omh_handbook_snapshots;
create policy handbook_admin_read on public.omh_handbook_snapshots for select to authenticated using (exists (select 1 from public.omh_catalog_admins a where a.user_id = (select auth.uid())));
insert into public.omh_handbook_snapshots(snapshot_id,payload) values ('2026-12-06-f09f03b-v2', $handbook${
  "version": "2026-12-06-f09f03b-v2",
  "date": "2026-12-06",
  "sourceCommit": "f09f03bb531e4882476f2d39b056774ca5510821",
  "coverage": "Release-pinned source inventory and reconciled member guide, including ownership, navigation, connection activity, movie nights and adult classrooms. Automated regression and security checks passed on the source release; individual live signed-in workflows still require verification.",
  "databaseAudit": {
    "tables": 91,
    "rlsEnabledTables": 91,
    "views": 8,
    "qualification": "Read-only schema inventory before the handbook migration; no policy behavior or view security audit performed."
  },
  "pages": [
    {
      "route": "/about",
      "source": "app/about/page.tsx",
      "title": "About and sources",
      "group": "Account, help & system",
      "status": "Source present; live workflow not audited",
      "linkable": true
    },
    {
      "route": "/admin/activity",
      "source": "app/admin/activity/page.tsx",
      "title": "Activity Log",
      "group": "Administration",
      "status": "Source present; live workflow not audited",
      "linkable": true
    },
    {
      "route": "/admin/awards/discover",
      "source": "app/admin/awards/discover/page.tsx",
      "title": "Award discovery",
      "group": "Administration",
      "status": "Source present; live workflow not audited",
      "linkable": true
    },
    {
      "route": "/admin/awards",
      "source": "app/admin/awards/page.tsx",
      "title": "Manage Awards",
      "group": "Administration",
      "status": "Source present; live workflow not audited",
      "linkable": true
    },
    {
      "route": "/admin/collections/[id]",
      "source": "app/admin/collections/[id]/page.tsx",
      "title": "Edit editorial collection",
      "group": "Administration",
      "status": "Source present; live workflow not audited",
      "linkable": false
    },
    {
      "route": "/admin/collections",
      "source": "app/admin/collections/page.tsx",
      "title": "Editorial Collections",
      "group": "Administration",
      "status": "Source present; live workflow not audited",
      "linkable": true
    },
    {
      "route": "/admin/credits",
      "source": "app/admin/credits/page.tsx",
      "title": "Manage Cast & Crew",
      "group": "Administration",
      "status": "Source present; live workflow not audited",
      "linkable": true
    },
    {
      "route": "/admin/duplicates",
      "source": "app/admin/duplicates/page.tsx",
      "title": "Duplicate & Credit Review",
      "group": "Administration",
      "status": "Source present; live workflow not audited",
      "linkable": true
    },
    {
      "route": "/admin/enrichment",
      "source": "app/admin/enrichment/page.tsx",
      "title": "Catalog Enrichment",
      "group": "Administration",
      "status": "Source present; live workflow not audited",
      "linkable": true
    },
    {
      "route": "/admin/external-data",
      "source": "app/admin/external-data/page.tsx",
      "title": "External Data Management",
      "group": "Administration",
      "status": "Source present; live workflow not audited",
      "linkable": true
    },
    {
      "route": "/admin/featured",
      "source": "app/admin/featured/page.tsx",
      "title": "Featured Film",
      "group": "Administration",
      "status": "Source present; live workflow not audited",
      "linkable": true
    },
    {
      "route": "/admin/handbook",
      "source": "app/admin/handbook/page.tsx",
      "title": "Website Management Center / Master Handbook",
      "group": "Administration",
      "status": "Deployed; administrator database read verified; signed-in browser workflow not yet audited",
      "linkable": true
    },
    {
      "route": "/admin/health",
      "source": "app/admin/health/page.tsx",
      "title": "System Health & Maintenance",
      "group": "Administration",
      "status": "Source present; live workflow not audited",
      "linkable": true
    },
    {
      "route": "/admin/history/compare",
      "source": "app/admin/history/compare/page.tsx",
      "title": "Historical review comparison",
      "group": "Administration",
      "status": "Source present; live workflow not audited",
      "linkable": true
    },
    {
      "route": "/admin/history",
      "source": "app/admin/history/page.tsx",
      "title": "Historical Accuracy Dashboard",
      "group": "Administration",
      "status": "Source present; live workflow not audited",
      "linkable": true
    },
    {
      "route": "/admin/import",
      "source": "app/admin/import/page.tsx",
      "title": "CSV Import Center",
      "group": "Administration",
      "status": "Source present; live workflow not audited",
      "linkable": true
    },
    {
      "route": "/admin/members",
      "source": "app/admin/members/page.tsx",
      "title": "Member Directory",
      "group": "Administration",
      "status": "Source present; live workflow not audited",
      "linkable": true
    },
    {
      "route": "/admin/message-reports",
      "source": "app/admin/message-reports/page.tsx",
      "title": "Message report moderation",
      "group": "Administration",
      "status": "Source present; live workflow not audited",
      "linkable": true
    },
    {
      "route": "/admin/metadata",
      "source": "app/admin/metadata/page.tsx",
      "title": "TMDB (license setup required)",
      "group": "Administration",
      "status": "Source present; live workflow not audited",
      "linkable": true
    },
    {
      "route": "/admin/monthly",
      "source": "app/admin/monthly/page.tsx",
      "title": "Movie of the Month",
      "group": "Administration",
      "status": "Source present; live workflow not audited",
      "linkable": true
    },
    {
      "route": "/admin/movies/[id]",
      "source": "app/admin/movies/[id]/page.tsx",
      "title": "Edit or add a catalog movie",
      "group": "Administration",
      "status": "Source present; live workflow not audited",
      "linkable": false
    },
    {
      "route": "/admin",
      "source": "app/admin/page.tsx",
      "title": "Administration Center",
      "group": "Administration",
      "status": "Source present; live workflow not audited",
      "linkable": true
    },
    {
      "route": "/admin/people/[id]",
      "source": "app/admin/people/[id]/page.tsx",
      "title": "Edit person",
      "group": "Administration",
      "status": "Source present; live workflow not audited",
      "linkable": false
    },
    {
      "route": "/admin/people",
      "source": "app/admin/people/page.tsx",
      "title": "Manage People",
      "group": "Administration",
      "status": "Source present; live workflow not audited",
      "linkable": true
    },
    {
      "route": "/admin/polls",
      "source": "app/admin/polls/page.tsx",
      "title": "Community Polls",
      "group": "Administration",
      "status": "Source present; live workflow not audited",
      "linkable": true
    },
    {
      "route": "/admin/publication",
      "source": "app/admin/publication/page.tsx",
      "title": "Movie Publication Review",
      "group": "Administration",
      "status": "Source present; live workflow not audited",
      "linkable": true
    },
    {
      "route": "/admin/quality",
      "source": "app/admin/quality/page.tsx",
      "title": "Data Quality Reports",
      "group": "Administration",
      "status": "Source present; live workflow not audited",
      "linkable": true
    },
    {
      "route": "/admin/recovery",
      "source": "app/admin/recovery/page.tsx",
      "title": "Backup & Recovery",
      "group": "Administration",
      "status": "Source present; live workflow not audited",
      "linkable": true
    },
    {
      "route": "/admin/registry",
      "source": "app/admin/registry/page.tsx",
      "title": "National Film Registry Review",
      "group": "Administration",
      "status": "Source present; live workflow not audited",
      "linkable": true
    },
    {
      "route": "/admin/releases",
      "source": "app/admin/releases/page.tsx",
      "title": "Release History & Development Log",
      "group": "Administration",
      "status": "Source present; live workflow not audited",
      "linkable": true
    },
    {
      "route": "/admin/reports",
      "source": "app/admin/reports/page.tsx",
      "title": "Reported Content",
      "group": "Administration",
      "status": "Source present; live workflow not audited",
      "linkable": true
    },
    {
      "route": "/admin/settings",
      "source": "app/admin/settings/page.tsx",
      "title": "Website Settings",
      "group": "Administration",
      "status": "Source present; live workflow not audited",
      "linkable": true
    },
    {
      "route": "/admin/suggestions",
      "source": "app/admin/suggestions/page.tsx",
      "title": "Classic Movie Suggestions",
      "group": "Administration",
      "status": "Source present; live workflow not audited",
      "linkable": true
    },
    {
      "route": "/admin/trailers",
      "source": "app/admin/trailers/page.tsx",
      "title": "Trailer review",
      "group": "Administration",
      "status": "Source present; live workflow not audited",
      "linkable": true
    },
    {
      "route": "/admin/wikidata/credits",
      "source": "app/admin/wikidata/credits/page.tsx",
      "title": "Review Wikidata Credits",
      "group": "Administration",
      "status": "Source present; live workflow not audited",
      "linkable": true
    },
    {
      "route": "/admin/wikidata/images",
      "source": "app/admin/wikidata/images/page.tsx",
      "title": "Poster & Photo Licensing",
      "group": "Administration",
      "status": "Source present; live workflow not audited",
      "linkable": true
    },
    {
      "route": "/admin/wikidata/images/permissions",
      "source": "app/admin/wikidata/images/permissions/page.tsx",
      "title": "Photo permission queue",
      "group": "Administration",
      "status": "Source present; live workflow not audited",
      "linkable": true
    },
    {
      "route": "/admin/wikidata",
      "source": "app/admin/wikidata/page.tsx",
      "title": "Wikidata Movie Import",
      "group": "Administration",
      "status": "Source present; live workflow not audited",
      "linkable": true
    },
    {
      "route": "/admin/wikidata/people",
      "source": "app/admin/wikidata/people/page.tsx",
      "title": "Wikidata People Import",
      "group": "Administration",
      "status": "Source present; live workflow not audited",
      "linkable": true
    },
    {
      "route": "/awards",
      "source": "app/awards/page.tsx",
      "title": "Awards and recognition",
      "group": "Explore",
      "status": "Source present; live workflow not audited",
      "linkable": true
    },
    {
      "route": "/classrooms/[id]",
      "source": "app/classrooms/[id]/page.tsx",
      "title": "Classroom assignments, submissions, grades and discussion",
      "group": "Learn & Play",
      "status": "Source present; live workflow not audited",
      "linkable": false
    },
    {
      "route": "/classrooms",
      "source": "app/classrooms/page.tsx",
      "title": "My Classrooms",
      "group": "Learn & Play",
      "status": "Source present; live workflow not audited",
      "linkable": true
    },
    {
      "route": "/clubs/[id]",
      "source": "app/clubs/[id]/page.tsx",
      "title": "Movie club",
      "group": "Community",
      "status": "Source present; live workflow not audited",
      "linkable": false
    },
    {
      "route": "/clubs/[id]/threads/[thread]",
      "source": "app/clubs/[id]/threads/[thread]/page.tsx",
      "title": "Movie club discussion thread",
      "group": "Community",
      "status": "Source present; live workflow not audited",
      "linkable": false
    },
    {
      "route": "/clubs",
      "source": "app/clubs/page.tsx",
      "title": "Movie clubs",
      "group": "Community",
      "status": "Source present; live workflow not audited",
      "linkable": true
    },
    {
      "route": "/collections/[id]",
      "source": "app/collections/[id]/page.tsx",
      "title": "Editorial collection detail",
      "group": "Explore",
      "status": "Source present; live workflow not audited",
      "linkable": false
    },
    {
      "route": "/collections",
      "source": "app/collections/page.tsx",
      "title": "Seasonal collections",
      "group": "Explore",
      "status": "Source present; live workflow not audited",
      "linkable": true
    },
    {
      "route": "/community",
      "source": "app/community/page.tsx",
      "title": "Our Community",
      "group": "Community",
      "status": "Source present; live workflow not audited",
      "linkable": true
    },
    {
      "route": "/compare",
      "source": "app/compare/page.tsx",
      "title": "Compare movies",
      "group": "Movies",
      "status": "Source present; live workflow not audited",
      "linkable": true
    },
    {
      "route": "/discover",
      "source": "app/discover/page.tsx",
      "title": "Discover",
      "group": "My Movie House",
      "status": "Source present; live workflow not audited",
      "linkable": true
    },
    {
      "route": "/education",
      "source": "app/education/page.tsx",
      "title": "Film education",
      "group": "Learn & Play",
      "status": "Source present; live workflow not audited",
      "linkable": true
    },
    {
      "route": "/events/guest/[token]",
      "source": "app/events/guest/[token]/page.tsx",
      "title": "External movie-night guest invitation",
      "group": "Community",
      "status": "Source present; live workflow not audited",
      "linkable": false
    },
    {
      "route": "/events",
      "source": "app/events/page.tsx",
      "title": "Movie Nights",
      "group": "Community",
      "status": "Source present; live workflow not audited",
      "linkable": true
    },
    {
      "route": "/explore",
      "source": "app/explore/page.tsx",
      "title": "Explore Cinema",
      "group": "Explore",
      "status": "Source present; live workflow not audited",
      "linkable": true
    },
    {
      "route": "/families/[groupId]/announcements",
      "source": "app/families/[groupId]/announcements/page.tsx",
      "title": "Family announcements",
      "group": "Community",
      "status": "Source present; live workflow not audited",
      "linkable": false
    },
    {
      "route": "/families/[groupId]/library",
      "source": "app/families/[groupId]/library/page.tsx",
      "title": "Shared family library",
      "group": "Community",
      "status": "Source present; live workflow not audited",
      "linkable": false
    },
    {
      "route": "/families/[groupId]/notifications",
      "source": "app/families/[groupId]/notifications/page.tsx",
      "title": "Family notification preferences",
      "group": "Community",
      "status": "Source present; live workflow not audited",
      "linkable": false
    },
    {
      "route": "/families/[groupId]",
      "source": "app/families/[groupId]/page.tsx",
      "title": "Family group dashboard",
      "group": "Community",
      "status": "Source present; live workflow not audited",
      "linkable": false
    },
    {
      "route": "/families/[groupId]/recommendations",
      "source": "app/families/[groupId]/recommendations/page.tsx",
      "title": "Family recommendations",
      "group": "Community",
      "status": "Source present; live workflow not audited",
      "linkable": false
    },
    {
      "route": "/families/accept",
      "source": "app/families/accept/page.tsx",
      "title": "Accept family invitation",
      "group": "Community",
      "status": "Source present; live workflow not audited",
      "linkable": false
    },
    {
      "route": "/families",
      "source": "app/families/page.tsx",
      "title": "Family group announcements and email summaries",
      "group": "Community",
      "status": "Source present; live workflow not audited",
      "linkable": true
    },
    {
      "route": "/forgot-password",
      "source": "app/forgot-password/page.tsx",
      "title": "Forgot password",
      "group": "Account, help & system",
      "status": "Source present; live workflow not audited",
      "linkable": true
    },
    {
      "route": "/friends",
      "source": "app/friends/page.tsx",
      "title": "Friends",
      "group": "Community",
      "status": "Source present; live workflow not audited",
      "linkable": true
    },
    {
      "route": "/guide",
      "source": "app/guide/page.tsx",
      "title": "Member Feature Guide",
      "group": "Account, help & system",
      "status": "Source present; live workflow not audited",
      "linkable": true
    },
    {
      "route": "/image-credits",
      "source": "app/image-credits/page.tsx",
      "title": "Image credits",
      "group": "Account, help & system",
      "status": "Source present; live workflow not audited",
      "linkable": true
    },
    {
      "route": "/install",
      "source": "app/install/page.tsx",
      "title": "Add Our Movie House to your phone",
      "group": "Account, help & system",
      "status": "Source present; live workflow not audited",
      "linkable": true
    },
    {
      "route": "/learn",
      "source": "app/learn/page.tsx",
      "title": "Learn & Play",
      "group": "Learn & Play",
      "status": "Source present; live workflow not audited",
      "linkable": true
    },
    {
      "route": "/lists/[id]",
      "source": "app/lists/[id]/page.tsx",
      "title": "Member movie list",
      "group": "Community",
      "status": "Source present; live workflow not audited",
      "linkable": false
    },
    {
      "route": "/lists",
      "source": "app/lists/page.tsx",
      "title": "Community lists",
      "group": "Community",
      "status": "Source present; live workflow not audited",
      "linkable": true
    },
    {
      "route": "/login",
      "source": "app/login/page.tsx",
      "title": "Create your account",
      "group": "Account, help & system",
      "status": "Source present; live workflow not audited",
      "linkable": true
    },
    {
      "route": "/members/[id]",
      "source": "app/members/[id]/page.tsx",
      "title": "Member profile",
      "group": "Community",
      "status": "Source present; live workflow not audited",
      "linkable": false
    },
    {
      "route": "/messages/family",
      "source": "app/messages/family/page.tsx",
      "title": "Family messages",
      "group": "Community",
      "status": "Source present; live workflow not audited",
      "linkable": true
    },
    {
      "route": "/messages",
      "source": "app/messages/page.tsx",
      "title": "Messages",
      "group": "Community",
      "status": "Source present; live workflow not audited",
      "linkable": true
    },
    {
      "route": "/messages/report",
      "source": "app/messages/report/page.tsx",
      "title": "Report a message",
      "group": "Community",
      "status": "Source present; live workflow not audited",
      "linkable": false
    },
    {
      "route": "/movie-of-the-month",
      "source": "app/movie-of-the-month/page.tsx",
      "title": "Movie of the Month",
      "group": "Community",
      "status": "Source present; live workflow not audited",
      "linkable": true
    },
    {
      "route": "/movies/[id]",
      "source": "app/movies/[id]/page.tsx",
      "title": "Movie details, credits, ratings and ownership",
      "group": "Movies",
      "status": "Source present; live workflow not audited",
      "linkable": false
    },
    {
      "route": "/movies",
      "source": "app/movies/page.tsx",
      "title": "Movie Catalog",
      "group": "Movies",
      "status": "Source present; live workflow not audited",
      "linkable": true
    },
    {
      "route": "/movies/suggest",
      "source": "app/movies/suggest/page.tsx",
      "title": "Suggest a Classic",
      "group": "Movies",
      "status": "Source present; live workflow not audited",
      "linkable": true
    },
    {
      "route": "/my-movie-house/achievements",
      "source": "app/my-movie-house/achievements/page.tsx",
      "title": "Achievements",
      "group": "My Movie House",
      "status": "Source present; live workflow not audited",
      "linkable": true
    },
    {
      "route": "/my-movie-house/challenges",
      "source": "app/my-movie-house/challenges/page.tsx",
      "title": "Viewing challenges",
      "group": "My Movie House",
      "status": "Source present; live workflow not audited",
      "linkable": true
    },
    {
      "route": "/my-movie-house/collection/family",
      "source": "app/my-movie-house/collection/family/page.tsx",
      "title": "Family Libraries",
      "group": "Movie Ownership",
      "status": "Source present; live workflow not audited",
      "linkable": true
    },
    {
      "route": "/my-movie-house/collection",
      "source": "app/my-movie-house/collection/page.tsx",
      "title": "Movie Ownership / My Private Collection",
      "group": "Movie Ownership",
      "status": "Source present; live workflow not audited",
      "linkable": true
    },
    {
      "route": "/my-movie-house/collection/portability",
      "source": "app/my-movie-house/collection/portability/page.tsx",
      "title": "Collection import, export and offline access",
      "group": "Movie Ownership",
      "status": "Source present; live workflow not audited",
      "linkable": true
    },
    {
      "route": "/my-movie-house/collection/print",
      "source": "app/my-movie-house/collection/print/page.tsx",
      "title": "Printable ownership list",
      "group": "Movie Ownership",
      "status": "Source present; live workflow not audited",
      "linkable": true
    },
    {
      "route": "/my-movie-house/connections",
      "source": "app/my-movie-house/connections/page.tsx",
      "title": "My Connections",
      "group": "My Movie House",
      "status": "Source present; live workflow not audited",
      "linkable": true
    },
    {
      "route": "/my-movie-house/following",
      "source": "app/my-movie-house/following/page.tsx",
      "title": "People I follow",
      "group": "My Movie House",
      "status": "Source present; live workflow not audited",
      "linkable": true
    },
    {
      "route": "/my-movie-house/library",
      "source": "app/my-movie-house/library/page.tsx",
      "title": "Movie diary and personal lists",
      "group": "My Movie House",
      "status": "Source present; live workflow not audited",
      "linkable": true
    },
    {
      "route": "/my-movie-house",
      "source": "app/my-movie-house/page.tsx",
      "title": "My Movie House",
      "group": "My Movie House",
      "status": "Source present; live workflow not audited",
      "linkable": true
    },
    {
      "route": "/my-movie-house/personal-titles",
      "source": "app/my-movie-house/personal-titles/page.tsx",
      "title": "Private Movie Titles",
      "group": "Movie Ownership",
      "status": "Source present; live workflow not audited",
      "linkable": true
    },
    {
      "route": "/my-movie-house/rankings",
      "source": "app/my-movie-house/rankings/page.tsx",
      "title": "My Movie Rankings",
      "group": "My Movie House",
      "status": "Source present; live workflow not audited",
      "linkable": true
    },
    {
      "route": "/my-movie-house/ratings",
      "source": "app/my-movie-house/ratings/page.tsx",
      "title": "My ratings",
      "group": "My Movie House",
      "status": "Source present; live workflow not audited",
      "linkable": true
    },
    {
      "route": "/my-movie-house/recap",
      "source": "app/my-movie-house/recap/page.tsx",
      "title": "Annual cinema recap",
      "group": "My Movie House",
      "status": "Source present; live workflow not audited",
      "linkable": true
    },
    {
      "route": "/notifications/email",
      "source": "app/notifications/email/page.tsx",
      "title": "Email preferences",
      "group": "Account, help & system",
      "status": "Source present; live workflow not audited",
      "linkable": true
    },
    {
      "route": "/notifications",
      "source": "app/notifications/page.tsx",
      "title": "Notifications and email",
      "group": "Account, help & system",
      "status": "Source present; live workflow not audited",
      "linkable": true
    },
    {
      "route": "/",
      "source": "app/page.tsx",
      "title": "Our Movie House — Home",
      "group": "Home",
      "status": "Source present; live workflow not audited",
      "linkable": true
    },
    {
      "route": "/people/[id]",
      "source": "app/people/[id]/page.tsx",
      "title": "Person biography and filmography",
      "group": "Explore",
      "status": "Source present; live workflow not audited",
      "linkable": false
    },
    {
      "route": "/people",
      "source": "app/people/page.tsx",
      "title": "People of Cinema",
      "group": "Explore",
      "status": "Source present; live workflow not audited",
      "linkable": true
    },
    {
      "route": "/policies/[slug]",
      "source": "app/policies/[slug]/page.tsx",
      "title": "Published policy or draft preview",
      "group": "Account, help & system",
      "status": "Source present; live workflow not audited",
      "linkable": false
    },
    {
      "route": "/polls",
      "source": "app/polls/page.tsx",
      "title": "Community polls",
      "group": "Community",
      "status": "Source present; live workflow not audited",
      "linkable": true
    },
    {
      "route": "/profile/features",
      "source": "app/profile/features/page.tsx",
      "title": "Customize features",
      "group": "Account, help & system",
      "status": "Source present; live workflow not audited",
      "linkable": true
    },
    {
      "route": "/profile",
      "source": "app/profile/page.tsx",
      "title": "Profile and discovery",
      "group": "Account, help & system",
      "status": "Source present; live workflow not audited",
      "linkable": true
    },
    {
      "route": "/profile/test-account",
      "source": "app/profile/test-account/page.tsx",
      "title": "Restricted test account management",
      "group": "Account, help & system",
      "status": "Source present; live workflow not audited",
      "linkable": false
    },
    {
      "route": "/random",
      "source": "app/random/page.tsx",
      "title": "Pick My Movie",
      "group": "Movies",
      "status": "Source present; live workflow not audited",
      "linkable": true
    },
    {
      "route": "/rankings",
      "source": "app/rankings/page.tsx",
      "title": "Community rankings",
      "group": "Movies",
      "status": "Source present; live workflow not audited",
      "linkable": true
    },
    {
      "route": "/rankings/people",
      "source": "app/rankings/people/page.tsx",
      "title": "Actor and director rankings",
      "group": "Explore",
      "status": "Source present; live workflow not audited",
      "linkable": true
    },
    {
      "route": "/recommendations",
      "source": "app/recommendations/page.tsx",
      "title": "Movie recommendations",
      "group": "Community",
      "status": "Source present; live workflow not audited",
      "linkable": true
    },
    {
      "route": "/report/[id]",
      "source": "app/report/[id]/page.tsx",
      "title": "Catalog report detail",
      "group": "Community",
      "status": "Source present; live workflow not audited",
      "linkable": false
    },
    {
      "route": "/reset-password",
      "source": "app/reset-password/page.tsx",
      "title": "Reset password",
      "group": "Account, help & system",
      "status": "Source present; live workflow not audited",
      "linkable": false
    },
    {
      "route": "/start",
      "source": "app/start/page.tsx",
      "title": "Getting-started checklist",
      "group": "Account, help & system",
      "status": "Source present; live workflow not audited",
      "linkable": true
    },
    {
      "route": "/test-database",
      "source": "app/test-database/page.tsx",
      "title": "Diagnostic route — verify intended exposure before linking",
      "group": "Account, help & system",
      "status": "Source present; live workflow not audited",
      "linkable": false
    },
    {
      "route": "/timeline",
      "source": "app/timeline/page.tsx",
      "title": "Cinema timeline",
      "group": "Explore",
      "status": "Source present; live workflow not audited",
      "linkable": true
    },
    {
      "route": "/trivia/awards",
      "source": "app/trivia/awards/page.tsx",
      "title": "Awards trivia",
      "group": "Learn & Play",
      "status": "Source present; live workflow not audited",
      "linkable": true
    },
    {
      "route": "/trivia",
      "source": "app/trivia/page.tsx",
      "title": "Trivia Battle",
      "group": "Learn & Play",
      "status": "Source present; live workflow not audited",
      "linkable": true
    },
    {
      "route": "/watchlist",
      "source": "app/watchlist/page.tsx",
      "title": "Watchlist",
      "group": "My Movie House",
      "status": "Source present; live workflow not audited",
      "linkable": true
    }
  ],
  "handlers": [
    {
      "route": "/admin/releases/download",
      "source": "app/admin/releases/download/route.ts"
    },
    {
      "route": "/api/cron/monthly-email",
      "source": "app/api/cron/monthly-email/route.ts"
    },
    {
      "route": "/api/portrait-audit-preview",
      "source": "app/api/portrait-audit-preview/route.ts"
    },
    {
      "route": "/auth/callback",
      "source": "app/auth/callback/route.ts"
    },
    {
      "route": "/classrooms/[id]/gradebook",
      "source": "app/classrooms/[id]/gradebook/route.ts"
    },
    {
      "route": "/events/calendar/[id]",
      "source": "app/events/calendar/[id]/route.ts"
    },
    {
      "route": "/events/calendar/feed/[token]",
      "source": "app/events/calendar/feed/[token]/route.ts"
    },
    {
      "route": "/events/guest/[token]/calendar",
      "source": "app/events/guest/[token]/calendar/route.ts"
    },
    {
      "route": "/families/[groupId]/library/download",
      "source": "app/families/[groupId]/library/download/route.ts"
    },
    {
      "route": "/my-movie-house/collection/download",
      "source": "app/my-movie-house/collection/download/route.ts"
    },
    {
      "route": "/my-movie-house/collection/offline",
      "source": "app/my-movie-house/collection/offline/route.ts"
    }
  ],
  "memberGuide": [
    {
      "id": "start",
      "title": "Getting started",
      "items": [
        [
          "Add Our Movie House to your phone",
          "/install",
          "Put the Our Movie House icon on your phone's home screen for quick access. No app-store download is required.",
          "On iPhone or iPad, open the site in Safari, tap Share, choose Add to Home Screen and tap Add. On Android, open the site in Chrome, open its menu and choose Add to Home Screen or Install when available. Open the icon and sign in with your usual account. This is optional and is the first step in the member welcome checklist. Internet access is required for the website; download the separate offline ownership checker before going somewhere without service."
        ],
        [
          "Explore without joining",
          "/movies",
          "Browse the curated public collection, discover classic films and learn about cinema history without creating an account.",
          "Open Movies and search or filter the collection. Select a movie poster to read its details."
        ],
        [
          "Create your account",
          "/login",
          "Your free membership connects your ratings, library, watchlist and preferences to your account.",
          "Choose Sign In / Join, enter your display name, email and password, and follow the email confirmation instructions. Then sign in. Open Home and the optional Getting Started checklist, or visit My Movie House. If you already registered, use Sign In or password recovery instead of creating another account."
        ],
        [
          "Getting-started checklist",
          "/start",
          "Learn the features at your own pace using eight optional steps. Your progress follows your account.",
          "Sign in and choose Get started on Home, or open the Getting-started checklist from Account. Begin with adding the website to your phone. Follow the remaining links to explore movies, the rating rubric, watchlist, ownership, privacy, friends and customization. Mark the steps you have explored and choose Save progress before leaving the page. Use Save and hide from Home to dismiss the checklist or Start over and show on Home to reset the checkmarks. You can always return to this page. Completing a step does not automatically perform its action or change privacy settings."
        ],
        [
          "Your personalized Home",
          "/",
          "The signed-out homepage introduces classic cinema and free membership. The signed-in homepage is your shared Our Movie House hub; My Movie House holds your personal cinema tools.",
          "Sign in and select Home. Browse the featured movie, community favorites, recently added movie carousel and shared community tools. The automatic Movie of the Week changes on Sunday at midnight Eastern; an editor's pinned selection can override it. Select My Movie House for personal ratings, recommendations, watchlist, movie library, viewing statistics and everyday tools. Use the profile menu → Customize Features to adjust optional panels."
        ],
        [
          "My Movie House",
          "/my-movie-house",
          "Your personal dashboard gathers ratings, ownership counts, recommendations and viewing statistics.",
          "Open My Movie House from the desktop header or mobile My House tab. Find Tonight’s Movie Pick near your profile, ownership shortcuts, personal statistics, upcoming movie nights, your watchlist and highest-rated films. Expand My Everyday Tools and other sections for the remaining tools."
        ],
        [
          "Explore and Learn & Play",
          "/explore",
          "Find film history, awards, people, discovery and education without crowding the main menu.",
          "Open Explore from the desktop header or mobile More. Select Learn & Play for Trivia Battle, Awards Trivia, Film Education, adult Classrooms and viewing challenges. Optional features can be hidden in Customize Features."
        ]
      ]
    },
    {
      "id": "discovery",
      "title": "Discover movies and cinema history",
      "items": [
        [
          "Movie catalog",
          "/movies",
          "Find classic films, primarily released before 1970, and explore their cast, credits, synopsis, historical significance and available awards.",
          "Open Movie Catalog from desktop navigation or the mobile Catalog tab. Search by title, year or genre. Use the available rating and sorting controls. Choose Poster grid for continuous scrolling or Carousel to swipe through the filtered films, or use its arrow buttons. Your catalog view choice is saved on this device. Select a poster to open the film's page. If a reviewed trailer is available, use Movie Trailer to watch it on YouTube. External streaming links may help locate viewing options but do not guarantee availability. Not Rated means a modern rating is not recorded for that release; it does not imply suitability for all ages."
        ],
        [
          "Suggest a Classic",
          "/movies/suggest",
          "Help expand the curated catalog by suggesting a missing film released in 1969 or earlier.",
          "Sign in and open Movie Catalog, then Suggest a Classic. On mobile, you can also find it under More → Movies. Search Wikidata, choose the correct film and confirm its year. Add an optional reason, choose whether to receive an in-site notification when it is added, and select a recognition preference. Submit for administrator review. If someone has already suggested the film, support that suggestion instead. Follow your submissions under My suggestions; approval does not itself publish a movie. You can change recognition there at any time. Named recognition is visible only to signed-in members when your profile visibility permits it."
        ],
        [
          "Community rankings",
          "/rankings",
          "Find films rated highly by the community. Rankings require ratings from at least three different members, regardless of individual rating-sharing settings; test accounts are excluded.",
          "Open Rankings, browse the qualifying films and select a title to inspect it. Community averages are rounded to two decimal places; your own scores remain distinct and retain three decimal places."
        ],
        [
          "Compare movies",
          "/compare",
          "Examine films side by side to help decide what to watch or discuss.",
          "Open Compare Movies and select the available film choices."
        ],
        [
          "Seasonal collections",
          "/collections",
          "Explore curated film selections organized around themes or seasons.",
          "Choose a collection and browse its included titles."
        ],
        [
          "Pick My Movie",
          "/random",
          "Get a suggestion when you are unsure which film to watch.",
          "Open Pick My Movie and use the available selection controls to find a film."
        ],
        [
          "People of Cinema",
          "/people",
          "Explore actors, actresses, directors and other filmmakers, their biographies and movie credits.",
          "Open People of Cinema. Browse the alphabetical last-name groups or choose a letter, search by name, or filter by credited role. Select a person and open their credited films. Signed-in members can follow people to revisit their filmographies."
        ],
        [
          "Actor and director rankings",
          "/rankings/people",
          "Explore rankings of credited performers and directors using available film ratings.",
          "Open Actor & Director Rankings and use the available filters. A person's ranking is based on the displayed film-rating methodology, not a separate personal acting score."
        ],
        [
          "Cinema timeline",
          "/timeline",
          "Explore how cinema developed across decades.",
          "Open Timeline, browse the years and select a movie to open its details."
        ],
        [
          "Awards and recognition",
          "/awards",
          "Explore recorded film awards, nominations and preservation recognition.",
          "Browse awards and select a title to see its associated records. An absent award record does not necessarily mean the film received no award."
        ]
      ]
    },
    {
      "id": "ratings",
      "title": "Rate, review and learn",
      "items": [
        [
          "Rate a movie",
          "/movies",
          "Build a personal rating using six weighted categories rather than a single overall opinion.",
          "Sign in, open the movie and locate its rating form. Enter scores from 1 to 10; decimal scores are accepted. Select whether you would watch it again, then save. Reopen the rating form to edit your score."
        ],
        [
          "The rating rubric",
          "/education",
          "Learn what each scoring category measures and how to evaluate a film consistently.",
          "Read the six lenses and scoring anchors before rating. Apply the rubric to the film itself, then use its weighted score for comparisons."
        ],
        [
          "My ratings",
          "/my-movie-house/ratings",
          "Review your personal scores, highest-rated films and rating distribution.",
          "Open My Movie House → My Ratings to see your saved ratings. Select a film to revisit or revise your rating."
        ],
        [
          "My Movie Rankings",
          "/my-movie-house/rankings",
          "Browse the catalog ranked by your own saved movie scores, with numbered posters showing your personal ranking.",
          "Sign in and open My Movie House → My Movie Rankings, or use the link in the Movie Catalog. Your highest score appears first; unrated films follow without a rank. Equal scores are ordered by title, release year and catalog ID. Use the available filters to narrow the gallery without changing the overall ranking numbers. Select a poster to open the film and update your rating. Community averages are separate from your personal rankings."
        ],
        [
          "Film education",
          "/education",
          "Learn to notice storytelling, acting, direction, writing and enduring ideas.",
          "Use the discussion questions while watching a film, then apply the rubric or discuss the film with your family or class."
        ]
      ]
    },
    {
      "id": "library",
      "title": "Track the movies you own",
      "items": [
        [
          "My Movie Library",
          "/my-movie-house/collection",
          "Keep a record of movies you physically or digitally own, including multiple formats and editions of the same title.",
          "Open Movie Ownership (Collection on mobile). Search for a title, select it, and add an edition with format and quantity. Enter optional edition, purchase date, distributor, barcode, location and notes. Save; repeat for another format or edition. Edit or remove an edition when your collection changes."
        ],
        [
          "Browse your library with posters",
          "/my-movie-house/collection",
          "Choose Quick List, Carousel or Poster grid. Quick List is the initial default in both library and ownership-check views.",
          "Switch views using the display controls. In Carousel, swipe or use the arrow buttons; tap the centered poster to open it. Use Manage owned formats to edit copies. Use available pagination for additional results. Enable Click sound or Vibration if supported. Feedback starts off. Display and feedback preferences are saved on this device."
        ],
        [
          "Do I Own It?",
          "/my-movie-house/collection?mode=check",
          "Check ownership quickly when shopping at a thrift store, used movie shop or online.",
          "Open Movie Ownership → Do I Own It? Search by title, year or digital platform; results update as you type. Optionally filter by owned format. Expand Check personal & family ownership and select one current family group. Shopping results list family ownership first and personal ownership second. Family results exclude your own copies and include only consenting members. No match does not prove non-ownership, and a failed lookup cannot confirm it. Confirm identity for private titles. Use the offline spreadsheet or printable checklist before shopping without service; family downloads are separate."
        ],
        [
          "Private movie titles",
          "/my-movie-house/personal-titles",
          "Catalog titles not listed in the public collection, including films released after 1969, without automatically publishing them.",
          "Use the private title or library add-title workflow. Enter the film's title and release year, then attach your owned editions. If you request publication, an administrator must review it before it joins the public catalog."
        ],
        [
          "Download or import your collection",
          "/my-movie-house/collection/portability",
          "Keep a portable copy of your movie inventory in Excel, CSV, printable or searchable offline form.",
          "Choose Download / Import collection. Download the Excel workbook or CSV to open in Excel or Google Sheets. Use the detailed CSV and import form for re-import, following its review instructions. The summary CSV is for browsing, not re-import. Store files containing notes or locations privately."
        ],
        [
          "Offline ownership checker",
          "/my-movie-house/collection?mode=check",
          "Check your private collection without internet access.",
          "Expand Download offline ownership checker. Download the shopping spreadsheet (.xlsx), open it in Google Sheets or Excel and make it available offline before leaving home. Alternatively open the printable checklist and save it as a PDF. Search or filter the local copy. Download a fresh snapshot after changes. Personal downloads exclude notes, barcodes and storage locations; shared family inventory is a separate download."
        ],
        [
          "Watchlist",
          "/watchlist",
          "Keep track of movies you want to watch, whether or not you own them.",
          "Open a movie and add it to your watchlist. Visit Watchlist later to choose your next film or remove titles you no longer wish to track."
        ],
        [
          "Digital movie ownership",
          "/my-movie-house/collection",
          "Record a purchased digital movie and where you can access it.",
          "Add an owned edition and choose Digital. Select the platform, such as Fandango at Home (Vudu), Amazon Prime Video or Apple TV, or enter another platform. Record quality and Movies Anywhere compatibility when known, then save. Search your collection by digital platform. This is an inventory record, not a connection to your streaming account or a guarantee of availability."
        ]
      ]
    },
    {
      "id": "personal",
      "title": "Your viewing history and goals",
      "items": [
        [
          "Movie diary",
          "/my-movie-house/library#diary",
          "Log viewings separately from ratings so repeated viewings can be recorded.",
          "Choose a movie and the date watched. Optionally enter where or with whom you watched it and private notes. Select Log a viewing. Remove an entry if needed."
        ],
        [
          "Custom movie lists",
          "/my-movie-house/library#lists",
          "Organize favorite films, themed watch plans and other personal selections.",
          "Enter a list name and optional description, create the private list, and add movies. Keep it private or choose Publish list to share it in the community. Make it private again when desired."
        ],
        [
          "People I follow",
          "/my-movie-house/following",
          "Keep performers and filmmakers you enjoy together for easier discovery.",
          "Follow a person from their profile, then visit People I Follow to return to their films."
        ],
        [
          "Achievements",
          "/my-movie-house/achievements",
          "See milestones calculated from your movie activity.",
          "Open My Achievements to check earned and available milestones."
        ],
        [
          "Viewing challenges",
          "/my-movie-house/challenges",
          "Set an annual viewing target and explore challenges by genre, decade and classic cinema.",
          "Select the year and personal annual goal, then update the view. Log movies in your viewing diary to count toward challenge progress."
        ],
        [
          "Annual cinema recap",
          "/my-movie-house/recap",
          "Review the films and viewing activity recorded for a year.",
          "Open Annual Cinema Recap and select the relevant year. Add diary entries and ratings to make the recap more complete."
        ],
        [
          "Recommendations and statistics",
          "/my-movie-house",
          "Discover unrated films in genres you have rated highly and understand your viewing habits.",
          "On My Movie House, inspect Recommended for me, genre and decade statistics, rating distribution and estimated cinema hours. Viewing time is estimated using catalog runtimes from diary entries, not actual playback tracking."
        ]
      ]
    },
    {
      "id": "social",
      "title": "Friends, family and movie nights",
      "items": [
        [
          "Friends",
          "/friends",
          "Connect with other members through mutual friend requests.",
          "Open Friends from Community. Your incoming requests and accepted friends appear before the search form on a normal visit. Choose Find friends to search by name, username or exact email if the member has enabled email discovery. Choose Add Friend; the recipient accepts or declines. Select a friend's name or picture to open their profile. Use Recommend a film or Compare ratings to interact directly; comparisons respect rating privacy. Expand Manage friendship and confirm before removing a friend."
        ],
        [
          "Invite friends to join",
          "/friends#invite-friends",
          "Share a free registration link with someone who does not yet have an account.",
          "Open Friends, then Invite friends to join. Choose Share invitation to use your device's available sharing apps, Copy link to paste it into a message, or Invite by email to open your own mail app. If sharing or copying is unsupported, select and copy the displayed link manually. Your friend registers and confirms their email, then you can find one another and send a mutual friend request. The invitation is a reusable registration link, not a private group invitation. It is not an automatic friendship. The site does not collect the recipient's contact details or send the invitation for you."
        ],
        [
          "Community navigation",
          "/community",
          "Use the shared Community hub for movie nights, monthly voting and other group activities, and My Connections for personal relationships.",
          "Open Community and use My people for Friends, Messages and Family Groups, or open All connections. My Connections gathers friend requests, family invitations, unread updates, personal social tools and the optional connection feed. More community activities contains clubs, lists and polls. Optional shortcuts respect your feature preferences."
        ],
        [
          "Recent connection activity",
          "/my-movie-house/connections#connection-activity",
          "See eligible recent movie ratings from consenting accepted friends or current family connections.",
          "Open Community → All connections (My Connections) and look for Recent activity from your connections. Select a member or movie to explore it. The feed shows the latest eligible rating for a movie updated in the last 30 days and after the member opted in. It checks current relationships and the rating owner's existing rating audience each time. Private ratings, pre-consent ratings, legacy-import-exception scores, test-account activity, private watchlists, reviews and messages are not included. Use Activity privacy to control your own sharing, or Customize to hide the feed without changing your consent."
        ],
        [
          "Family groups",
          "/families",
          "Create separate groups for shared movie experiences, group ratings and watchlists.",
          "Choose Create a family group, name it and set visibility. Open your group. Owners and group administrators can expand Invite someone to this group, enter the email associated with a confirmed member account, and send an invitation. Expand the same card to review recent invitations or revoke a pending invitation. The card starts collapsed to keep the group page uncluttered. Join an available public group or accept a private invitation. Membership in one group does not merge its average with another group's average. Family rankings and comparisons show only ratings you are authorized to view, including your own; another member may see a different average. To share your ratings with family while keeping your profile private, open Movie Rating Privacy in Account."
        ],
        [
          "Family Movie Library",
          "/my-movie-house/collection/family",
          "Find movies owned by members who have explicitly shared their collections with a particular family group.",
          "Open Movie Ownership → Family Libraries and select the group you want. Share your own library only if you agree to share its titles, formats, editions, quantities and display name with that group. Sharing starts off and applies to your entire inventory, not just the films in your current search. Public groups may admit new members. Search by title, year, owner, format, recorded catalog genre or release decade. Genre excludes private titles without catalog genres; decade also includes private titles. Expand View owners and editions to see individual copies. Download matching CSV or all shared editions to open in Excel or Google Sheets (up to 5,000 edition records; narrow filters for larger inventories). Keep the file private. Stop sharing to remove future access. Leaving or being removed from the group also revokes consent; if you rejoin, sharing starts off again. Previously downloaded files cannot be recalled. Notes, barcodes and storage locations are not shared."
        ],
        [
          "Movie nights and events",
          "/events",
          "Plan shared viewing sessions with friends, family and guests who do not yet have an account.",
          "Choose a film in Movie Catalog and select Plan a movie night, or open Movie Nights and choose a film. Enter the title, local date and time, optional location or viewing link and host message. Optionally select one of your family groups to include activity counts in its summaries; this does not invite group members automatically. Create the event. Expand Manage event & invitations to invite friends or group members, or enter email addresses under Invite by Email. The owner can appoint invited members as co-hosts; owners and co-hosts can edit details and manage invitations. The owner can cancel the event. Upcoming events appear first, with planning and past events below. Only the host, co-hosts and invited guests can see the private details."
        ],
        [
          "Attend a movie night",
          "/events",
          "See the event details, RSVP and coordinate with other invited guests.",
          "Open the invitation from Notifications, your email, or Movie Nights. Review the time, location and host message, then choose Going, Maybe or Can't Go. Everyone invited can see the guest list and RSVP status, including those who have not answered. Email-only guests have numbered labels rather than exposed email addresses. A guest invited by email can open their private invitation link and RSVP without registering; do not forward that link. Hosts and co-hosts can resend eligible invitations, subject to cooldowns and delivery preferences."
        ],
        [
          "Movie night discussion",
          "/events",
          "Talk with fellow guests about food, rides, plans and the movie itself.",
          "Open Event Discussion below the guest list. Write up to 2,000 characters and choose Post Comment. Invited members and valid email-only guests share the same thread. Refresh the page to see new comments; this is not real-time chat. The 50 most recent comments are displayed. You can remove your own comments, and hosts or co-hosts can moderate. Cancelled event discussions are read-only for posting. Do not share sensitive information in the thread; all invitees can read it."
        ],
        [
          "Add movie nights to your calendar",
          "/events",
          "Save a single movie night or subscribe to your personal movie night calendar.",
          "Use Add to Calendar on an upcoming event to create a Google or Outlook calendar entry or download an Apple-compatible .ics file. Those copies do not update automatically. Members can expand Subscribe to my movie night calendar, confirm consent and generate a private link. Copy it into Google Calendar on the web (Other calendars → From URL), Apple Calendar (Add Subscription Calendar), or Outlook on the web (Add calendar → Subscribe from web). The feed shows hosted and invited events, except declined invitations unless you host or co-host; recent events remain for up to 30 days. It reflects changed titles, dates and cancellations on the calendar provider's refresh schedule, not instantly. This is one-way and excludes private locations, links, guest lists and comments. Keep the link private. Generating a replacement or revoking a link disables the old one; previously cached entries may remain. Email-only guests can add an individual calendar copy."
        ],
        [
          "Family group announcements and email summaries",
          "/families",
          "Stay informed about shared group activities and announcements from group leaders.",
          "Open your family group. Choose Announcements to read updates; owners and administrators can post and remove announcements. Open Notification Settings to choose categories such as new members, shared ratings, library or watchlist additions, recommendations, movie nights and announcements. Select immediate (when eligible activity is processed), daily, weekly or no emails and save. Preferences apply separately to each group. Summaries show activity counts, not private event details or individual rating scores. Rating and library sharing still require appropriate consent. Scheduled processing and delivery retries can delay emails."
        ],
        [
          "Movie recommendations",
          "/recommendations",
          "Share a film suggestion with a friend.",
          "Choose an eligible friend and film using the recommendation controls. Visit Recommendations to see suggestions sent to you or by you."
        ],
        [
          "Movie clubs",
          "/clubs",
          "Participate in film discussions with other members.",
          "Browse available clubs, join or create one where permitted, then open its discussion threads and replies. Respect the club's membership settings."
        ],
        [
          "Community lists",
          "/lists",
          "Find public movie lists shared by other members.",
          "Browse published lists and open their movie selections. To share your own, publish a custom list from your personal library."
        ],
        [
          "My Connections",
          "/my-movie-house/connections",
          "A personal hub for the people and groups you share cinema with.",
          "Open Community → All connections. Review pending friend requests, family invitations and unread updates. Open Friends, Family Groups, Movie Clubs, Recommendations, Movie Nights or Messages. Your optional activity feed appears here."
        ],
        [
          "The Hollywood Experience and movie night printables",
          "/events",
          "Make a screening a richer shared cinema experience with optional preparation, history and activities.",
          "Open a movie night and expand The Hollywood Experience for themed menus, release-era research, location notes, preshow shorts or period music where available. Use the optional pre- and post-film discussion prompts, biblical perspective and post-movie trivia. Customize the printable souvenir menu and open the printable program; hosts can use the host checklist with edited food and atmosphere selections. These materials are optional; coverage varies by film."
        ]
      ]
    },
    {
      "id": "community",
      "title": "Community participation",
      "items": [
        [
          "Movie of the Month",
          "/movie-of-the-month",
          "Participate in choosing the community's monthly featured film.",
          "Select the current ballot. During nominations, choose a film and submit your nomination. During voting, vote for a nominated film. Once voting closes, view the result, including ties if applicable."
        ],
        [
          "Community polls",
          "/polls",
          "Share your opinion on current community questions.",
          "Open a poll, choose an option and cast your vote. Use Update vote if the poll permits changes."
        ],
        [
          "Notifications and email",
          "/notifications",
          "Keep track of friend requests, invitations, recommendations and monthly ballot phases.",
          "Open Notifications from your profile menu. Follow View Details, mark updates as read, or archive them to clear the inbox without deleting the original invitation or request. Open Archived to restore an update. Archived notices do not count toward unread badges. Open Email Preferences for direct event and social notification categories, or use Movie of the Month email preferences for monthly ballots."
        ],
        [
          "Email preferences",
          "/notifications/email",
          "Choose which optional email notifications you receive, independently from in-site notifications.",
          "Open Email Preferences. Select movie night invitations, updates and cancellations (including eligible reminders), family invitations, friend requests and guest RSVP responses. Save your choices. To control group summaries, open the relevant family group's Notification Settings. Monthly voting emails have separate settings under Notifications. Many direct emails are queued for immediate delivery, with scheduled retries; reminders and summaries are processed on the scheduled job. Delivery depends on your preferences and a verified address. An email accepted by the sending provider is not proof it arrived in your inbox. Turning email off does not disable in-site notices or essential account security emails."
        ],
        [
          "Report a catalog issue",
          "/movies",
          "Help improve the accuracy of the public catalog.",
          "Open the relevant film and use its available report link to send a correction for administrator review."
        ]
      ]
    },
    {
      "id": "games",
      "title": "Games and classrooms",
      "items": [
        [
          "Trivia Battle",
          "/trivia",
          "Play a cinema knowledge game with friends or family.",
          "Open Trivia Battle and choose a movie collection: all movies, your rated movies, individually selected movies, or an eligible family watchlist. Leave All genres selected or choose one or more genres. A film qualifies if either recorded genre matches; the Unclassified option includes titles without a recorded genre. Genre choices further restrict the selected movie collection, and the eligible movie count updates as you choose. For custom movies, search and select titles in the chosen genres. Choose teams, game mode, difficulty, timer, and questions per team. Start the game and answer using the displayed controls. If there are too few unique questions, choose more movies or genres, mixed difficulty, or fewer teams."
        ],
        [
          "Awards trivia",
          "/trivia/awards",
          "Challenge your knowledge of film awards.",
          "Open Awards Trivia from Trivia Battle. Browse questions from all genres by default or select one or more recorded genres and choose Apply genres. Select All genres to reset. Say your answer before expanding Reveal answer, then explore the movie if you wish."
        ],
        [
          "Classrooms",
          "/classrooms",
          "Private film-study groups for adult learners. School and minor-account safeguards have not yet been reviewed.",
          "Open Explore → Learn & Play → Classrooms. A teacher can create a private classroom and share its access code with adult participants. Students join by code. Teachers manage membership, assign movies, review and grade analyses; class members can use private discussion. Personal ratings remain attached to the member account, and sharing an assignment rating is optional."
        ]
      ]
    },
    {
      "id": "settings",
      "title": "Privacy, account and customization",
      "items": [
        [
          "Profile and discovery",
          "/profile",
          "Manage your public-facing identity and how other members can find you.",
          "In Account Settings, edit your display name and biography. Choose a cinema icon, select a JPEG/PNG/WebP photo under 5 MB (cropped and resized on your device to 96 × 96), enter an HTTPS image URL, or remove the picture. Click Save profile. Your picture follows your account across devices; profile privacy controls who can see it. External image hosts can receive visitor requests. In How Others Can Find Me, choose an optional username and email discovery preference. In Profile Privacy, select who may view your profile details."
        ],
        [
          "Movie rating privacy",
          "/profile#rating-privacy",
          "Choose who may see your ratings separately from your profile photo and biography. Your choice applies to existing and future ratings.",
          "In Account, open Movie Rating Privacy. Select Private (only you), Friends only (accepted friends), Family only (current members of shared family groups), or Public (individual scores visible to all signed-in members). Confirm the choice and save. Community averages include all genuine member ratings regardless of your sharing choice, once three distinct members have rated a film. Only the combined average and count are published; small-group averages may permit inference if other scores are known. If you have a preserved earlier sharing preference, choose a new audience when ready. You can change it at any time; previously downloaded or separately submitted classroom scores are not recalled. Your scoring rubric and rating history are unchanged. If this card reports that sharing is unavailable, the independent controls have not been activated or could not be loaded."
        ],
        [
          "Connection activity privacy",
          "/profile#activity-privacy",
          "Control whether eligible new or edited ratings appear in your connections' activity feeds. Sharing starts off.",
          "Open Account and find Connection Activity Privacy. To enable sharing, confirm the opt-in and select Turn activity sharing on. Your rating audience still applies: private ratings cannot be shown, even when activity sharing is on. Only currently connected friends or family who are allowed to see the rating can receive it in their feed. Turning activity sharing off removes your entries from future feed requests. Re-enabling does not automatically publish older ratings. Hiding the feed in Customize changes only what you see, not what you share. Information already seen or copied by others cannot be recalled."
        ],
        [
          "Customize features",
          "/profile/features",
          "Simplify the site without losing any saved data.",
          "Open the profile menu → Customize Features. In Customize My Movie House, check optional feature groups, panels, activities and poster markers you want visible. Uncheck those you want hidden, then choose Save my layout. Trivia Battle has its own independent setting; Movie of the Month and Movie Nights also require Community. Your signed-in account stores choices across devices. Choose Restore default feature visibility to show all features again. Essential navigation, rating access, collection, watchlist, account, notifications and the guide remain available. Hiding does not delete records, change sharing consent, rating privacy or email subscriptions, or cancel invitations. The welcome checklist has separate hide and reopen controls."
        ],
        [
          "Change password",
          "/profile#password",
          "Keep your account secure.",
          "Enter your current password, new password and confirmation in Account's Change Password section. Submit the change."
        ],
        [
          "Forgot password",
          "/forgot-password",
          "Recover access if you forget your password.",
          "From Sign In, choose Forgot password and enter your account email. Open the newest recovery link in the same browser where you requested it, then choose a new password. Check spam if no email arrives. Delivery may be delayed or rate-limited; check the address and wait before requesting another link. An acknowledgement does not confirm an account exists or that email was delivered. If a link expires or opens in a different browser, request a fresh link."
        ]
      ]
    },
    {
      "id": "mobile",
      "title": "Use Our Movie House on any device",
      "items": [
        [
          "Mobile navigation",
          "/",
          "Use the same account and data on your phone, tablet or computer.",
          "Signed-in phones show Home, My House, Catalog, Collection and More. Expand More for Movie Ownership, My Movie House, Movies, Community, Explore, Learn & Play and Account & Settings. The desktop header shows Home, My Movie House, Movies, Movie Ownership, Community and Explore; Learn & Play is inside Explore. Open the profile menu for Site view: Automatic, Mobile or Desktop. Feature preferences follow your account, while screen layout is device-specific."
        ],
        [
          "About and sources",
          "/about",
          "Learn why the website exists and how its film data and imagery are sourced.",
          "Visit About Our Movie House or Image Credits to learn about the curated classic cinema focus, external sources and reviewed image licenses."
        ],
        [
          "Image credits",
          "/image-credits",
          "Check image attribution and licensing information.",
          "Open Image Credits to see reviewed credits associated with catalog imagery."
        ]
      ]
    }
  ],
  "areas": [
    [
      "Home",
      "Shared welcome, featured film and member discovery."
    ],
    [
      "My Movie House",
      "Personal ratings, diary, recommendations, rankings and milestones."
    ],
    [
      "Movies",
      "Catalog, comparison, selection and member suggestions."
    ],
    [
      "Movie Ownership",
      "Personal and family collections, editions, quick checker and offline tools."
    ],
    [
      "Community",
      "Friends, families, messages, movie nights, ballots, lists and clubs."
    ],
    [
      "Explore",
      "Cinema history, people, awards and editorial collections."
    ],
    [
      "Learn & Play",
      "Trivia, film education and private adult classrooms; reached from Explore and mobile More."
    ],
    [
      "Account, help & system",
      "Profile, privacy, preferences, sign-in, notifications and help."
    ],
    [
      "Administration",
      "Catalog, rights, maintenance, operations and this handbook."
    ]
  ],
  "roadmap": [
    [
      "Priority 1",
      "Verify every route and access role in production; dynamic routes need valid test records."
    ],
    [
      "Priority 2",
      "Review ownership and family sharing end to end, including offline exports and digital editions."
    ],
    [
      "Priority 3",
      "Reconcile image rights, missing images and photo permissions; keep legal approval separate from asset availability."
    ],
    [
      "Priority 4",
      "Expand classroom safeguards before supporting minors or school deployments."
    ],
    [
      "Priority 5",
      "Add administrator-editable workflow verification notes, ownership, timestamps and automatic release reconciliation."
    ],
    [
      "Priority 6",
      "Verify mobile navigation, feature hiding and reconciled member guide instructions in the signed-in browser; maintain guide and database snapshot together."
    ]
  ]
}
$handbook$::jsonb) on conflict (snapshot_id) do update set payload=excluded.payload;
commit;
