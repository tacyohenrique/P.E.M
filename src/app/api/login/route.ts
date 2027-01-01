import {configured,UPSTREAM,supabaseSession} from '@/lib/server/session';
import {json,readJson} from '@/lib/server/http';
import {adminDb,adminEmail,adminIdentifier,identifier,technicalEmail} from '@/lib/server/admin';
import {clientIp,loginAttempt} from '@/lib/server/limits';
import {cookies} from 'next/headers';
import {birthDigits,turmaConfigured,findStudent,sessionToken,cookieOptions,TURMA_COOKIE} from '@/lib/server/turma';
const WRONG='Confira a matrícula e a senha.';
const WAIT='Muitas tentativas seguidas. Espere 15 minutos e tente de novo.';
const DOWN='Não foi possível conferir o acesso agora. Tente novamente.';
/** Uma entrada por vez: quem acabou de entrar não divide o navegador com a sessão anterior. */
async function dropOther(keep:'turma'|'pessoal'){
 const jar=await cookies();jar.delete('pem_session');
 if(keep==='pessoal')jar.delete(TURMA_COOKIE);
 else if(configured())try{await (await supabaseSession()).auth.signOut({scope:'local'});}catch{/* sem sessão anterior */}
}
export async function POST(req:Request){
 try{
  const {matricula:typed,senha,area='student'}=await readJson(req,1500);const matricula=String(typed);
  if(area!=='student'&&area!=='admin')return json({error:'Área de acesso inválida.'},400);
  if(!/^\d{5,12}$/.test(matricula)||typeof senha!=='string'||senha.length>128)return json({error:WRONG},400);
  if(area==='admin'&&!configured())return json({error:'A administração ainda não está configurada.'},503);
  // A conta conta a tentativa antes de conferir a senha, exista ou não, e zera quando a pessoa acerta.
  const attempt=await loginAttempt(area,matricula,clientIp(req));
  if(attempt.state!=='ok')return attempt.state==='down'?json({error:DOWN},503):json({error:WAIT},429);
  const refuse=async()=>{await attempt.wrong();return json({error:WRONG},401);};
  if(area==='admin'){
   const {data:access,error:lookupError}=await adminDb().from('admin_access').select('user_id,activated_at').eq('identifier',adminIdentifier(matricula)).maybeSingle();
   if(lookupError)return json({error:DOWN},503);
   if(!access?.activated_at)return refuse();
   const db=await supabaseSession();const {error}=await db.auth.signInWithPassword({email:adminEmail(matricula),password:senha});
   if(error)return refuse();
   await attempt.right();await dropOther('pessoal');return json({ok:true,area:'admin'});
  }
  // Uma entrada só: data de nascimento abre a conta da turma; qualquer outra senha é a pessoal, de quem já ativou a conta.
  if(turmaConfigured()&&birthDigits(senha)){
   let found;
   try{found=await findStudent(matricula,senha);}catch{return json({error:DOWN},503);}
   if(!found)return refuse();
   let epoch:string|undefined;
   if(process.env.PEM_TURMA_STORAGE==='true'&&configured()){
    const db=adminDb();
    const result=await db.from('turma_sessions').select('epoch').eq('user_id',found.id).maybeSingle();
    if(result.error)return json({error:DOWN},503);
    epoch=result.data?.epoch;
    if(!epoch){
     // Concurrent first logins must reuse the winner's epoch, never rotate it.
     const created=await db.from('turma_sessions').upsert({user_id:found.id,epoch:crypto.randomUUID()},{onConflict:'user_id',ignoreDuplicates:true});
     if(created.error)return json({error:DOWN},503);
     const stored=await db.from('turma_sessions').select('epoch').eq('user_id',found.id).single();
     if(stored.error||!stored.data?.epoch)return json({error:DOWN},503);
     epoch=stored.data.epoch;
    }
   }
   await attempt.right();await dropOther('turma');(await cookies()).set(TURMA_COOKIE,sessionToken({...found,epoch}),cookieOptions);
   return json({ok:true});
  }
  if(configured()){
   const {data:roster,error:lookupError}=await adminDb().from('roster').select('user_id').eq('identifier',identifier(matricula)).maybeSingle();
   if(lookupError)return json({error:DOWN},503);
   if(roster){
    const db=await supabaseSession();const {error}=await db.auth.signInWithPassword({email:technicalEmail(matricula),password:senha});
    if(error)return refuse();
    await attempt.right();await dropOther('pessoal');return json({ok:true});
   }
  }
  if(turmaConfigured())return refuse();
  if(process.env.LEGACY_AUTH_ENABLED==='false')return json({error:'O acesso pessoal está em manutenção. A demonstração continua disponível.'},503);
  const r=await fetch(`${UPSTREAM}/api/login`,{method:'POST',headers:{'Content-Type':'application/json',Origin:UPSTREAM},body:JSON.stringify({matricula,senha}),signal:AbortSignal.timeout(10000)});
  if(!r.ok)return refuse();
  await attempt.right();if(configured())await (await supabaseSession()).auth.signOut();
  const out=json({ok:true});
  for(const cookie of r.headers.getSetCookie())if(cookie.startsWith('pem_session='))out.headers.append('Set-Cookie',process.env.NODE_ENV==='development'?cookie.replace(/;\s*Secure/gi,''):cookie);
  return out;
 }catch{return json({error:'Não foi possível entrar agora. Tente novamente.'},400);}
}
