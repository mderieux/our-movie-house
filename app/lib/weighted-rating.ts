// Pure shared rubric math: two-decimal lens scores, three-decimal weighted total.
// Integer arithmetic avoids binary floating-point tie rounding differences with Postgres.
export const ratingWeights={
 story_score:25,performances_score:25,direction_visuals_score:20,
 dialogue_writing_score:15,themes_timelessness_score:10,overall_impression_score:5
} as const;
export type RatingLens=keyof typeof ratingWeights;
export function validLensScore(value:number):boolean{
 return Number.isFinite(value)&&value>=1&&value<=10&&Math.abs(value*100-Math.round(value*100))<1e-8;
}
export function weightedRating(scores:Record<RatingLens,number>):number{
 let units=0;
 for(const key of Object.keys(ratingWeights) as RatingLens[]){
  units+=Math.round(Number(scores[key])*100)*ratingWeights[key];
 }
 return Math.floor((units+5)/10)/1000;
}
