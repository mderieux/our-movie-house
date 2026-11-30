"use client";
import {useRef,useState} from "react";
import {avatarIcons,validProfileAvatar,avatarPhotoMax} from "../lib/profile-avatar";
export default function AvatarPicker({current}:{current:string|null}){
 const [value,setValue]=useState(current??"");const [url,setUrl]=useState(current?.startsWith("https://")?current:"");
 const revision=useRef(0);
 const [error,setError]=useState("");const [busy,setBusy]=useState(false);
 async function choose(file:File|undefined){
  if(!file)return;const token=++revision.current;setError("");
  if(!["image/jpeg","image/png","image/webp"].includes(file.type)||file.size>5000000){setError("Choose a JPEG, PNG or WebP image under 5 MB.");return;}
  setBusy(true);let bitmap:ImageBitmap|undefined;
  try{bitmap=await createImageBitmap(file);if(token!==revision.current)return;const canvas=document.createElement("canvas");canvas.width=96;canvas.height=96;const ctx=canvas.getContext("2d");if(!ctx)throw Error();
   const side=Math.min(bitmap.width,bitmap.height);ctx.fillStyle="#fff";ctx.fillRect(0,0,96,96);ctx.drawImage(bitmap,(bitmap.width-side)/2,(bitmap.height-side)/2,side,side,0,0,96,96);
   let photo=canvas.toDataURL("image/jpeg",0.8);if(photo.length>avatarPhotoMax)photo=canvas.toDataURL("image/jpeg",0.5);
   if(!validProfileAvatar(photo))throw Error();if(token===revision.current){setValue(photo);setUrl("");}
  }catch{if(token===revision.current)setError("Could not resize this image. Try a different photo.");}finally{bitmap?.close();if(token===revision.current)setBusy(false);}
 }
 return <fieldset style={{border:0,padding:0,margin:0}}><legend><strong>Profile picture (optional)</strong></legend>
 <input type="hidden" name="avatarUrl" value={value}/>
 <div className="friend-avatar" style={{width:72,height:72,margin:"10px 0"}}>{value&&validProfileAvatar(value)?<img src={value} alt="Selected profile picture" referrerPolicy="no-referrer"/>:<span>?</span>}</div>
 <div style={{display:"flex",flexWrap:"wrap",gap:8}}>{avatarIcons.map(([id,label])=>{const src="/brand/avatars/"+id+".svg";return <button type="button" key={id} aria-label={label} aria-pressed={value===src} title={label} onClick={()=>{revision.current++;setBusy(false);setValue(src);setUrl("");setError("");}} style={{padding:4,border:value===src?"3px solid var(--burgundy)":"1px solid var(--border)",borderRadius:8,background:"transparent"}}><img src={src} width={44} height={44} alt={label}/></button>;})}</div>
 <label htmlFor="avatarUpload">Or choose a small photo</label><input id="avatarUpload" type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={e=>{void choose(e.target.files?.[0]);}}/><small>Photos are cropped and resized to 96 × 96 pixels on your device; the original is not uploaded. Your choice follows your account.</small>
 <label htmlFor="avatarExternal">Or use an HTTPS image URL</label><input id="avatarExternal" type="url" value={url} onChange={e=>{revision.current++;setBusy(false);setUrl(e.target.value);setValue(e.target.value.trim());}} placeholder="https://…" maxLength={2048}/><small>External image hosts may receive a request from visitors who can see your profile.</small>
 <p><button type="button" className="button-secondary" onClick={()=>{revision.current++;setBusy(false);setValue("");setUrl("");setError("");}}>Remove picture</button></p>
 {busy&&<p role="status">Resizing photo…</p>}{error&&<p role="alert">{error}</p>}{value&&!validProfileAvatar(value)&&<p role="alert">Enter a valid HTTPS image URL or choose an icon.</p>}
 </fieldset>;
}
