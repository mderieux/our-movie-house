// Public widget site key only. The secret belongs in Supabase Auth settings.
export function turnstileSiteKey(){return (process.env.TURNSTILE_SITE_KEY??"").trim();}
export function captchaToken(form:FormData):string|undefined{
 const values=form.getAll("captchaToken");
 const token=values.length===1&&typeof values[0]==="string"?values[0].trim():"";
 return token&&token.length<=2048?token:undefined;
}
