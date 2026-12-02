import {test} from "node:test";
import assert from "node:assert/strict";
import {filterGenres,genreOptions,unclassifiedGenre} from "../app/trivia/genres.ts";
import {buildQuestions} from "../app/trivia/questions.ts";
const movies=[
 {id:"a",movie_id:"a",title:"A",release_year:1940,genre_1:"Drama",genre_2:" Comedy ",production_studio:null,poster_url:null},
 {id:"b",movie_id:"b",title:"B",release_year:1950,genre_1:"Western",genre_2:"drama",production_studio:null,poster_url:null},
 {id:"c",movie_id:"c",title:"C",release_year:1960,genre_1:null,genre_2:"",production_studio:null,poster_url:null},
 {id:"d",movie_id:"d",title:"D",release_year:1930,genre_1:"Musical",genre_2:null,production_studio:null,poster_url:null}
];
test("all, empty, unclassified and multiple genres with secondary genre match",()=>{
 assert.deepEqual(filterGenres(movies,null),movies);
 assert.deepEqual(filterGenres(movies,[]),[]);
 assert.deepEqual(filterGenres(movies,["drama"]).map(m=>m.id),["a","b"]);
 assert.deepEqual(filterGenres(movies,["comedy","western"]).map(m=>m.id),["a","b"]);
 assert.deepEqual(filterGenres(movies,[unclassifiedGenre]).map(m=>m.id),["c"]);
 assert.equal(genreOptions(movies).filter(g=>g.id==="drama").length,1);
});
test("genre filter intersects a selected movie collection and question sources",()=>{
 const pool=filterGenres(movies.filter(m=>["a","c","d"].includes(m.id)),["drama","western"]);
 assert.deepEqual(pool.map(m=>m.id),["a"]);
 const qs=buildQuestions(pool,[]);
 assert.ok(qs.length>0);assert.ok(qs.every(q=>q.movieId==="a"));
});
