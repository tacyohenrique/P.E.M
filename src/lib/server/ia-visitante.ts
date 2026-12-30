import 'server-only';
import {randomBytes,timingSafeEqual} from 'node:crypto';
import {isIP} from 'node:net';
import {groqConfigured} from '../groq';
import {identifier} from './admin';
import {clientIp,cotaPersistenteConfigurada} from './limits';

export const VISITANTE_COOKIE='__Secure-pem_ia_aparelho';
export const VISITANTE_MAX_AGE=86400; // Perfil do navegador, não identidade física.
export const cookieDoAparelho={httpOnly:true,secure:true,sameSite:'strict' as const,path:'/api/ia',maxAge:VISITANTE_MAX_AGE};
export const iaVisitanteSolicitada=()=>process.env.AI_VISITOR_ENABLED==='true';
// Só liberar depois que o responsável confirmar que o ingresso sobrescreve/sanitiza x-forwarded-for.
export const iaVisitanteIngressConfiavel=()=>process.env.AI_VISITOR_TRUST_INGRESS==='true';
export const iaVisitanteDisponivel=()=>iaVisitanteSolicitada()&&iaVisitanteIngressConfiavel()&&groqConfigured()&&cotaPersistenteConfigurada();
export function redeVisitante(req:Request){
 if(!iaVisitanteIngressConfiavel())throw Error('Ingresso de visitantes não configurado.');
 const ip=clientIp(req);
 if(!isIP(ip))throw Error('Rede do visitante indisponível.');
 return ip;
}

const assinatura=(id:string,exp:number)=>identifier(`ia:visitante:v1:${id}:${exp}`);
export function emitirAparelho(agora=Math.floor(Date.now()/1000)){
 const id=randomBytes(16).toString('hex'),exp=agora+VISITANTE_MAX_AGE;
 return {id,token:`v1.${id}.${exp}.${assinatura(id,exp)}`};
}
export function lerAparelho(token:string|undefined,agora=Math.floor(Date.now()/1000)):{
 id:string;exp:number
}|null{
 if(!token)return null;
 const m=/^v1\.([a-f0-9]{32})\.(\d{9,12})\.([a-f0-9]{64})$/.exec(token);
 if(!m)return null;
 const [,id,validade,mac]=m,exp=Number(validade);
 if(!Number.isSafeInteger(exp)||exp<=agora||exp>agora+VISITANTE_MAX_AGE)return null;
 const expected=assinatura(id,exp);
 if(!timingSafeEqual(Buffer.from(mac,'hex'),Buffer.from(expected,'hex')))return null;
 return {id,exp};
}
/** Se a autenticação existente falhar, não transformar a sessão de conta em visitante. */
export function temCookieDeConta(cookies:readonly {name:string}[]){
 return cookies.some(({name})=>name==='pem_turma'||name==='pem_session'||/^sb-.+-auth-token(?:\.|$)/.test(name));
}
