import type {MetadataRoute} from "next";
export default function manifest():MetadataRoute.Manifest{
 return {id:"/",name:"Our Movie House",short_name:"Movie House",description:"Classic cinema and your personal movie collection",start_url:"/",scope:"/",display:"standalone",background_color:"#f4efe6",theme_color:"#291b20",icons:[
 {src:"/brand/omh-icon-192.png",sizes:"192x192",type:"image/png",purpose:"any"},
 {src:"/brand/omh-icon-512.png",sizes:"512x512",type:"image/png",purpose:"any"},
 {src:"/brand/omh-maskable-512.png",sizes:"512x512",type:"image/png",purpose:"maskable"}
 ],shortcuts:[{name:"My Movie House",url:"/my-movie-house"},{name:"My Movie Library",url:"/my-movie-house/collection"},{name:"Do I Own It?",url:"/my-movie-house/collection?mode=check"}]};
}
