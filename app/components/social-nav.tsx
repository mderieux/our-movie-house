import Link from "next/link";
import {getHiddenFeatures} from "../lib/feature-preferences-server";
import {featureVisible} from "../lib/feature-preferences";
import {createClient} from "../lib/supabase/server";
const destinations=[["My Connections","/my-movie-house/connections"],["Our Community","/community"],["Friends","/friends"],["Family groups","/families"],["Recommendations","/recommendations"],["Movie nights","/events"],["Notifications","/notifications"]] as const;
export default async function SocialNav({current}:{current:string}){
 const s=await createClient();const {data:{user}}=await s.auth.getUser();if(!user)return null;
 const hidden=await getHiddenFeatures(user);
 return <details className="omh-quiet-navigation"><summary>More community tools</summary><nav className="omh-social-nav" aria-label="Community navigation">{destinations.filter(([,href])=>href===current||featureVisible(href,hidden)).map(([name,href])=><Link key={href} href={href} aria-current={href===current?"page":undefined} prefetch={false}>{name}</Link>)}</nav></details>;
}
