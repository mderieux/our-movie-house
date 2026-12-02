import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const read=p=>readFileSync(p,"utf8");
test("home separates authenticated member experience from public landing",()=>{
 const home=read("app/page.tsx"), member=read("app/components/member-home.tsx");
 assert.ok(home.includes("if(user)return <MemberHome userId={user.id} hidden={hidden}/>"));
 assert.ok(home.includes('data-home-audience="guest"')&&member.includes('data-home-audience="member"'));
 assert.ok(home.includes("Join free")&&home.includes("Make cinema your own")&&!home.includes('className="omh-mobile-dashboard'));
 for(const table of ["profiles","watchlist_items","member_notifications","friend_requests"]) assert.match(member,new RegExp('from\\("'+table+'"\\)'));
 assert.ok(member.includes('.eq("user_id",userId)')&&member.includes('.eq("to_user_id",userId)'));
 assert.ok(member.includes('featureVisible(href,hidden)')&&member.includes('!hidden.includes("recommendations")')&&member.includes('!hidden.includes("community")'));
 assert.ok(member.includes("loadOwnRatings()")&&member.includes("topCommunity(films,10)"));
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
 const feed=read("app/components/connection-activity.tsx"),profile=read("app/profile/page.tsx"),actions=read("app/profile/actions.ts"),home=read("app/components/member-home.tsx"),community=read("app/community/page.tsx");
 assert.ok(feed.includes('if(!user)return null')&&feed.includes('rpc("omh_recent_connection_ratings"')&&!feed.includes('from("ratings")'));
 assert.ok(profile.includes('id="activity-privacy"')&&profile.includes('action={updateActivitySharing}')&&actions.includes('formData.get("confirm")!=="yes"'));
 assert.ok(home.includes('communityVisible&&<ConnectionActivity')&&community.includes('user&&!hidden.includes("community")&&<ConnectionActivity'));
});
