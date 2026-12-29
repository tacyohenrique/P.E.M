import {json} from '@/lib/server/http';
import {student} from '@/lib/server/security';
import {adminDb} from '@/lib/server/admin';
import {verifiedLegacyKey} from '@/lib/server/legacy-key';
import {activeRegistration} from '@/lib/server/turma';
import {getIdentity,UPSTREAM} from '@/lib/server/session';

export async function GET(){
 const identity=await getIdentity();
 if(identity?.kind==='turma'){
  try{
   const registration=await activeRegistration(identity.id);
   if(!registration)return json({error:'Acesso indisponível.'},403);
   return json({legacyKey:await verifiedLegacyKey(registration,UPSTREAM)});
  }catch{return json({error:'Não foi possível conferir o vínculo da turma.'},503);}
 }
 const user=await student();if(!user)return json({error:'Entre com sua conta pessoal.'},401);
 const {data:roster,error}=await adminDb().from('roster').select('matricula').eq('user_id',user.id).maybeSingle();
 if(error)return json({error:'Não foi possível conferir sua matrícula.'},503);
 if(!roster)return json({legacyKey:null});
 return json({legacyKey:await verifiedLegacyKey(roster.matricula,UPSTREAM)});
}
