// Use a calendar week in Eastern time, not an elapsed UTC seven-day interval.
// UTC numbers below represent civil dates only, avoiding DST-related 23/25-hour days.
const dayMs=86_400_000;
const weekMs=7*dayMs;
const firstSunday=Date.UTC(1970,0,4);
const easternDate=new Intl.DateTimeFormat("en-US",{
 timeZone:"America/New_York",year:"numeric",month:"2-digit",day:"2-digit"
});
function easternCivilDay(date:Date):number{
 const parts=easternDate.formatToParts(date);
 const get=(type:string)=>Number(parts.find(part=>part.type===type)?.value);
 return Date.UTC(get("year"),get("month")-1,get("day"));
}
export function sundayWeekStart(now:Date=new Date()):number{
 const today=easternCivilDay(now);
 return today-new Date(today).getUTCDay()*dayMs;
}
type WeeklyFilm={id:string;created_at?:string|null};
export function selectWeeklyFilm<T extends WeeklyFilm>(films:readonly T[],now:Date=new Date()):T|null{
 const start=sundayWeekStart(now);
 // Legacy records without a creation timestamp predate the recent-additions feature.
 // Newly imported films become eligible at the next Sunday, preventing a midweek reshuffle.
 const eligible=films.filter(film=>{
  if(film.created_at==null)return true;
  const created=new Date(film.created_at);
  return Number.isFinite(created.getTime())&&easternCivilDay(created)<start;
 }).sort((a,b)=>a.id.localeCompare(b.id));
 if(!eligible.length)return null;
 const week=Math.floor((start-firstSunday)/weekMs);
 return eligible[((week%eligible.length)+eligible.length)%eligible.length];
}
