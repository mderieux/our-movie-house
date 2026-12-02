"use client";
import {useRef,useState} from "react";
const url="https://www.ourmoviehouse.com/login?next=%2F#auth-register";
const message="Come join me on Our Movie House! Discover classic movies, rate your favorites, build your collection, and enjoy cinema together. Membership is free.";
export default function InviteFriends(){
 const [notice,setNotice]=useState("");
 const input=useRef<HTMLInputElement>(null);
 async function copy(){
  try{await navigator.clipboard.writeText(url);setNotice("Invitation link copied.");}
  catch{input.current?.focus();input.current?.select();setNotice("Select and copy the highlighted link.");}
 }
 async function share(){
  if(!navigator.share){await copy();return;}
  try{await navigator.share({title:"Join Our Movie House",text:message,url});setNotice("Invitation shared.");}
  catch(e){if(e instanceof Error&&e.name==="AbortError")return;await copy();}
 }
 return <section className="account-card omh-home-start" id="invite-friends"><h2>Invite friends to join</h2><p>Know someone who loves movies? Share this free registration link. After they confirm their email and join, find each other on the Friends page and send a friend request.</p><label htmlFor="omh-join-link">Invitation link</label><input id="omh-join-link" ref={input} value={url} readOnly onFocus={e=>e.currentTarget.select()} className="omh-invite-input"/><div className="omh-home-links"><button className="button-primary" type="button" onClick={share}>Share invitation</button><button className="button-secondary" type="button" onClick={copy}>Copy link</button><a className="button-secondary" href={"mailto:?subject="+encodeURIComponent("Join me on Our Movie House")+"&body="+encodeURIComponent(message+"\n\n"+url)}>Invite by email</a></div><p role="status" aria-live="polite">{notice}</p><small>No contact information is collected and invitations are sent through your own sharing or email app. Joining does not automatically add a friend.</small></section>;
}
