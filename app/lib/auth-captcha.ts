import "server-only";
export function readCaptchaToken(formData:FormData):string|undefined{
 const token=formData.get("captchaToken");
 return typeof token==="string"&&token.length>0&&token.length<=2048?token:undefined;
}
export function captchaConfigured(){return Boolean(process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim());}
