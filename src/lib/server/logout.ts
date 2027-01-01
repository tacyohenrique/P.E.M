import type {CookieMethodsServer,CookieOptions} from '@supabase/ssr';
import type {Identity} from '../identity';
import {json,sameOrigin} from './http';

type CookieJar={
 getAll:()=>{name:string;value:string}[];
 set:(name:string,value:string,options:CookieOptions)=>unknown;
 delete:(name:string)=>unknown;
};
type Dependencies={
 configured:()=>boolean;
 cookies:()=>Promise<CookieJar>;
 getIdentity:()=>Promise<Identity|null>;
 signOut:(cookies:CookieMethodsServer)=>Promise<{error:unknown}>;
 revokeTurma:(userId:string)=>Promise<unknown>;
};
const falha=()=>json({error:'Não foi possível confirmar o encerramento das sessões.'},503);
export async function logout(req:Request,deps:Dependencies){
 if(!sameOrigin(req))return json({error:'Origem inválida'},403);
 try{
  let turma:string|undefined;
  if(new URL(req.url).searchParams.has('all')){
   const user=await deps.getIdentity();
   if(!user?.storage||user.kind!=='turma')return json({error:'Sessão indisponível.'},401);
   turma=user.id.slice(6);
  }
  const jar=await deps.cookies();
  // O SDK pode apagar cookies mesmo se o servidor recusar a saída.
  // Mantenha as alterações em memória até todas as etapas confirmarem.
  const pending=new Map<string,{value:string;options:CookieOptions}>();
  if(deps.configured()){
   const result=await deps.signOut({
    getAll:()=>{
     const all=new Map(jar.getAll().map(c=>[c.name,c.value]));
     for(const [name,{value,options}] of pending){
      if(options.maxAge===0||value==='')all.delete(name);else all.set(name,value);
     }
     return [...all].map(([name,value])=>({name,value}));
    },
    setAll:values=>{for(const {name,value,options} of values)pending.set(name,{value,options});}
   });
   if(result.error)return falha();
  }
  if(turma&&await deps.revokeTurma(turma))return falha();
  for(const [name,{value,options}] of pending)jar.set(name,value,options);
  jar.delete('pem_session');jar.delete('pem_turma');
  return json({ok:true});
 }catch{return falha();}
}
