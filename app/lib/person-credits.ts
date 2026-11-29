import {createClient} from "./supabase/server";
export type CinemaPerson={id:string;person_id:string;name:string;photo_url:string|null};
export type CinemaCredit={person_id:string;movie_id:string;credit_type:string|null};
export async function loadCinemaCredits(){
 const s=await createClient();const people:CinemaPerson[]=[];const credits:CinemaCredit[]=[];
 for(let offset=0;;offset+=500){const {data,error}=await s.from("people").select("id,person_id,name,photo_url").order("id").range(offset,offset+499);if(error)throw error;people.push(...(data??[]));if((data??[]).length<500)break;}
 for(let offset=0;;offset+=500){const {data,error}=await s.from("movie_cast").select("person_id,movie_id,credit_type").order("id").range(offset,offset+499);if(error)throw error;credits.push(...(data??[]));if((data??[]).length<500)break;}
 return {people,credits};
}
export function cinemaRole(value:string|null):"performer"|"director"|null{
 const role=(value??"").trim().toLowerCase();
 if(["actor","actress","lead actor","lead actress","supporting actor","supporting actress","voice actor","voice actress","performer"].includes(role))return "performer";
 if(["director","co-director","co director","film director"].includes(role))return "director";
 return null;
}
