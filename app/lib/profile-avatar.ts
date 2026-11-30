export const avatarIcons=[["reel","Film reel"],["star","Movie star"],["ticket","Cinema ticket"],["clapper","Clapperboard"],["popcorn","Popcorn"]] as const;
export const avatarPhotoMax=16000;
export function isAvatarIcon(value:string){return avatarIcons.some(([id])=>value==="/brand/avatars/"+id+".svg");}
export function validProfileAvatar(value:string){
 if(!value||isAvatarIcon(value))return true;
 if(value.startsWith("data:image/jpeg;base64,"))return value.length<=avatarPhotoMax&&/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]*={0,2}$/.test(value)&&(value.length-23)%4===0;
 if(value.length>2048||/[\x00-\x20\x7f]/.test(value))return false;
 try{const u=new URL(value);return u.protocol==="https:"&&!u.username&&!u.password;}catch{return false;}
}
