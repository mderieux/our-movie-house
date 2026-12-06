import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const read=p=>readFileSync(p,"utf8");
test("home separates authenticated member experience from public landing",()=>{
 const home=read("app/page.tsx"), member=read("app/components/member-home.tsx");
 assert.ok(home.includes("if(user)return <MemberHome userId={user.id} hidden={hidden} welcome="));
 assert.ok(home.includes('data-home-audience="guest"')&&member.includes('data-home-audience="member"'));
 assert.ok(home.includes("Join free")&&home.includes("Make cinema your own")&&!home.includes('className="omh-mobile-dashboard'));
 assert.ok(!home.includes("loadLibrary")&&!home.includes("Community Top 10")&&!home.includes("Recently Added Movies"));
 assert.ok(home.includes("Shared experiences.")&&home.includes("Create your free account")&&home.includes('"/login?next=%2F#auth-register"')&&home.includes(".slice(0,3)"));
 const header=read("app/components/site-header.tsx"),nav=read("app/components/mobile-navigation.tsx");
 assert.ok(header.includes('if(!user)return <header className="site-header omh-header omh-guest-header">')&&header.includes('MobileNavigation signedIn={false} admin={false}'));
 assert.ok(nav.includes('signedIn?[["Home"')&&nav.includes('["About","/about","i"],["Join free","/login?next=%2F#auth-register","+"]')&&nav.includes('const groups=signedIn?memberGroups.map'));
 assert.ok(read("app/layout.tsx").includes('import "./guest-landing.css";'));
 const personal=read("app/my-movie-house/page.tsx");
 assert.ok(member.includes('from("profiles").select("display_name").eq("id",userId)'));
 for(const table of ["watchlist_items","member_notifications","friend_requests"]){
  const scope=table==="friend_requests"?"to_user_id":"user_id";
  assert.match(personal,new RegExp('from\\("'+table+'"\\)[^\\n]*\\.eq\\("'+scope+'",user.id\\)'));
  assert.ok(!member.includes('from("'+table+'")'),"Personal data belongs on My Movie House");
 }
 assert.ok(personal.includes('if(!user)redirect')&&personal.includes('!hidden.includes("recommendations")')&&personal.includes('!hidden.includes("community")'));
 assert.ok(member.includes('featureVisible(href,hidden)')&&member.includes("topCommunity(films,10)")&&personal.includes("loadOwnRatings()"));
 assert.ok(member.includes('href="/my-movie-house"')&&!member.includes("loadOwnRatings()"));
});

test("invite link shares the public registration URL without automatic friendship",()=>{
 const invite=read("app/components/invite-friends.tsx"),friends=read("app/friends/page.tsx");
 assert.ok(invite.includes("https://www.ourmoviehouse.com/login?next=%2F#auth-register"));
 assert.ok(invite.includes("navigator.share")&&invite.includes("navigator.clipboard.writeText")&&invite.includes("mailto:?subject="));
 assert.ok(!invite.includes("createClient")&&invite.includes("Joining does not automatically add a friend"));
 assert.ok(friends.includes("<InviteFriends/>")&&friends.includes('href="#invite-friends"'));
 assert.ok(friends.includes('action={removeFriendship}')&&read("app/friends/actions.ts").includes('formData.get("confirm")!=="yes"'));
});

test("activity UI uses the restricted RPC and explicit privacy confirmation",()=>{
 const feed=read("app/components/connection-activity.tsx"),profile=read("app/profile/page.tsx"),actions=read("app/profile/actions.ts"),connections=read("app/my-movie-house/connections/page.tsx"),community=read("app/community/page.tsx");
 assert.ok(feed.includes('if(!user)return null')&&feed.includes('rpc("omh_recent_connection_ratings"')&&!feed.includes('from("ratings")'));
 assert.ok(profile.includes('id="activity-privacy"')&&profile.includes('action={updateActivitySharing}')&&actions.includes('formData.get("confirm")!=="yes"'));
 assert.ok(connections.includes('if(!user)redirect')&&connections.includes('const community=featureVisible("/friends",hidden)')&&connections.includes('community&&!hidden.includes("activity_feed")&&<ConnectionActivity'));
 assert.ok(community.includes('href="/my-movie-house/connections"')&&feed.includes('id="connection-activity"'));
});

test("welcome checklist uses account presentation metadata and supports dismiss/reopen",()=>{
 const page=read("app/start/page.tsx"),actions=read("app/start/actions.ts"),lib=read("app/lib/welcome.ts"),home=read("app/components/member-home.tsx");
 assert.ok(page.includes('if(!user)redirect')&&page.includes('action={saveWelcome}')&&page.includes('name="done"'));
 assert.ok(actions.includes('auth.updateUser({data:{[welcomeKey]:next}})')&&actions.includes('auth.getUser()')&&actions.includes('normalizeWelcome'));
 assert.ok(lib.includes('omh_welcome_v1')&&lib.includes('welcomeSteps.map(s=>s.id).filter'));
 assert.ok(home.includes('!welcome.dismissed')&&home.includes('href="/start"')&&home.includes('name="fromHome"'));
});

test("phone installation is the first welcome step",()=>{
 const lib=read("app/lib/welcome.ts");
 assert.match(lib,/welcomeSteps=\[\s*\{id:"install"/);
});

test("optional homepage panels and individual activities respect account preferences",()=>{
 const home=read("app/components/member-home.tsx"),community=read("app/community/page.tsx"),personal=read("app/my-movie-house/page.tsx"),connections=read("app/my-movie-house/connections/page.tsx"),learn=read("app/learn/page.tsx"),explore=read("app/explore/page.tsx");
 assert.ok(home.includes('const recentVisible=!hidden.includes("home_recent")')&&home.includes('recentVisible&&<RecentFilmsCarousel>'));
 for(const id of ["home_overview","home_watchlist"])assert.ok(personal.includes('!hidden.includes("'+id+'")&&<'));
 assert.ok(connections.includes('community&&!hidden.includes("activity_feed")&&<ConnectionActivity'));
 assert.ok(home.includes('monthlyVisible=featureVisible("/movie-of-the-month",hidden)')&&home.includes('monthlyVisible?s.from("omh_monthly_ballots")')&&home.includes('featureVisible(href,hidden)'));
 assert.ok(community.includes('monthlyVisible&&<section')&&community.includes('featureVisible("/events",hidden)&&<section'));
 assert.ok(personal.includes('featureVisible("/events",hidden)&&<section'));
 assert.ok(learn.includes('href:"/trivia"')&&learn.includes('featureVisible(item.href,hidden)')&&explore.includes('"/learn"')&&explore.includes('featureVisible(href,hidden)'));
 const settings=read("app/profile/features/page.tsx");
 assert.ok(settings.includes("Customize My Movie House")&&settings.includes("sections.map(section")&&settings.includes("defaultChecked={!hidden.includes(g.id)}")&&settings.includes("action={saveFeatures}"));
});

test("handbook documents member experience and installation first",()=>{
 const guide=read("app/guide/page.tsx");
 assert.ok(guide.indexOf('"Add Our Movie House to your phone"')<guide.indexOf('"Explore without joining"'));
 for(const path of ["/start","/friends#invite-friends","/my-movie-house/connections#connection-activity","/profile#activity-privacy","/profile/features"])assert.ok(guide.includes('"'+path+'"'));
 assert.ok(guide.includes("Customize My Movie House")&&guide.includes("Sharing starts off")&&guide.includes("not an automatic friendship"));
});

test("trivia genre controls filter existing movie pools and guide explains both games",()=>{
 const game=read("app/trivia/TriviaGame.tsx"),awards=read("app/trivia/awards/page.tsx"),guide=read("app/guide/page.tsx");
 assert.ok(game.includes('useState<string[]|null>(null)')&&game.includes('filterGenres(movies,selectedGenres)')&&game.includes('genrePool.filter')&&game.includes('buildQuestions(pool,credits,curated)'));
 assert.ok(awards.includes('filterGenres(movies,selected)')&&awards.includes('name="genre"')&&awards.includes('Apply genres'));
 assert.ok(guide.includes('A film qualifies if either recorded genre matches')&&guide.includes('choose Apply genres'));
});

 test("member navigation prioritizes daily actions over occasional tools",()=>{
 const header=read("app/components/site-header.tsx"),mobile=read("app/components/mobile-navigation.tsx"),home=read("app/components/member-home.tsx"),dash=read("app/my-movie-house/page.tsx"),community=read("app/community/page.tsx");
 const nav=header.split('aria-label="Main navigation"').at(-1);
 const ordered=(source,...labels)=>{const positions=labels.map(label=>source.indexOf(label));assert.ok(positions.every((p,i)=>p>=0&&(i===0||p>positions[i-1])), "Expected order: "+labels.join(" → "));};
 ordered(nav,">Home</Link>",">My Movie House</Link>",">Movies</Link>",">Movie Ownership</Link>",">Community</Link>",">Explore</Link>");
 const tabs=mobile.split("const tabs:Item[]=").at(-1).split("return <div")[0];
 ordered(tabs,'["Home"','["My House"','["Catalog"','["Collection"');
 ordered(mobile,'title:"Movie Ownership"','title:"My Movie House"','title:"Movies"','title:"Community"','title:"Explore"','title:"Learn & Play"','title:"Account & Settings"');
 ordered(home,"Community Top 10","<RecentFilmsCarousel>","<h2>Enjoy cinema together</h2>","<summary>");
 ordered(dash,'aria-label="Movie Ownership shortcuts"',"My highest-rated movies","<summary>My Everyday Tools</summary>","Annual cinema recap");
 ordered(community,"<h2>My people</h2>","<h2>Movie Nights</h2>","<h2>Movie of the Month</h2>","<summary>More community activities</summary>");
 assert.ok(mobile.includes('["Classrooms","/classrooms"')&&read("app/explore/page.tsx").includes('"/learn"'));
});

 test("public catalog query selects valid public movie fields and landing includes weekly feature",()=>{
 const cache=read("app/lib/public-catalog-cache.ts"), home=read("app/page.tsx");
 const selected=cache.match(/\.from\("movies"\)\.select\("([^"]+)"\)/)?.[1];
 assert.ok(selected,"Public catalog select is present");
 assert.deepEqual(selected.split(","),["id","title","release_year","poster_url","genre_1","genre_2","runtime_minutes","created_at"]);
 assert.ok(home.includes("getMovies()")&&home.includes("Movie of the Week")&&home.includes("featured&&<Link")&&home.includes("pinned??selectWeeklyFilm(pool)")&&read("app/components/member-home.tsx").includes("pinned??selectWeeklyFilm(pool)"));
 });

 test("every current catalog film has original normal and biblical discussion prompts",()=>{
 const source=read("app/events/catalog-discussion-guide.ts");
 const marker="const guides:Record<string,CatalogDiscussionGuide>=";
 const offset=source.indexOf(marker);assert.ok(offset>=0,"Guide dictionary declaration missing");
 const start=offset+marker.length,end=source.indexOf(";\nexport function catalogDiscussionGuide",start);
 assert.ok(start>0&&end>start);const guides=JSON.parse(source.slice(start,end));
 assert.deepEqual(Object.keys(guides).sort(),["12 angry men","a raisin in the sun","arsenic and old lace","ball of fire","bend of the river","brewster's millions","bringing up baby","casablanca","charade","christmas in connecticut","citizen kane","dark victory","dial m for murder","double indemnity","friendly persuasion","gone with the wind","harvey","hatari!","high noon","his girl friday","holiday","holiday inn","hondo","how the west was won","in a lonely place","it happened one night","it's a wonderful life","laura","made for each other","mclintock!","meet john doe","mr. deeds goes to town","mr. smith goes to washington","my darling clementine","my favorite wife","my foolish heart","my man godfrey","north by northwest","notorious","on the waterfront","only angels have wings","penny serenade","rear window","red river","remember the night","rio bravo","roman holiday","rope","sahara","sergeant york","seven brides for seven brothers","shadow of a doubt","shane","singin' in the rain","sorry, wrong number","stage door","stagecoach","stella dallas","the african queen","the awful truth","the best years of our lives","the big heat","the big sleep","the far country","the fbi story","the grapes of wrath","the heiress","the magnificent seven","the maltese falcon","the man who shot liberty valance","the million pound note","the more the merrier","the naked spur","the philadelphia story","the quiet man","the searchers","the shop around the corner","the strange love of martha ivers","the thin man","the treasure of the sierra madre","to catch a thief","to kill a mockingbird","tomorrow is forever","twentieth century","vertigo","where eagles dare","white christmas","you can't take it with you"]);
 for(const [title,g] of Object.entries(guides))for(const list of [g.before,g.after,g.biblical.scripture,g.biblical.before,g.biblical.after]){assert.ok(Array.isArray(list)&&list.length>=2&&list.length<=10,title);assert.ok(list.every(q=>typeof q==="string"&&q.length>0&&q.length<=400),title);}
 assert.ok(read("app/events/BeyondTheScreen.tsx").includes("catalogDiscussionGuide(title)")&&read("app/events/biblical-guide.ts").includes("catalogDiscussionGuide(title)"));
 });

 test("email invite pages share movie night activities and keep calendar controls near event details",()=>{
 const guest=read("app/events/guest/[token]/page.tsx"),member=read("app/events/page.tsx");
 assert.ok(guest.indexOf("Add to Calendar")<guest.indexOf("<GuestRoster"));
 assert.ok(member.indexOf("<CalendarOptions id=")<member.indexOf("<GuestRoster"));
 for(const name of ["<BeyondTheScreen","<HollywoodExperience","Post-Movie Trivia","A Taste of Hollywood"])assert.ok(guest.includes(name)&&member.includes(name),name);
 const valid=guest.indexOf("const {s,guest,event}=r;");assert.ok(valid>guest.indexOf("if(!r)return <main"));
 for(const table of ["omh_film_experiences","movie_credits","omh_film_trivia"]){const query=guest.split('s.from("'+table+'")')[1];assert.ok(query&&query.split("\n")[0].includes('.eq("movie_id",event.movie_id)'));}
 assert.ok(guest.includes('screeningEnded?s.from("omh_film_trivia")')&&guest.includes('!event.cancelled&&<HollywoodExperience'));
 });

 test("notification archives are personal, reversible and excluded from unread badges",()=>{
 const page=read("app/notifications/page.tsx"),actions=read("app/notifications/actions.ts");
 assert.ok(page.includes('filter==="archived"?query.not("archived_at","is",null):query.is("archived_at",null)'));
 assert.ok(page.includes("Restore to Inbox")&&page.includes("setNotificationArchived"));
 assert.ok(actions.includes('update({archived_at:archive?new Date().toISOString():null}).eq("user_id",user.id).eq("id",id)'));
 assert.ok(actions.includes('else update=update.is("archived_at",null)'));
 for(const path of ["app/components/site-header.tsx","app/my-movie-house/page.tsx","app/my-movie-house/connections/page.tsx","app/notifications/page.tsx"])assert.ok(read(path).includes('.is("archived_at",null)'));
 });

 test("member discovery and request controls are explicit and pending requests can be cancelled by sender",()=>{
 const profile=read("app/profile/page.tsx"),actions=read("app/profile/actions.ts"),friends=read("app/friends/page.tsx"),send=read("app/friends/actions.ts");
 assert.ok(profile.includes('name="memberDiscoverable"')&&profile.includes('name="acceptsFriendRequests"')&&profile.includes("omh_get_my_contact_settings"));
 assert.ok(actions.includes("member_discoverable:memberDiscoverable")&&actions.includes("accepts_friend_requests:acceptsFriendRequests"));
 assert.ok(friends.includes("Cancel request")&&send.includes('.delete().eq("id",id).eq("from_user_id",user.id).eq("status","pending")'));
 });

 test("friend watchlist and collection sharing is opt-in and scoped to accepted friendships",()=>{
 const profile=read("app/profile/page.tsx"),actions=read("app/profile/actions.ts"),member=read("app/members/[id]/page.tsx");
 assert.ok(profile.includes('name="shareWatchlist"')&&profile.includes('name="shareCollection"')&&profile.includes("Both are off by default"));
 assert.ok(actions.includes('share_watchlist_with_friends:formData.get("shareWatchlist")==="on"'));
 assert.ok(member.includes('const sharing=friend?await supabase.rpc("omh_friend_library_preferences"')&&member.includes('p_kind:"watchlist"')&&member.includes('p_kind:"collection"'));
 });
