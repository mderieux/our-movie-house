// Use the same two recorded catalog genres as the Movies page.
export type GenreMovie={genre_1?:string|null;genre_2?:string|null};
export const unclassifiedGenre="__unclassified__";
export function movieGenres(movie:GenreMovie):string[]{
 const genres=[...new Set([movie.genre_1,movie.genre_2].map(g=>g?.trim().toLowerCase()??"").filter(Boolean))];
 return genres.length?genres:[unclassifiedGenre];
}
export function genreOptions(movies:GenreMovie[]){
 const labels=new Map<string,string>();
 for(const movie of movies)for(const raw of [movie.genre_1,movie.genre_2]){
  const label=raw?.trim();if(label&&!labels.has(label.toLowerCase()))labels.set(label.toLowerCase(),label);
 }
 if(movies.some(m=>movieGenres(m).includes(unclassifiedGenre)))labels.set(unclassifiedGenre,"Unclassified");
 return [...labels].map(([id,label])=>({id,label})).sort((a,b)=>a.label.localeCompare(b.label));
}
// null means no restriction, an empty selection means no movies.
export function filterGenres<T extends GenreMovie>(movies:T[],selected:readonly string[]|null):T[]{
 if(selected===null)return movies;
 const allowed=new Set(selected);
 return movies.filter(movie=>movieGenres(movie).some(g=>allowed.has(g)));
}
