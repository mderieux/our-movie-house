// Keep natural display names; use a separate, deterministic directory sort key.
// Compound names with a different family-name convention can be reviewed here.
const overrides: Record<string,string> = {
  "Jorge Martínez de Hoyos": "Martínez de Hoyos",
  "Edward G. Robinson Jr.": "Robinson",
  "Jean-Claude Van Damme": "Van Damme",
  "Basil Rathbone": "Rathbone",
  "Hedy Lamarr": "Lamarr",
};
const suffix = /^(?:jr|sr|ii|iii|iv|v)\.?$/i;
const particle = /^(?:al|ap|ben|bin|da|de|del|della|der|di|dos|du|la|le|st\.?|van|von|den|ten|ter)$/i;
const collator = new Intl.Collator("en", {sensitivity:"base",numeric:true});
export function surname(name:string):string {
  const clean = name.trim().replace(/\s+/g," ");
  if (Object.prototype.hasOwnProperty.call(overrides,clean)) return overrides[clean];
  const words = clean.split(" ");
  while (words.length>1 && suffix.test(words[words.length-1].replace(/,$/,""))) words.pop();
  let start=words.length-1;
  while(start>0 && particle.test(words[start-1])) start--;
  return words.slice(start).join(" ").replace(/,$/,"");
}
export function surnameInitial(name:string):string {
  const initial=surname(name).normalize("NFD").replace(/\p{M}/gu,"").charAt(0).toUpperCase();
  return /^[A-Z]$/.test(initial)?initial:"#";
}
export function comparePeople(a:{name:string;id:string},b:{name:string;id:string}):number {
  return collator.compare(surname(a.name),surname(b.name)) || collator.compare(a.name,b.name) || a.id.localeCompare(b.id);
}
