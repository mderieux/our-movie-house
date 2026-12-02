"use client";
import {useFormStatus} from "react-dom";
export default function PendingSubmit({children,pendingLabel,className="button-primary"}:{children:React.ReactNode;pendingLabel:string;className?:string}){
 const {pending}=useFormStatus();
 return <button type="submit" disabled={pending} aria-busy={pending} className={className}>{pending?<span role="status">{pendingLabel}</span>:children}</button>;
}
