import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
test("shared mobile presentation is loaded after base styles",()=>{
 const layout=read("app/layout.tsx");
 assert.ok(layout.includes('import "./globals.css";'));
 assert.ok(layout.indexOf('import "./mobile-pages.css";')>layout.indexOf('import "./globals.css";'));
});
test("automatic and explicit mobile views have matching shared rules, with desktop excluded",()=>{
 const css=read("app/mobile-pages.css");
 const forced=css.split("@media screen {")[1].split("@media screen and (max-width:750px)")[0].trim().slice(0,-1).trim().replaceAll("html[data-omh-view=mobile]","VIEW");
 const automatic=css.split("@media screen and (max-width:750px) {")[1].trim().slice(0,-1).trim().replaceAll("html:not([data-omh-view=desktop])","VIEW");
 assert.equal(forced,automatic);
 for(const selector of [".omh-film-body",".account-grid",".omh-community-grid",".omh-admin-form-grid",".omh-copy-form-grid",".rating-slider-row"])assert.ok(forced.includes(selector));
});
test("ownership workflow retains format context, existing actions and offline access",()=>{
 const page=read("app/my-movie-house/collection/page.tsx");
 const actions=read("app/my-movie-house/collection/actions.ts");
 assert.equal((page.match(/<Context film=\{t\} mode=\{mode\} q=\{q\} format=\{format\}\/\>/g)||[]).length,4);
 assert.ok(actions.includes("ownershipFormats.some(v=>v===filter)"));
 assert.ok(page.includes('href={path+"/offline"} download'));
 assert.ok(page.includes('name="confirm" value="yes" required'));
 assert.ok(page.includes('id="ownership-results"'));
});

test("movie quick actions use real section anchors and saved rating returns to confirmation",()=>{
 const page=read("app/movies/[id]/page.tsx");
 const form=read("app/movies/[id]/RatingForm.tsx");
 const actions=read("app/movies/[id]/actions.ts");
 assert.ok(page.includes('href="#personal-rating"'));
 assert.ok(page.includes('href="#movie-watchlist"'));
 assert.ok(form.includes('id="personal-rating"'));
 assert.ok(page.includes('id="movie-watchlist"'));
 assert.ok(page.includes('id="rating-saved"'));
 assert.ok(actions.includes('#rating-saved'));
 assert.ok(form.includes('useFormStatus()'));
 assert.ok(form.includes('step="0.01"'));
});

test("collection carousel retains private rating scope, alternate views and opt-in feedback",()=>{
 const page=read("app/my-movie-house/collection/page.tsx");
 const view=read("app/my-movie-house/collection/collection-views.tsx");
 assert.ok(page.includes('.from("ratings").select("movie_id,score").eq("user_id",user.id)'));
 assert.ok(page.includes("<CollectionViews"));
 assert.ok(view.includes('useState<View>("list")')&&view.includes('const viewKey="omh-collection-view-v2-"+mode')&&view.includes('pref==="carousel"||pref==="grid"||pref==="list"'));
 assert.ok(view.includes('setTimeout(navigate,250)')&&view.includes('router.replace(target,{scroll:false})'));
 assert.ok(view.includes('if(detail||!items.length)return <>{children}</>'));
 assert.ok(view.includes('useState(false),[vibration,setVibration]=useState(false)'));
 assert.ok(view.includes('if(armed.current)tick()'));
 assert.ok(view.includes('navigator.vibrate(8)'));
 assert.ok(read("app/collection-views.css").includes("scroll-snap-type:x mandatory"));
});

 test("community mobile links target existing sections and nomination keeps original form field",()=>{
 const friends=read("app/friends/page.tsx"),family=read("app/families/[groupId]/page.tsx"),monthly=read("app/movie-of-the-month/page.tsx"),picker=read("app/movie-of-the-month/nomination-picker.tsx");
 for(const id of ["friend-search","friend-requests","my-friends"])assert.ok(friends.includes('id="'+id+'"'));
 for(const id of ["friend-search","friend-requests"])assert.ok(friends.includes('href="#'+id+'"'));
 for(const id of ["family-members","family-watchlist"])assert.ok(family.includes('href="#'+id+'"')&&family.includes('id="'+id+'"'));
 assert.ok(read("app/families/FamilyRatings.tsx").includes('id="family-ratings"'));
 assert.ok(monthly.includes('action={monthlyMemberAction}')&&monthly.includes('<NominationPicker'));
 assert.ok(picker.includes('name="movie" required')&&picker.includes('f.id===selected'));
});

test("mobile account and event shortcuts retain existing actions and trivia TV mode",()=>{
 const profile=read("app/profile/page.tsx"),events=read("app/events/page.tsx"),notifications=read("app/notifications/page.tsx"),game=read("app/trivia/TriviaGame.tsx");
 for(const id of ["profile-ratings","profile-account","privacy","password","discovery"])assert.ok(profile.includes('id="'+id+'"'));
 for(const id of ["profile-account","privacy-summary","notification-settings","password","display-settings"])assert.ok(profile.includes('"#'+id+'"')&&profile.includes('id="'+id+'"'));
 assert.ok(events.includes('href="#event-plan"')&&events.includes('id="event-plan"')&&events.includes('id={section.id}'));
 for(const id of ["event-upcoming","event-past"])assert.ok(events.includes('id:"'+id+'"'));
 assert.ok(events.includes('action={respondToMovieNight}')&&events.includes('name="response"'));
 assert.ok(notifications.includes('action={markNotificationsRead}')&&notifications.includes('action={saveMonthlyEmailPreference}'));
 assert.ok(game.includes('omh-trivia-tv')&&game.includes('className="omh-trivia-answers"'));
 assert.ok(read("app/mobile-pages.css").includes('.omh-trivia-game:not(.omh-trivia-tv)'));
});

test("admin mobile scope and dashboard shortcuts preserve existing edit and activity routes",()=>{
 const layout=read("app/admin/layout.tsx"),page=read("app/admin/page.tsx"),activity=read("app/admin/activity/page.tsx"),images=read("app/admin/wikidata/images/page.tsx"),css=read("app/admin/mobile-admin.css");
 assert.ok(layout.includes('className="omh-admin-area"')&&layout.includes('{children}')&&layout.includes('import "./mobile-admin.css"'));
 for(const id of ["admin-movies","admin-catalog","admin-import","admin-quality","admin-members","admin-operations"])assert.ok(page.includes('href="#'+id+'"')&&page.includes('id="'+id+'"'));
 assert.ok(page.includes('/admin/movies/new')&&page.includes('/admin/movies/'));
 assert.ok(activity.includes('role="region" aria-label="Administration activity records" tabIndex={0}'));
 assert.ok(images.includes('className="omh-admin-image-options"'));
 const [forced,automatic]=css.split("@media screen and (max-width:750px) {");
 assert.equal(forced.split("@media screen {")[1].trim().replaceAll("html[data-omh-view=mobile]","VIEW"),automatic.trim().replaceAll("html:not([data-omh-view=desktop])","VIEW"));
});

test("discovery and classroom mobile controls retain navigation and permission gates",()=>{
 const people=read("app/people/page.tsx"),timeline=read("app/timeline/timeline.tsx"),classroom=read("app/classrooms/[id]/page.tsx"),activity=read("app/admin/activity/page.tsx");
 assert.ok(people.includes('className="omh-people-grid"')&&people.includes('group.people.map')&&people.includes('visibleGroups.map')&&people.includes('aria-label="Browse people by last name"')&&people.includes('new URLSearchParams({q,role,')&&people.includes('prefetch={false}'));
 assert.ok(timeline.includes('role="region" aria-label={g.label+" film timeline"} tabIndex={0}')&&timeline.includes('?from=timeline'));
 for(const id of ["class-assignments","class-discussion","class-management","class-assign"])assert.ok(classroom.includes('href="#'+id+'"')&&classroom.includes('id="'+id+'"'));
 assert.ok(classroom.includes('teacher&&!c.archived')&&classroom.includes('action={submitAnalysis}')&&classroom.includes('action={gradeAnalysis}'));
 assert.ok(activity.includes('filters.</p>:<><p className="omh-mobile-table-note"')&&activity.includes('</tbody></table></div></>}'));
 assert.ok(read("app/layout.tsx").includes('import "./mobile-discovery.css"'));
});

test("mobile member pages preserve auth, list privacy and ownership export actions",()=>{
 const login=read("app/login/page.tsx"),dashboard=read("app/my-movie-house/page.tsx"),library=read("app/my-movie-house/library/page.tsx"),watchlist=read("app/watchlist/page.tsx"),portability=read("app/my-movie-house/collection/portability/page.tsx");
 for(const id of ["auth-signin","auth-register","auth-confirmation"])assert.ok(login.includes('href="#'+id+'"')&&login.includes('id="'+id+'"'));
 for(const action of ["signIn","signUp","resendConfirmation"])assert.ok(login.includes('action={'+action+'}'));
 assert.ok(dashboard.includes('featureVisible(href,hidden)')&&dashboard.includes('!hidden.includes("recommendations")'));
 assert.ok(library.includes('name="confirm" value="yes" required')&&library.includes('action={setListVisibility}'));
 assert.ok(watchlist.includes('action={removeFromWatchlist}'));
 assert.ok(portability.includes('/collection/offline" download')&&portability.includes('<ImportForm/>'));
 assert.ok(read("app/layout.tsx").includes('import "./mobile-member-pages.css"'));
});

test("secondary mobile shortcuts respect private titles and member visibility",()=>{
 const titles=read("app/my-movie-house/personal-titles/page.tsx"),member=read("app/members/[id]/page.tsx"),compare=read("app/compare/page.tsx");
 for(const id of ["private-add","private-titles","private-requests"])assert.ok(titles.includes('href="#'+id+'"')&&titles.includes('id="'+id+'"'));
 assert.ok(titles.includes('action={requestPublication}')&&titles.includes('name="confirm" type="checkbox" value="yes" required'));
 assert.ok(member.includes('together=friend&&(recommendVisible||eventsVisible)')&&member.includes('recommendVisible=featureVisible("/recommendations",hidden)')&&member.includes('eventsVisible=featureVisible("/events",hidden)'));
 assert.ok(member.includes('{together&&<a href="#member-together"')&&member.includes('{together && <section id="member-together"')&&member.includes('<a href="#member-stats"')&&member.includes('{profile&&<a href="#member-mutual"'));
 assert.ok(!member.includes('profile?loadRatings')&&member.includes('loadRatings(id)')&&member.includes('{profile&&<section id="member-mutual"'));
 assert.ok(member.includes('role="region" aria-label="Shared movie rating comparison" tabIndex={0}'));
 assert.ok(compare.includes('role="region" aria-label="Six-category movie rating comparison" tabIndex={0}'));
 assert.ok(read("app/layout.tsx").includes('import "./mobile-secondary.css"'));
});

 test("friend action groups span the full mobile card and outgoing requests use avatar and identity columns",()=>{
 const css=read("app/mobile-pages.css"),design=read("app/design-consistency.css"),friends=read("app/friends/page.tsx");
 assert.equal((css.match(/\.friend-row > :is\(\.friend-row-action,\.omh-friend-tools,form\) \{ grid-column:1\/-1;/g)||[]).length,2);
 assert.ok(design.includes(".omh-accepted-friend>.omh-friend-tools{grid-column:1/-1"));
 assert.ok(friends.includes('className="friend-row omh-accepted-friend"')&&friends.includes('Pending acceptance</small></div><div className="friend-row-action">'));
 });
