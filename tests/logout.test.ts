import test from 'node:test';
import assert from 'node:assert/strict';
import {createServerClient} from '@supabase/ssr';
import type {Identity} from '../src/lib/identity';
import {logout} from '../src/lib/server/logout';

const req=(all=false,origin='https://pem.invalid')=>new Request('https://pem.invalid/api/logout'+(all?'?all':''),{method:'POST',headers:{origin}});
function fixture(storage=false){
 const ops:string[]=[],state=new Map([['pem_session','legado-fictício'],['pem_turma','turma-fictícia'],['sb-fixture-auth-token','pessoal-fictício']]);
 const identity:Identity={id:'turma-fake',label:'Estudante fictício',kind:'turma',storage};
 const deps:Parameters<typeof logout>[1]={
  configured:()=>true,cookies:async()=>({
   getAll:()=>[...state].map(([name,value])=>({name,value})),
   set:(name,value,options)=>{ops.push('set '+name);if(options.maxAge===0)state.delete(name);else state.set(name,value);},
   delete:name=>{ops.push('delete '+name);state.delete(name);}
  }),
  getIdentity:async()=>identity,
  signOut:async cookies=>{ops.push('signout');await cookies.setAll?.([{name:'sb-fixture-auth-token',value:'',options:{maxAge:0}}],{});return {error:null};},
  revokeTurma:async userId=>{ops.push('revoke '+userId);return null;}
 };
 return {deps,ops,state};
}
test('logout recusado preserva cookies, nada anuncia sucesso e não rotaciona epoch da turma',async()=>{
 const {deps,ops,state}=fixture(true);
 deps.signOut=async cookies=>{ops.push('signout');await cookies.setAll?.([{name:'sb-fixture-auth-token',value:'',options:{maxAge:0}}],{});return {error:Error('falha simulada')};};
 const response=await logout(req(true),deps);
 assert.equal(response.status,503);assert.deepEqual(await response.json(),{error:'Não foi possível confirmar o encerramento das sessões.'});
 assert.deepEqual(ops,['signout']);assert.equal(state.size,3);assert.equal(state.get('sb-fixture-auth-token'),'pessoal-fictício');
});
test('erro lançado e origem inválida também não limpam cookies',async()=>{
 const {deps,ops,state}=fixture(true);deps.signOut=async()=>{throw Error('fixture');};
 assert.equal((await logout(req(false,'https://fora.invalid'),deps)).status,403);
 assert.equal((await logout(req(),deps)).status,503);
 assert.equal((await logout(req(false),deps)).status,503);assert.deepEqual(ops,[]);assert.equal(state.size,3);
});
test('turma local mantém saída sem provedor; revogação all exige armazenamento e confirma epoch antes de limpar',async()=>{
 const local=fixture(false);local.deps.configured=()=>false;
 assert.equal((await logout(req(true),local.deps)).status,401);assert.deepEqual(local.ops,[]);
 assert.equal((await logout(req(),local.deps)).status,200);assert.deepEqual(local.ops,['delete pem_session','delete pem_turma']);
 const server=fixture(true);server.deps.revokeTurma=async()=>Error('sem armazenamento');
 assert.equal((await logout(req(true),server.deps)).status,503);assert.equal(server.state.size,3);
 server.deps.revokeTurma=async userId=>{server.ops.push('revoke '+userId);return null;};
 const ok=await logout(req(true),server.deps);
 assert.equal(ok.status,200);assert.deepEqual(await ok.json(),{ok:true});assert.deepEqual(server.ops.slice(-5),['signout','revoke fake','set sb-fixture-auth-token','delete pem_session','delete pem_turma']);assert.equal(server.state.size,0);
});
test('SDK real com transporte falso: 503 não apaga cookie pessoal; 204 autoriza a limpeza',async()=>{
 const {deps,state}=fixture();
 const base='https://supabase-fixture.invalid',name='sb-fixture-auth-token';
 const part=(v:unknown)=>Buffer.from(JSON.stringify(v)).toString('base64url');
 const exp=Math.floor(Date.now()/1000)+3600,user={id:'fixture-user',aud:'authenticated',role:'authenticated',app_metadata:{},user_metadata:{},created_at:'2022-01-01T00:00:00Z'};
 const session={access_token:part({alg:'HS256'})+'.'+part({sub:user.id,exp})+'.fixture',refresh_token:'fixture-refresh',expires_at:exp,expires_in:3600,token_type:'bearer',user};
 const cookiePayload='base64-'+Buffer.from(JSON.stringify(session)).toString('base64url');state.set(name,cookiePayload);
 let failure=true,calls=0;
 deps.signOut=async methods=>{
  const db=createServerClient(base,'chave-ficticia',{cookieOptions:{name},cookies:methods,global:{fetch:async input=>{
   const url=new URL(input instanceof Request?input.url:String(input));
   assert.equal(url.origin,base);assert.equal(url.pathname,'/auth/v1/logout');calls++;
   return failure?Response.json({message:'fixture indisponível'},{status:503}):new Response(null,{status:204});
  }}});
  return db.auth.signOut();
 };
 const fail=await logout(req(),deps);assert.equal(fail.status,503);assert.equal(state.get(name),cookiePayload);assert.equal(state.size,3);assert.equal(calls,1);
 failure=false;
 const ok=await logout(req(),deps);assert.equal(ok.status,200);assert.equal(state.size,0);assert.equal(calls,2);
});
