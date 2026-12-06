"use client";
import {useState} from "react";
import {ownershipFormats,digitalPlatforms,digitalQualities,digitalCompatibility,readDigitalEdition,type OwnedEdition} from "../../lib/ownership";
export function DigitalFields({edition}:{edition?:string|null}){
 const d=readDigitalEdition(edition),known=digitalPlatforms.some(p=>p===d.platform&&p!=="Other");
 const [platform,setPlatform]=useState(d.platform&&d.platform!=="Unspecified"?(known?d.platform:"Other"):"");
 return <div className="omh-copy-form-grid">
 <label>Digital platform<select name="digital_platform" value={platform} onChange={e=>setPlatform(e.target.value)}><option value="">Not specified</option>{digitalPlatforms.map(p=><option key={p}>{p}</option>)}</select></label>
 {platform==="Other"&&<label>Platform name<input name="digital_other" required maxLength={60} defaultValue={known?"":d.platform}/></label>}
 <label>Video quality<select name="digital_quality" defaultValue={d.quality}>{digitalQualities.map(q=><option key={q}>{q}</option>)}</select></label>
 <label>Movies Anywhere compatible?<select name="digital_compatibility" defaultValue={d.compatible}>{digitalCompatibility.map(q=><option key={q}>{q}</option>)}</select></label>
 <p className="detail-muted">Only record purchased or personally owned copies, not subscription-only access. Compatibility is your own record; it is not checked automatically.</p>
 </div>;
}
export function LegacyEditionFields({edition}:{edition:OwnedEdition}){
 const digital=edition.format==="Digital";return <>{digital&&<DigitalFields edition={edition.edition}/>}<label>Edition (optional)<input name="edition" defaultValue={digital?readDigitalEdition(edition.edition).edition:edition.edition??""} maxLength={digital?60:200}/></label></>;
}
export default function EditionFields({edition}:{edition?:OwnedEdition}){
 const [format,setFormat]=useState(edition?.format??"DVD"),digital=format==="Digital";
 return <><div className="omh-copy-form-grid"><label>Format<select name="format" required value={format} onChange={e=>setFormat(e.target.value)}>{ownershipFormats.map(f=><option key={f}>{f}</option>)}</select></label><label>Quantity<input name="quantity" inputMode="numeric" type="number" min={1} max={1000} required defaultValue={edition?.quantity??1}/></label></div>
 {digital&&<DigitalFields edition={edition?.format==="Digital"?edition.edition:null}/>}
 <div className="omh-copy-form-grid"><label>Edition (optional)<input key={digital?"digital":"physical"} name="edition" maxLength={digital?60:200} defaultValue={edition?.format==="Digital"?readDigitalEdition(edition.edition).edition:edition?.edition??""}/></label><label>Acquired on (optional)<input name="date" type="date" defaultValue={edition?.acquired_on??""}/></label></div>
 <details open={!!(edition?.distributor||edition?.barcode||edition?.location||edition?.notes)}><summary>More collector details</summary><div className="omh-copy-form-grid"><label>Distributor<input name="distributor" maxLength={120} defaultValue={edition?.distributor??""}/></label><label>Barcode<input name="barcode" inputMode="numeric" pattern="[0-9]{8,14}" maxLength={14} defaultValue={edition?.barcode??""}/></label><label>{digital?"Additional storage / account reference":"Storage location"}<input name="location" maxLength={120} defaultValue={edition?.location??""}/></label><label>Notes<textarea name="notes" rows={2} maxLength={2000} defaultValue={edition?.notes??""}/></label></div></details></>;
}
