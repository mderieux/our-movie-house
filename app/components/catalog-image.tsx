"use client";
import {useEffect,useRef,useState} from "react";
import type {ImgHTMLAttributes} from "react";

const placeholder="data:image/svg+xml,"+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 450"><rect width="300" height="450" fill="#242321"/><rect x="14" y="14" width="272" height="422" rx="4" fill="none" stroke="#b69a65" stroke-width="2"/><g text-anchor="middle" fill="#e8d8ad" font-family="Georgia,serif"><text x="150" y="205" font-size="19">OUR MOVIE HOUSE</text><text x="150" y="240" font-size="16">Image unavailable</text></g></svg>');
type Props=Omit<ImgHTMLAttributes<HTMLImageElement>,"src"|"onError"|"onLoad"|"srcSet"> & {src:string|null|undefined; "data-person-id"?:string};
function DisplayImage({src,alt,loading="lazy",decoding="async",...props}:Props){
 const [failed,setFailed]=useState(!src);
 const ref=useRef<HTMLImageElement>(null);
 useEffect(()=>{const img=ref.current;if(img?.complete&&img.naturalWidth===0)setFailed(true);},[]);
 return <img {...props} loading={loading} decoding={decoding} ref={ref} src={failed?placeholder:src??placeholder} alt={failed&&alt?alt+" (image unavailable)":alt??""} onError={()=>{if(!failed)setFailed(true);}}/>;
}
export default function CatalogImage(props:Props){return <DisplayImage key={props.src??""} {...props}/>;}
