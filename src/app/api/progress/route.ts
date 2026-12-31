import {json,readJson} from '@/lib/server/http';
import {studyAccount} from '@/lib/server/turma-storage';
import {parseProgress,parseProgressComMateriais} from '@/lib/progress';
import {normalizarChavesMateriais} from '@/lib/material-aliases';
export async function GET(){const user=await studyAccount();if(!user)return json({error:'Entre com sua conta pessoal.'},401);const db=user.db;const {data,error}=await db.from(user.turma?'turma_progress':'progress').select('data,revision').eq('user_id',user.id).maybeSingle();if(error)return json({error:'Não foi possível sincronizar.'},503);const progress=data?.data||null;
 if(progress?.materials)progress.materials=await normalizarChavesMateriais(parseProgress(progress).materials);
 return json({progress,revision:data?.revision??0});}
export async function PUT(req:Request){try{const user=await studyAccount();if(!user)return json({error:'Entre com sua conta pessoal.'},401);const body=await readJson(req,250000);const progress=await parseProgressComMateriais(body.progress);const revision=Number(body.revision);if(!Number.isInteger(revision)||revision<0)return json({error:'Revisão inválida.'},400);const db=user.db;const record={data:progress,revision:revision+1,updated_at:new Date().toISOString()};let error,changed;
 if(revision===0){const result=await db.from(user.turma?'turma_progress':'progress').insert({...record,user_id:user.id}).select('revision');error=result.error;changed=result.data;}
 else{const result=await db.from(user.turma?'turma_progress':'progress').update(record).eq('user_id',user.id).eq('revision',revision).select('revision');error=result.error;changed=result.data;}
 if(error&&error.code!=='23505')return json({error:'Não foi possível acessar o banco agora.'},503);if(!changed?.length)return json({error:'Seu progresso mudou em outra aba. Recarregue para sincronizar; a cópia local foi preservada.'},409);return json({revision:revision+1});}catch{return json({error:'Não foi possível salvar.'},400);}}
