import {cookies} from 'next/headers';
import {adminDb} from '@/lib/server/admin';
import {getIdentity,configured,supabaseSession} from '@/lib/server/session';
import {logout} from '@/lib/server/logout';

export async function POST(req:Request){
 return logout(req,{
  configured,cookies,getIdentity,
  signOut:async methods=>(await supabaseSession(methods)).auth.signOut(),
  revokeTurma:async userId=>{
   const {error}=await adminDb().from('turma_sessions').update({epoch:crypto.randomUUID()}).eq('user_id',userId);
   return error;
  }
 });
}
