// Shared, non-sensitive presentation settings. No authorization decisions use these.
export const featureGroups=[
 {id:"discover",label:"Discovery tools",description:"Seasonal collections, comparisons, rankings and random movie picker."},
 {id:"history",label:"Cinema history",description:"People of Cinema, timeline and awards."},
 {id:"community",label:"Community",description:"Friends, families, clubs, movie nights, nominations, polls and recommendations."},
 {id:"activities",label:"Learning and games",description:"Film education, classrooms and viewing challenges."},
 {id:"extras",label:"Personal extras",description:"Achievements, annual recap, diary, custom lists and followed performers."},
 {id:"recommendations",label:"Personal movie suggestions",description:"Recommended for me on your personal dashboard."},
 {id:"statistics",label:"Detailed cinema statistics",description:"Genre, decade and viewing statistics on My Movie House."},
 {id:"activity_feed",label:"Connection activity feed",description:"Recent shared ratings in My Connections. Does not change your activity-sharing consent."},
 {id:"home_overview",label:"My Movie House summary counters",description:"Show personal rating, ownership, watchlist and notification counters on My Movie House."},
 {id:"home_watchlist",label:"My Movie House watchlist preview",description:"Show the poster preview on My Movie House; your watchlist remains accessible even when this is off."},
 {id:"home_recent",label:"Recently added movies on Home",description:"Show the recently added movie shelf on your signed-in homepage."},
 {id:"monthly",label:"Movie of the Month",description:"Show monthly ballot shortcuts and summaries. Requires Community; does not change notification preferences."},
 {id:"movie_nights",label:"Movie nights",description:"Show event shortcuts and upcoming movie night summaries. Requires Community; does not change invitations."},
 {id:"trivia",label:"Trivia Battle",description:"Show Trivia Battle shortcuts independently of other learning and games."},
 {id:"poster_owned",label:"Poster icon: Owned",description:"Show an icon on catalog movies in your library."},
 {id:"poster_rated",label:"Poster icon: Rated",description:"Show an icon for your saved movie ratings."},
 {id:"poster_watchlist",label:"Poster icon: Watchlist",description:"Show an icon for movies on your watchlist."},
 {id:"poster_watched",label:"Poster icon: Watched",description:"Show an icon for movies logged in your diary."},
 {id:"poster_rewatch",label:"Poster icon: Would watch again",description:"Show an icon when you marked a movie for rewatching."},
 {id:"poster_family",label:"Poster icon: Family owns it",description:"Show an icon for catalog movies explicitly shared by another member in one of your current family groups."}
] as const;
export type FeatureId=typeof featureGroups[number]["id"];
export type HiddenFeatures=FeatureId[];
export function normalizeHidden(values:unknown[]):HiddenFeatures{
 return featureGroups.map(g=>g.id).filter(id=>values.includes(id));
}
const routes:Record<string,FeatureId>={
 "/discover":"discover","/rankings":"discover","/rankings/people":"discover","/collections":"discover","/compare":"discover","/random":"discover",
 "/people":"history","/timeline":"history","/awards":"history",
 "/my-movie-house/connections":"community","/community":"community","/lists":"community","/movie-of-the-month":"community","/polls":"community","/clubs":"community","/friends":"community","/families":"community","/events":"community","/recommendations":"community",
 "/education":"activities","/classrooms":"activities","/my-movie-house/challenges":"activities",
 "/my-movie-house/achievements":"extras","/my-movie-house/recap":"extras","/my-movie-house/library":"extras","/my-movie-house/following":"extras"
};
export function featureVisible(href:string,hidden:readonly FeatureId[]):boolean{
 const path=href.split(/[?#]/)[0];
 if(path==="/explore")return !hidden.includes("discover")||!hidden.includes("history")||featureVisible("/learn",hidden);
 if(path==="/learn")return !hidden.includes("trivia")||!hidden.includes("activities")||!hidden.includes("extras");
 const group=routes[path];
 const specific:Record<string,FeatureId>={"/discover":"recommendations","/movie-of-the-month":"monthly","/events":"movie_nights","/trivia":"trivia","/trivia/awards":"trivia"};
 const individual=specific[path];
 return (!group||!hidden.includes(group))&&(!individual||!hidden.includes(individual));
}

// Account metadata is user-editable and used only for presentation preferences.
export const featureMetadataKey="omh_hidden_features_v1";
export function resolveHiddenFeatures(accountValue:unknown,legacyValue:unknown[]):HiddenFeatures{
 return normalizeHidden(Array.isArray(accountValue)?accountValue:legacyValue);
}
