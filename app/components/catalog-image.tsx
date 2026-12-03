"use client";
import {useEffect,useRef,useState} from "react";
import type {ImgHTMLAttributes} from "react";

const placeholder="data:image/svg+xml,"+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 450"><rect width="300" height="450" fill="#242321"/><rect x="14" y="14" width="272" height="422" rx="4" fill="none" stroke="#b69a65" stroke-width="2"/><g text-anchor="middle" fill="#e8d8ad" font-family="Georgia,serif"><text x="150" y="205" font-size="19">OUR MOVIE HOUSE</text><text x="150" y="240" font-size="16">Image unavailable</text></g></svg>');
type Props=Omit<ImgHTMLAttributes<HTMLImageElement>,"src"|"onError"|"onLoad"|"srcSet"> & {src:string|null|undefined; thumbnailWidth?:330|500; "data-person-id"?:string};
// Only opt-in gallery images use standard Wikimedia thumbnail widths.
function thumbnailUrl(src:Props["src"],width:Props["thumbnailWidth"]){
 if(!src||!width)return src;
 try{
  const u=new URL(src);
  const match=u.pathname.match(/^\/wikipedia\/(commons|en)\/([a-f0-9])\/([a-f0-9]{2})\/([^/]+\.(?:jpe?g|png))$/i);
  if(u.protocol!=="https:"||u.hostname!=="upload.wikimedia.org"||u.port||u.username||u.password||u.search||u.hash||!match)return src;
  const [,wiki,one,two,file]=match;
  return "https://thumb.wikimedia.org/wikipedia/"+wiki+"/thumb/"+one+"/"+two+"/"+file+"/"+width+"px-"+file;
 }catch{return src;}
}
function DisplayImage({src,thumbnailWidth,alt,loading="lazy",decoding="async",...props}:Props){
 const preferred=thumbnailUrl(src,thumbnailWidth);
 const [useOriginal,setUseOriginal]=useState(false);
 const [failed,setFailed]=useState(!src);
 const recover=()=>{if(preferred!==src&&!useOriginal)setUseOriginal(true);else setFailed(true);};
 const ref=useRef<HTMLImageElement>(null);
 useEffect(()=>{const img=ref.current;if(img?.complete&&img.naturalWidth===0)recover();},[]);
 return <img {...props} loading={loading} decoding={decoding} ref={ref} src={failed?placeholder:(useOriginal?src:preferred)??placeholder} alt={failed&&alt?alt+" (image unavailable)":alt??""} onError={()=>{if(!failed)recover();}}/>;
}
export default function CatalogImage(props:Props){return <DisplayImage key={(props.src??"")+":"+String(props.thumbnailWidth??"original")} {...props}/>;}
