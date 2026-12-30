import {cookies} from 'next/headers';
import {getIdentity} from '@/lib/server/session';
import {activeRegistration,cookieOptions,readSession,sessionToken,TURMA_COOKIE} from '@/lib/server/turma';
import {json,sameOrigin} from '@/lib/server/http';

export async function POST(req:Request){
 if(!sameOrigin(req))return json({error:'Origem inválida.'},403);
 try{
  const jar=await cookies();
  const token=readSession(jar.get(TURMA_COOKIE)?.value);
  const user=await getIdentity();
  if(!token||user?.kind!=='turma'||user.id!==token.id||!await activeRegistration(user.id)){
   // Sem retirar o cookie, o modo local redirecionaria o aluno bloqueado
   // para /estudar novamente. Falhas de conexão seguem no catch 503.
   jar.delete(TURMA_COOKIE);
   return json({error:'Sessão encerrada.'},401);
  }
  jar.set(TURMA_COOKIE,sessionToken({id:user.id.slice(6),name:user.label,epoch:token.epoch}),cookieOptions);
  return json({ok:true});
 }catch{return json({error:'Banco indisponível.'},503);}
}
