"use server";
import {createClient} from "../lib/supabase/server";
import {redirect} from "next/navigation";
import {revalidatePath} from "next/cache";
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const val=(f:FormData,k:string)=>String(f.get(k)??"").trim();
async function run(name:string,args:Record<string,unknown>,path:string,follow=false){const s=await createClient();const {data:{user}}=await s.auth.getUser();if(!user)redirect("/login");const {data,error}=await s.rpc(name,args);revalidatePath("/classrooms");if(error)redirect(path+"?error="+encodeURIComponent("Unable to save. Check your permissions and entries."));redirect(follow&&typeof data==="string"&&uuid.test(data)?"/classrooms/"+data:path+"?saved=1");}
function dest(f:FormData){const c=val(f,"classroom");if(!uuid.test(c))redirect("/classrooms");return "/classrooms/"+c;}
export async function createClass(f:FormData){await run("omh_class_create",{n:val(f,"name"),d:val(f,"description")},"/classrooms",true);}
export async function joinClass(f:FormData){await run("omh_class_join",{k:val(f,"code")},"/classrooms",true);}
export async function rotateCode(f:FormData){await run("omh_class_code",{c:val(f,"classroom"),rotate:true},dest(f));}
export async function manageClassMember(f:FormData){await run("omh_class_member",{c:val(f,"classroom"),u:val(f,"member"),op:val(f,"operation")},val(f,"operation")==="leave"?"/classrooms":dest(f));}
export async function assignMovie(f:FormData){const due=val(f,"due");await run("omh_class_assign",{c:val(f,"classroom"),m:val(f,"movie"),t:val(f,"title"),i:val(f,"instructions"),d:due?due+"T23:59:59Z":null},dest(f));}
export async function submitAnalysis(f:FormData){await run("omh_class_submit",{a:val(f,"assignment"),b:val(f,"analysis"),share:f.has("share")},dest(f));}
export async function gradeAnalysis(f:FormData){const g=val(f,"grade");if(!g||!Number.isFinite(Number(g))||Number(g)<0||Number(g)>100)redirect(dest(f)+"?error=Invalid+grade");await run("omh_class_grade",{a:val(f,"assignment"),u:val(f,"member"),g:Number(g),f:val(f,"feedback")},dest(f));}
export async function postDiscussion(f:FormData){await run("omh_class_post",{c:val(f,"classroom"),b:val(f,"body")},dest(f));}
