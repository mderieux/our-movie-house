import Link from "next/link";
const views=[
 ["collection","My Private Collection","/my-movie-house/collection"],
 ["check","Do I Own It?","/my-movie-house/collection?mode=check"],
 ["family","Family Libraries","/my-movie-house/collection/family"],
] as const;
export default function LibraryNavigation({current}:{current:typeof views[number][0]}){
 return <nav className="omh-library-primary-tabs" aria-label="Movie Ownership views">{views.map(([key,label,href])=><Link key={key} href={href} aria-current={current===key?"page":undefined}>{label}</Link>)}</nav>;
}
