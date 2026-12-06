export const ownershipFormats=["4K UHD","Blu-ray","DVD","Digital","VHS","LaserDisc","HD DVD","Betamax","Other"] as const;
export type OwnedTitle={kind:"catalog"|"personal";film_id:string;title:string;release_year:number|null;edition_count:number;copy_count:number;formats:string[]};
export type OwnedEdition={kind:"catalog"|"personal";film_id:string;record_key:string;edition_id:string|null;format:string;edition:string|null;quantity:number;acquired_on:string|null;distributor:string|null;barcode:string|null;location:string|null;notes:string|null};
export type OwnershipStats={films:number;editions:number;copies:number;physical_copies:number};
export const uuidPattern=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const digitalPlatforms=["Fandango at Home (Vudu)","Amazon Prime Video","Apple TV","Movies Anywhere","Google TV / YouTube","Microsoft Movies & TV","Plex / Personal digital files","Other"] as const;
export const digitalQualities=["Unknown","SD","HD","HDX","4K UHD"] as const;
export const digitalCompatibility=["Unknown","Yes","No"] as const;
export function readDigitalEdition(edition:string|null|undefined){
 const raw=edition??"";
 const match=/^Platform: ([^|]*) \| Quality: ([^|]*) \| Movies Anywhere: ([^|]*)(?: \| Edition: ([\s\S]*))?$/.exec(raw);
 return match?{platform:match[1].trim(),quality:match[2].trim(),compatible:match[3].trim(),edition:match[4]??""}:{platform:"",quality:"Unknown",compatible:"Unknown",edition:raw};
}
export function digitalEditionFromForm(f:FormData,format:string):string|null{
 const edition=String(f.get("edition")??"").trim();
 if(format!=="Digital"||!f.has("digital_platform"))return edition.length<=200?edition:null;
 const choice=String(f.get("digital_platform")??"").trim(),platform=choice==="Other"?String(f.get("digital_other")??"").trim():choice;
 const quality=String(f.get("digital_quality")??"Unknown"),compatible=String(f.get("digital_compatibility")??"Unknown");
 if((choice!==""&&!digitalPlatforms.some(p=>p===choice))||(choice==="Other"&&!platform)||platform.length>60||/[|\r\n]/.test(platform)||!digitalQualities.some(q=>q===quality)||!digitalCompatibility.some(v=>v===compatible))return null;
 if(!platform&&quality==="Unknown"&&compatible==="Unknown")return edition.length<=200?edition:null;
 const encoded="Platform: "+(platform||"Unspecified")+" | Quality: "+quality+" | Movies Anywhere: "+compatible+(edition?" | Edition: "+edition:"");
 return encoded.length<=200?encoded:null;
}
export function editionLabel(format:string,edition:string|null|undefined){
 if(format!=="Digital")return edition??"";
 const d=readDigitalEdition(edition);
 return [d.platform==="Unspecified"?"":d.platform,d.quality==="Unknown"?"":d.quality,d.compatible==="Yes"?"Movies Anywhere compatible":d.compatible==="No"?"Not Movies Anywhere compatible":"",d.edition].filter(Boolean).join(" · ");
}
