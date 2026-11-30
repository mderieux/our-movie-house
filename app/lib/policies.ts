import "server-only";
export const policyLinks=[["privacy","Privacy Policy"],["terms","Terms of Use"],["copyright","Copyright & Removal"],["community","Community Guidelines"]] as const;
export function policyConfig(){
 const contact=(process.env.POLICY_CONTACT_EMAIL??"").trim();
 const operator=(process.env.POLICY_OPERATOR_NAME??"").trim();
 const effective=(process.env.POLICY_EFFECTIVE_DATE??"").trim();
 const validDate=/^\d{4}-\d{2}-\d{2}$/.test(effective)&&Number.isFinite(Date.parse(effective));
 const published=process.env.POLICIES_PUBLISHED==="true"&&/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(contact)&&!!operator&&validDate;
 return {contact,operator,effective,published,preview:process.env.VERCEL_ENV==="preview"||process.env.NODE_ENV==="development"};
}
