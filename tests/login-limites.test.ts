import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {PGlite} from '@electric-sql/pglite';
import {identifier} from '../src/lib/server/admin';
import {loginAttempt} from '../src/lib/server/limits';

test('PEM-020/038: limite persistido pela função SQL real, uma turma inteira no Wi-Fi e falhas limitadas',async t=>{
 const db=await PGlite.create();
 t.after(()=>db.close());
 const first=readFileSync('supabase/migrations/20260922160652_pem_platform.sql','utf8');
 const final=readFileSync('supabase/migrations/20260923235816_release_security_limits.sql','utf8');
 const start=first.indexOf('create table public.rate_limits('),end=first.indexOf('create table public.generations(',start);
 assert.ok(start>=0&&end>start);
 await db.exec('create role anon; create role authenticated; create role service_role bypassrls;');
 await db.exec(first.slice(start,end));
 const limitEnd=final.indexOf('-- A student can keep');
 assert.ok(limitEnd>0);
 await db.exec(final.slice(0,limitEnd));
 await db.exec('grant select,insert,update,delete on public.rate_limits to service_role');
 assert.deepEqual((await db.query(`select
 has_function_privilege('anon','public.take_rate_limit(text,integer,integer)','execute') as anon,
 has_function_privilege('authenticated','public.take_rate_limit(text,integer,integer)','execute') as aluno,
 has_function_privilege('service_role','public.take_rate_limit(text,integer,integer)','execute') as servico`)).rows,[{anon:false,aluno:false,servico:true}]);
 await db.exec('set role service_role');

 // Mesma interface REST usada pelo SDK em produção, porém o adaptador do teste
 // só executa a migração e a tabela reais em PGlite. Nenhuma rede é chamada.
 const endpoint='http://127.0.0.1:1';
 const env={SUPABASE_URL:endpoint,SUPABASE_SERVICE_ROLE_KEY:'servico-ficticio',IDENTITY_HMAC_KEY:'identificador-ficticio-de-testes-com-32-caracteres'};
 const previous=Object.fromEntries(Object.keys(env).map(key=>[key,process.env[key]]));
 Object.assign(process.env,env);
 t.after(()=>{for(const [key,value] of Object.entries(previous))if(value===undefined)delete process.env[key];else process.env[key]=value;});
 const chamadas:string[]=[];
 t.mock.method(globalThis,'fetch',async(input:RequestInfo|URL,init?:RequestInit)=>{
  const req=new Request(input,init),url=new URL(req.url);
  assert.equal(url.origin,endpoint,'nenhum pedido pode sair do adaptador');
  chamadas.push(req.method+' '+url.pathname);
  if(url.pathname==='/rest/v1/rpc/take_rate_limit'&&req.method==='POST'){
   const {bucket,max_count,seconds}=await req.json();
   const {rows}=await db.query<{allowed:boolean}>('select public.take_rate_limit($1,$2,$3) as allowed',[bucket,max_count,seconds]);
   return Response.json(rows[0].allowed);
  }
  assert.equal(url.pathname,'/rest/v1/rate_limits');
  const key=url.searchParams.get('key');
  assert.ok(key&&key.startsWith('eq.'));
  if(req.method==='GET'){
   const expires=url.searchParams.get('expires_at');
   assert.ok(expires&&expires.startsWith('gt.'));
   const {rows}=await db.query('select count from public.rate_limits where key=$1 and expires_at>$2',[key.slice(3),expires.slice(3)]);
   if(req.headers.get('accept')?.includes('vnd.pgrst.object'))return rows.length===1?Response.json(rows[0]):Response.json({code:'PGRST116',details:'The result contains 0 rows',message:'not single'},{status:406});
   return Response.json(rows);
  }
  assert.equal(req.method,'DELETE');
  await db.query('delete from public.rate_limits where key=$1',[key.slice(3)]);
  return Response.json([]);
 });

 const escola='10.9.0.1';
 // Um mesmo IP recebe 40 entradas legítimas sem consumir seu orçamento de falhas.
 for(let i=1;i<=40;i++){
  const tentativa=await loginAttempt('student',String(9901000+i),escola);
  assert.equal(tentativa.state,'ok');await tentativa.right();
 }
 const count=async(key:string)=>(await db.query<{count:number}>('select count from public.rate_limits where key=$1',[identifier(key)])).rows[0]?.count??0;
 assert.equal(await count('login:rede:student:'+escola),0);
 assert.equal(await count('login:student:9901001'),0);

 // Falhas em redes diferentes atingem a mesma matrícula. Um sucesso antes do
 // teto limpa só esta conta, preservando o histórico de falhas da rede.
 for(let i=0;i<7;i++){
  const tentativa=await loginAttempt('student','9900002','10.9.1.1');
  assert.equal(tentativa.state,'ok');await tentativa.wrong();
 }
 const correta=await loginAttempt('student','9900002','10.9.1.1');
 assert.equal(correta.state,'ok');await correta.right();
 assert.equal(await count('login:student:9900002'),0);
 assert.equal(await count('login:rede:student:10.9.1.1'),7);
 for(let i=0;i<8;i++){
  const tentativa=await loginAttempt('student','9900003','10.9.2.'+i);
  assert.equal(tentativa.state,'ok');await tentativa.wrong();
 }
 assert.equal((await loginAttempt('student','9900003','10.9.3.1')).state,'full');

 // 60 falhas de matrículas diferentes no mesmo IP bloqueiam a rede, mas não
 // outra rede nem a área administrativa. O armazenamento é a tabela real.
 for(let i=0;i<60;i++){
  const tentativa=await loginAttempt('student',String(9902000+i),escola);
  assert.equal(tentativa.state,'ok');await tentativa.wrong();
 }
 assert.equal((await loginAttempt('student','9900004',escola)).state,'full');
 assert.equal((await loginAttempt('student','9900004','10.9.3.2')).state,'ok');
 assert.equal((await loginAttempt('admin','9900004',escola)).state,'ok');
 assert.equal(await count('login:rede:student:'+escola),60);
 assert.ok(chamadas.includes('POST /rest/v1/rpc/take_rate_limit'));
});
