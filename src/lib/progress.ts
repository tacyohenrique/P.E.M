import {normalizarChavesMateriais} from './material-aliases';
import {parseReviews,type Review} from './flashcards';
export type Position={subject:string;topic:string;index:number;errorsOnly:boolean};
import {lerSimulado,type Prova} from './simulado';
export type Progress = {simulado?:Record<string,Prova>;reviews?:Record<string,Review>;positions?:Record<string,Position>;read:Record<string,boolean>;notes:Record<string,string>;answers:Record<string,number>;pendingErrors?:Record<string,boolean>;lastLesson?:string;materials:Record<string,boolean>};
export const emptyProgress:Progress={read:{},notes:{},answers:{},materials:{}};
/** AAAA-MM-DD no horário de Brasília, que não é o do servidor. */
export const hojeEmBrasilia=(now=new Date())=>new Intl.DateTimeFormat('en-CA',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit'}).format(now);
export function daysUntil(date:string,now=new Date()){
 const today=hojeEmBrasilia(now);
 return Math.max(0,Math.round((Date.parse(date+'T12:00:00Z')-Date.parse(today+'T12:00:00Z'))/86400000));
}
export function parseProgress(value:unknown):Progress{
 if(!value||typeof value!=='object')return structuredClone(emptyProgress);
 const x=value as Partial<Progress>;
 const record=<T>(v:unknown,type:string):Record<string,T>=>!v||typeof v!=='object'?{}:Object.fromEntries(Object.entries(v).filter(([k,val])=>k.length<150&&typeof val===type));
 // A-C in authored lessons/quarter quizzes, A-E in historical/imported ENEM answers.
 const answers=Object.fromEntries(Object.entries(record<number>(x.answers,'number')).filter(([k,v])=>Number.isSafeInteger(v)&&v>=0&&v<(/^(trimestre-\d+$|lesson-aula-\d+$)/.test(k)?3:5)));
 const positions:Record<string,Position>={};
 for(const key of ['questions','enem','cards']){
  const item=x.positions?.[key];
  if(item&&typeof item.subject==='string'&&typeof item.topic==='string'&&Number.isSafeInteger(item.index)&&item.index>=0&&typeof item.errorsOnly==='boolean')
   positions[key]={subject:item.subject,topic:item.topic,index:item.index,errorsOnly:item.errorsOnly};
 }
 return {simulado:lerSimulado(x.simulado),reviews:parseReviews(x.reviews),positions,read:record<boolean>(x.read,'boolean'),notes:record<string>(x.notes,'string'),answers,pendingErrors:record<boolean>(x.pendingErrors,'boolean'),materials:record<boolean>(x.materials,'boolean'),lastLesson:typeof x.lastLesson==='string'?x.lastLesson:undefined};
}

/** Normalize obsolete, private material identifiers without retaining them in the catalog. */
export async function parseProgressComMateriais(value:unknown):Promise<Progress>{
 const progress=parseProgress(value);
 return {...progress,materials:await normalizarChavesMateriais(progress.materials)};
}
