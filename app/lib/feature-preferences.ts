// Shared, non-sensitive presentation settings. No authorization decisions use these.
export const featureGroups=[
 {id:"discover",label:"Discovery tools",description:"Seasonal collections, comparisons, rankings and random movie picker."},
 {id:"history",label:"Cinema history",description:"People of Cinema, timeline and awards."},
 {id:"community",label:"Community",description:"Friends, families, clubs, movie nights, nominations, polls and recommendations."},
 {id:"activities",label:"Learning and games",description:"Trivia Battle, film education, classrooms and viewing challenges."},
 {id:"extras",label:"Personal extras",description:"Achievements, annual recap, diary, custom lists and followed performers."},
 {id:"recommendations",label:"Personal movie suggestions",description:"Recommended for me on your personal dashboard."},
 {id:"statistics",label:"Detailed cinema statistics",description:"Genre, decade and viewing statistics on My Movie House."}
] as const;
export type FeatureId=typeof featureGroups[number]["id"];
export type HiddenFeatures=FeatureId[];
export function normalizeHidden(values:unknown[]):HiddenFeatures{
 return featureGroups.map(g=>g.id).filter(id=>values.includes(id));
}
const routes:Record<string,FeatureId>={
 "/rankings":"discover","/rankings/people":"discover","/collections":"discover","/compare":"discover","/random":"discover",
 "/people":"history","/timeline":"history","/awards":"history",
 "/community":"community","/lists":"community","/movie-of-the-month":"community","/polls":"community","/clubs":"community","/friends":"community","/families":"community","/events":"community","/recommendations":"community",
 "/trivia":"activities","/education":"activities","/classrooms":"activities","/my-movie-house/challenges":"activities",
 "/my-movie-house/achievements":"extras","/my-movie-house/recap":"extras","/my-movie-house/library":"extras","/my-movie-house/following":"extras"
};
export function featureVisible(href:string,hidden:readonly FeatureId[]):boolean{
 const path=href.split(/[?#]/)[0];
 const group=routes[path];
 return !group||!hidden.includes(group);
}

// Account metadata is user-editable and used only for presentation preferences.
export const featureMetadataKey="omh_hidden_features_v1";
export function resolveHiddenFeatures(accountValue:unknown,legacyValue:unknown[]):HiddenFeatures{
 return normalizeHidden(Array.isArray(accountValue)?accountValue:legacyValue);
}
