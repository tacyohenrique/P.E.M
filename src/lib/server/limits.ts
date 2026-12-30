import 'server-only';
import {adminDb,identifier} from './admin';

// Contadores por janela de tempo. Ficam no banco do P.E.M (tabela rate_limits), então valem em todas as instâncias do servidor.
// Sem o Supabase configurado, como na máquina de quem desenvolve, ficam na memória.
export type Limit='ok'|'full'|'down';
const memory=new Map<string,{n:number;until:number}>();
const useDb=()=>Boolean(process.env.SUPABASE_URL&&process.env.SUPABASE_SERVICE_ROLE_KEY&&process.env.IDENTITY_HMAC_KEY);
export const cotaPersistenteConfigurada=()=>useDb()&&(process.env.IDENTITY_HMAC_KEY?.length||0)>=32;
const live=(key:string)=>{const row=memory.get(key);return row&&row.until>Date.now()?row:null;};

/** Soma um e diz se ainda cabe no limite. */
export async function hit(scope:string,key:string,max:number,seconds:number):Promise<Limit>{
 if(useDb()){
  const {data,error}=await adminDb().rpc('take_rate_limit',{bucket:identifier(`${scope}:${key}`),max_count:max,seconds});
  return error?'down':data===true?'ok':'full';
 }
 const id=`${scope}:${key}`,row=live(id);
 if(!row){
  for(const [old,value] of memory)if(value.until<=Date.now())memory.delete(old);
  memory.set(id,{n:1,until:Date.now()+seconds*1000});return 'ok';
 }
 return ++row.n<=max?'ok':'full';
}
/** Só olha, sem somar. */
export async function peek(scope:string,key:string,max:number):Promise<Limit>{
 if(useDb()){
  const {data,error}=await adminDb().from('rate_limits').select('count').eq('key',identifier(`${scope}:${key}`)).gt('expires_at',new Date().toISOString()).maybeSingle();
  return error?'down':(data?.count||0)<max?'ok':'full';
 }
 return (live(`${scope}:${key}`)?.n||0)<max?'ok':'full';
}
export async function clear(scope:string,key:string){
 if(useDb())await adminDb().from('rate_limits').delete().eq('key',identifier(`${scope}:${key}`));
 else memory.delete(`${scope}:${key}`);
}

export const clientIp=(req:Request)=>(req.headers.get('x-forwarded-for')||'').split(',')[0].trim()||'local';

// Login: cada matrícula tem poucas tentativas e a rede só conta as erradas, porque a turma toda usa o mesmo Wi-Fi.
const WINDOW=15*60,PER_ACCOUNT=8,PER_NETWORK=60;
export async function loginAttempt(area:'student'|'admin',matricula:string,ip:string){
 const network=await peek(`login:rede:${area}`,ip,PER_NETWORK);
 const state=network==='ok'?await hit(`login:${area}`,matricula,PER_ACCOUNT,WINDOW):network;
 return {state,
  wrong:()=>hit(`login:rede:${area}`,ip,PER_NETWORK,WINDOW),
  right:()=>clear(`login:${area}`,matricula)};
}

// IA: a cota é da pessoa (conta do aluno). A rede tem um teto folgado, para limitar o volume de pedidos,
// e o projeto tem um teto por dia, porque a chave da IA é uma só e a cota gratuita acaba.
const IA_JANELA=10*60;
export const IA_POR_PESSOA=25;
const IA_POR_REDE=200;
function iaPorDia(){
 const valor=process.env.AI_DAILY_LIMIT?.trim();
 const limite=valor?Number(valor):900;
 // O RPC recebe um inteiro PostgreSQL. Configuração inválida não deve liberar pedidos.
 if(!Number.isInteger(limite)||limite<1||limite>2147483647)throw Error('Teto diário da IA inválido.');
 return limite;
}
// Visitantes podem ocupar, no máximo, metade da janela de rede e um quarto
// do teto diário do projeto. Isso preserva margem para o uso autenticado.
export const IA_VISITANTES_POR_REDE=100;
const mensagemPessoa=()=>({status:429,error:`Você usou os ${IA_POR_PESSOA} pedidos dos últimos 10 minutos. Espere um pouco e continue.`});
const mensagemRede=()=>({status:429,error:'Muita gente usando a IA nesta rede agora. Tente em alguns minutos.'});
const mensagemDia=()=>({status:429,error:'A cota de hoje da IA acabou. Ela volta amanhã; as aulas e questões continuam abertas.'});
type TitularCotaIa={tipo:'pessoa'|'aparelho';id:string};
async function cotaDaIaTitular(titular:TitularCotaIa,ip:string,dia:string):Promise<{status:number;error:string}|null>{
 // As funções públicas podem rodar em várias instâncias. Sem contador persistente não chame o provedor.
 // A memória existe apenas para desenvolvimento e testes isolados.
 if((process.env.NODE_ENV==='production'||titular.tipo==='aparelho')&&!cotaPersistenteConfigurada())throw Error('Banco do contador da IA indisponível.');
 const limiteDiario=iaPorDia();
 const cheio=async(scope:string,key:string,max:number,seconds:number)=>{const state=await hit(scope,key,max,seconds);if(state==='down')throw Error('Contador indisponível.');return state==='full';};
 if(titular.tipo==='pessoa'){
  if(await cheio('ia:pessoa',titular.id,IA_POR_PESSOA,IA_JANELA))return mensagemPessoa();
  if(await cheio('ia:rede',ip,IA_POR_REDE,IA_JANELA))return mensagemRede();
  if(await cheio('ia:dia',dia,limiteDiario,24*60*60))return mensagemDia();
  return null;
 }
 const limiteVisitante=Math.floor(limiteDiario/4);
 const diaVisitante=()=>({status:429,error:'A cota de hoje para visitantes acabou. Ela volta amanhã; as aulas e questões continuam abertas.'});
 const redeVisitante=()=>({status:429,error:'Muita gente usando a IA como visitante nesta rede. Tente em alguns minutos.'});
 if(limiteVisitante<1)return diaVisitante();
 const lotado=async(scope:string,key:string,max:number)=>{const state=await peek(scope,key,max);if(state==='down')throw Error('Contador indisponível.');return state==='full';};
 // Consultas não criam linhas. Em particular, apagar o cookie não cria um
 // contador de aparelho novo quando os tetos de visitante/rede/projeto já acabaram.
 if(await lotado('ia:aparelho',titular.id,IA_POR_PESSOA))return mensagemPessoa();
 if(await lotado('ia:visitante:rede',ip,IA_VISITANTES_POR_REDE))return redeVisitante();
 if(await lotado('ia:visitante:dia',dia,limiteVisitante))return diaVisitante();
 if(await lotado('ia:rede',ip,IA_POR_REDE))return mensagemRede();
 if(await lotado('ia:dia',dia,limiteDiario))return mensagemDia();
 // Cada hit é atômico no banco. Concorrência pode reservar mais tentativas
 // que respostas efetivas, nunca liberar além de qualquer teto.
 if(await cheio('ia:visitante:dia',dia,limiteVisitante,24*60*60))return diaVisitante();
 if(await cheio('ia:visitante:rede',ip,IA_VISITANTES_POR_REDE,IA_JANELA))return redeVisitante();
 if(await cheio('ia:rede',ip,IA_POR_REDE,IA_JANELA))return mensagemRede();
 if(await cheio('ia:dia',dia,limiteDiario,24*60*60))return mensagemDia();
 if(await cheio('ia:aparelho',titular.id,IA_POR_PESSOA,IA_JANELA))return mensagemPessoa();
 return null;
}


export function cotaDaIa(pessoa:string,ip:string,dia:string){
 return cotaDaIaTitular({tipo:'pessoa',id:pessoa},ip,dia);
}
/** Recebe apenas o identificador opaco que a rota emite/autentica; nunca o valor fornecido na query/body. */
export async function cotaDaIaAparelho(aparelho:string,ip:string,dia:string){
 if(!/^[a-f0-9]{32}$/.test(aparelho))throw Error('Identificador de aparelho inválido.');
 return cotaDaIaTitular({tipo:'aparelho',id:aparelho},ip,dia);
}
