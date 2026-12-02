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
