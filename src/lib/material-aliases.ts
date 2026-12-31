import aliases from '../../content/material-aliases.json';

const known: Readonly<Record<string,string>>=aliases;

/** Preserve studied flags from the five retired private Drive identifiers.
 * Store only SHA-256 aliases, not the original URLs or identifiers. */
export async function normalizarChavesMateriais(
  materials: Record<string,boolean>,
  archivedAliases: Readonly<Record<string,string>>=known,
):Promise<Record<string,boolean>>{
 const entries=Object.entries(materials).filter(([id])=>/^[A-Za-z0-9_-]{33}$/.test(id));
 if(!entries.length)return materials;
 // The portal operates over HTTPS (localhost is also a secure context).
 // On an unsupported context, keep the original copy instead of losing progress.
 if(!globalThis.crypto?.subtle)return materials;
 try{
 const conversions=await Promise.all(entries.map(async([id,value])=>{
  const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('pem:library:private:v1:'+id));
  const key=Array.from(new Uint8Array(digest),byte=>byte.toString(16).padStart(2,'0')).join('');
  return {id,value,alias:archivedAliases[key]};
 }));
 const result={...materials};
 for(const {id,value,alias} of conversions){
  if(!alias)continue;
  // A new explicit choice supersedes the older stored value.
  if(!Object.hasOwn(materials,alias))result[alias]=value;
  delete result[id];
 }
 return result;
 }catch{
  // A digest failure must never discard even a partially converted copy.
  return materials;
 }
}
