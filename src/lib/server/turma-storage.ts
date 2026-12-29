import 'server-only';
import {adminDb} from './admin';
import {getIdentity,supabaseSession} from './session';
import {student} from './security';
import {activeRegistration} from './turma';

export async function studyAccount(){
 const identity=await getIdentity();
 if(identity?.kind==='turma'&&identity.storage){
  if(!await activeRegistration(identity.id))return null;
  return {id:identity.id.slice(6),db:adminDb(),turma:true};
 }
 const user=await student();
 if(!user)return null;
 return {id:user.id,db:await supabaseSession(),turma:false};
}
