import 'server-only';
import {adminDb,identifier} from './admin';

// Contadores por janela de tempo. Ficam no banco do P.E.M (tabela rate_limits), então valem em todas as instâncias do servidor.
// Sem o Supabase configurado, como na máquina de quem desenvolve, ficam na memória.
export type Limit='ok'|'full'|'down';
const memory=new Map<string,{n:number;until:number}>();
const useDb=()=>Boolean(process.env.SUPABASE_URL&&process.env.SUPABASE_SERVICE_ROLE_KEY&&process.env.IDENTITY_HMAC_KEY);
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
export async function cotaDaIa(pessoa:string,ip:string,dia:string):Promise<{status:number;error:string}|null>{
 // As funções públicas podem rodar em várias instâncias. Sem contador persistente não chame o provedor.
 // A memória existe apenas para desenvolvimento e testes isolados.
 if(process.env.NODE_ENV==='production'&&!useDb())throw Error('Banco do contador da IA indisponível.');
 const limiteDiario=iaPorDia();
 const cheio=async(scope:string,key:string,max:number,seconds:number)=>{const state=await hit(scope,key,max,seconds);if(state==='down')throw Error('Contador indisponível.');return state==='full';};
 if(await cheio('ia:pessoa',pessoa,IA_POR_PESSOA,IA_JANELA))return {status:429,error:`Você usou os ${IA_POR_PESSOA} pedidos dos últimos 10 minutos. Espere um pouco e continue.`};
 if(await cheio('ia:rede',ip,IA_POR_REDE,IA_JANELA))return {status:429,error:'Muita gente usando a IA nesta rede agora. Tente em alguns minutos.'};
 if(await cheio('ia:dia',dia,limiteDiario,24*60*60))return {status:429,error:'A cota de hoje da IA acabou. Ela volta amanhã; as aulas e questões continuam abertas.'};
 return null;
}
