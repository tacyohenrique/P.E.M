import {z} from 'zod';
import {json,readJson,sameOrigin} from '@/lib/server/http';
import {rateLimit,student} from '@/lib/server/security';
import {adminDb,identifier} from '@/lib/server/admin';
export async function GET(req:Request){
 const user=await student();
 if(!user)return json({error:'Entre com sua conta pessoal.'},401);
 const id=new URL(req.url).searchParams.get('id');
 if(!z.uuid().safeParse(id).success)return json({error:'Texto inválido.'},400);
 const db=adminDb();
 const {data,error}=await db.from('essay_shares').select('recipient').eq('essay_id',id).eq('owner_id',user.id);
 if(error)return json({error:'Falha ao consultar acessos.'},503);
 const recipients=data.map(row=>row.recipient);
 if(!recipients.length)return json({recipients:[]});
 const profiles=await db.from('profiles').select('id,display_name').in('id',recipients);
 if(profiles.error)return json({error:'Falha ao consultar acessos.'},503);
 return json({recipients:recipients.map(id=>({id,name:profiles.data.find(p=>p.id===id)?.display_name||'Aluno'}))});
}
export async function DELETE(req:Request){
 if(!sameOrigin(req))return json({error:'Origem inválida.'},403);
 const user=await student();
 if(!user)return json({error:'Entre com sua conta pessoal.'},401);
 const query=new URL(req.url).searchParams;
 const id=query.get('id'),recipient=query.get('recipient');
 if(!z.uuid().safeParse(id).success||!z.uuid().safeParse(recipient).success)return json({error:'Dados inválidos.'},400);
 const {error}=await adminDb().from('essay_shares').delete().eq('essay_id',id).eq('owner_id',user.id).eq('recipient',recipient);
 return error?json({error:'Falha ao revogar.'},503):json({ok:true});
}
const schema=z.object({essayId:z.string().uuid(),matricula:z.string().regex(/^\d{5,12}$/),revoke:z.boolean().optional()});
export async function POST(req:Request){if(!sameOrigin(req))return json({error:"Origem inválida."},403);try{const user=await student();if(!user)return json({error:'Entre com sua conta pessoal.'},401);const value=schema.parse(await readJson(req,1500));if(!await rateLimit('essay-share',user.id,20,3600))return json({error:'Muitas tentativas de compartilhamento. Aguarde antes de tentar novamente.'},429);const db=adminDb();const {data:essay}=await db.from('essays').select('id').eq('id',value.essayId).eq('user_id',user.id).maybeSingle();if(!essay)return json({error:'Texto não encontrado.'},404);const {data:recipient}=await db.from('roster').select('user_id').eq('identifier',identifier(value.matricula)).not('activated_at','is',null).maybeSingle();if(!recipient)return json({ok:true});const result=value.revoke?await db.from('essay_shares').delete().eq('essay_id',value.essayId).eq('recipient',recipient.user_id).eq('owner_id',user.id):await db.from('essay_shares').upsert({essay_id:value.essayId,recipient:recipient.user_id,owner_id:user.id});return result.error?json({error:'Não foi possível atualizar o compartilhamento.'},503):json({ok:true});}catch{return json({error:'Confira os dados.'},400);}}
