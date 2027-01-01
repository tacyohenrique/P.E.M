import {z} from 'zod';
import {json,readJson} from '@/lib/server/http';
import {adminDb,adminIdentifier,identifier} from '@/lib/server/admin';
import {configured} from '@/lib/server/session';
import {strongPassword} from '@/lib/server/security';

import {hit} from '@/lib/server/limits';

const input=z.object({matricula:z.string().regex(/^\d{5,12}$/),code:z.string().min(12).max(80),senha:z.string().refine(strongPassword),area:z.enum(['student','admin']).default('student')}).strict();
export async function POST(req:Request){
 if(!configured())return json({error:'A ativação pessoal ainda está sendo preparada. Você pode explorar a demonstração.'},503);
 try{
   const data=input.parse(await readJson(req,2000));const id=data.area==='admin'?adminIdentifier(data.matricula):identifier(data.matricula);
   const db=adminDb(),table=data.area==='admin'?'admin_access':'roster',now=new Date().toISOString();
   // Bound the number of identifier buckets in an anonymous window. No requester-supplied IP
   // is trusted; keep enough room for an entire class sharing one ingress.
   const entrance=await hit(`activation:entry:${data.area}`,'all',600,900);
   const limit=entrance==='ok'?await hit(`activation:${data.area}`,id,5,900):entrance;
   if(limit==='down')return json({error:'Não foi possível conferir o acesso agora. Tente novamente.'},503);
   if(limit==='full')return json({error:'Aguarde 15 minutos antes de tentar novamente.'},429);
  const {data:row,error}=await db.from(table).update({code_consumed_at:now}).eq('identifier',id).eq('code_hash',identifier(data.code.trim())).is('code_consumed_at',null).gt('code_expires_at',now).select('user_id').maybeSingle();
  if(error)return json({error:'Não foi possível conferir o acesso agora. Tente novamente.'},503);
  if(!row)return json({error:'Código inválido, expirado ou já utilizado.'},400);
  const result=await db.auth.admin.updateUserById(row.user_id,{password:data.senha,email_confirm:true});
  if(result.error)return json({error:'Não foi possível definir a senha. Peça um novo código ao responsável.'},503);
  const incomplete=()=>json({error:'Não foi possível concluir a ativação. Solicite ajuda ao responsável.'},503);
  // A competing code issuance must not be cleared by the earlier redemption.
  const final=await db.from(table).update({activated_at:now,code_hash:null}).eq('identifier',id).eq('code_consumed_at',now).select('user_id').maybeSingle();
  if(final.error||!final.data)return incomplete();
  if(data.area==='student'){
   const resolved=await db.from('reset_requests').update({resolved_at:now}).eq('identifier',id).is('resolved_at',null);
   if(resolved.error)return incomplete();
  }
  return json({ok:true});
  }catch{return json({error:'Use uma senha com 12 ou mais caracteres, incluindo maiúscula, minúscula, número e símbolo.'},400);}
 }
