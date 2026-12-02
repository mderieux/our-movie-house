// Presentation only; never use this metadata for authorization or activity consent.
export const welcomeKey="omh_welcome_v1";
export const welcomeSteps=[
 {id:"discover",title:"Discover a movie",description:"Explore the classic catalog and choose a film you love.",href:"/movies"},
 {id:"rate",title:"Learn the rating rubric",description:"Understand the six weighted categories, then open a movie and rate it.",href:"/education"},
 {id:"watchlist",title:"Plan your next movie",description:"Open a movie and add it to your personal watchlist.",href:"/watchlist"},
 {id:"collection",title:"Build your movie collection",description:"Record a movie you own, including DVD, Blu-ray or digital editions.",href:"/my-movie-house/collection"},
 {id:"privacy",title:"Review your privacy settings",description:"Choose your rating audience and decide whether to share activity. Nothing here changes those choices.",href:"/profile#rating-privacy"},
 {id:"friends",title:"Connect with friends",description:"Find an existing member or share a free registration invitation.",href:"/friends"},
 {id:"layout",title:"Make the website your own",description:"Hide features you do not use; your preferences follow your account.",href:"/profile/features"},
 {id:"install",title:"Add Our Movie House to your phone",description:"Optional: install a home-screen shortcut for quick access.",href:"/install"},
] as const;
export function normalizeWelcome(value:unknown){
 const v=value&&typeof value==="object"&&!Array.isArray(value)?value as Record<string,unknown>:{};
 const done=Array.isArray(v.done)?v.done:[];
 return {done:welcomeSteps.map(s=>s.id).filter(id=>done.includes(id)),dismissed:v.dismissed===true};
}
