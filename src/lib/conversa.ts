export type Msg={role:'user'|'assistant';text:string;sources?:{title:string;number:number}[];semMaterial?:boolean};
export const chaveDaConversa=(userId:string)=>`pem-ia-${userId}`;
/** Conversa guardada na aba. Qualquer coisa estranha é ignorada em vez de quebrar a tela. */
export function lerConversa(raw:string|null):Msg[]{
 try{
  const value:unknown=JSON.parse(raw||'[]');if(!Array.isArray(value))return [];
  return value.filter(m=>(m?.role==='user'||m?.role==='assistant')&&typeof m.text==='string').map(m=>({role:m.role,text:m.text,semMaterial:m.semMaterial===true,
   sources:Array.isArray(m.sources)?m.sources.filter((s:Record<string,unknown>)=>typeof s?.title==='string'&&typeof s.number==='number'):undefined}));
 }catch{return [];}
}
