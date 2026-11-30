export const avatarIcons=[["reel","Film reel"],["star","Movie star"],["ticket","Cinema ticket"],["clapper","Clapperboard"],["popcorn","Popcorn"]] as const;
export const avatarPhotoMax=16000;
export function isAvatarIcon(value:string){return avatarIcons.some(([id])=>value==="/brand/avatars/"+id+".svg");}
// Bounded structural validation of the browser-generated JPEG, not a general image decoder.
export function isSmallJpeg(value:string){
 const prefix="data:image/jpeg;base64,";
 if(value.length>avatarPhotoMax||!/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]*={0,2}$/.test(value)||(value.length-prefix.length)%4!==0)return false;
 try{
  const payload=value.slice(prefix.length),bytes=atob(payload);
  if(btoa(bytes)!==payload||bytes.length<20||bytes.charCodeAt(0)!==255||bytes.charCodeAt(1)!==216||bytes.charCodeAt(bytes.length-2)!==255||bytes.charCodeAt(bytes.length-1)!==217)return false;
  const u16=(p:number)=>bytes.charCodeAt(p)*256+bytes.charCodeAt(p+1);
  let i=2,frame=false;
  while(i+3<bytes.length){
   if(bytes.charCodeAt(i++)!==255)return false;
   while(i<bytes.length&&bytes.charCodeAt(i)===255)i++;
   const marker=bytes.charCodeAt(i++);
   if(marker===218)return frame&&i+2<bytes.length&&u16(i)>=6&&i+u16(i)<bytes.length-2;
   if(marker===0||marker===216||marker===217||(marker>=208&&marker<=215)||i+1>=bytes.length)return false;
   const n=u16(i);if(n<2||i+n>bytes.length-2)return false;
   if([192,193,194].includes(marker)){
    if(frame||n<11||bytes.charCodeAt(i+2)!==8||u16(i+3)!==96||u16(i+5)!==96)return false;
    frame=true;
   }
   i+=n;
  }
 }catch{}
 return false;
}
export function validProfileAvatar(value:string){
 if(!value||isAvatarIcon(value))return true;
 if(value.startsWith("data:image/jpeg;base64,"))return isSmallJpeg(value);
 if(value.length>2048||/[\x00-\x20\x7f]/.test(value))return false;
 try{const u=new URL(value);return u.protocol==="https:"&&!u.username&&!u.password;}catch{return false;}
}
