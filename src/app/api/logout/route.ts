import { cookies } from 'next/headers';
import {adminDb} from '@/lib/server/admin';
import {getIdentity,configured,supabaseSession} from '@/lib/server/session';
import {json,sameOrigin} from '@/lib/server/http';
export async function POST(req:Request){if(!sameOrigin(req))return json({error:'Origem inválida'},403);if(new URL(req.url).searchParams.has('all')){
 const user=await getIdentity();
 if(!user?.storage)return json({error:'Sessão indisponível.'},401);
 const {error}=await adminDb().from('turma_sessions').update({epoch:crypto.randomUUID()}).eq('user_id',user.id.slice(6));
 if(error)return json({error:'Não foi possível encerrar as sessões.'},503);
}
if(configured()){const db=await supabaseSession();await db.auth.signOut();}const jar=await cookies();jar.delete('pem_session');jar.delete('pem_turma');return json({ok:true});}
