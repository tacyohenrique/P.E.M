import {test,type TestContext} from 'node:test';
import assert from 'node:assert/strict';
import {createHmac} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {PGlite} from '@electric-sql/pglite';
import {cotaDaIa,IA_POR_PESSOA} from '../src/lib/server/limits';
import {groqConfigured} from '../src/lib/groq';
import {contextoPrazo} from '../src/lib/ia-pedido';
import {POST} from '../src/app/api/ia/route';

const names=['NODE_ENV','SUPABASE_URL','SUPABASE_SERVICE_ROLE_KEY','IDENTITY_HMAC_KEY','AI_DAILY_LIMIT','AI_TUTOR_ENABLED','GROQ_API_KEY'] as const;
function ambiente(t:TestContext,values:Partial<Record<(typeof names)[number],string>>){
 const env:Record<string,string|undefined>=process.env;
 const original=Object.fromEntries(names.map(name=>[name,env[name]]));
 const fetchOriginal=globalThis.fetch;
 t.after(()=>{
  for(const name of names){const value=original[name];if(value===undefined)delete env[name];else env[name]=value;}
  globalThis.fetch=fetchOriginal;
 });
 for(const name of names){const value=values[name];if(value===undefined)delete env[name];else env[name]=value;}
 globalThis.fetch=async()=>{throw Error('Este teste não pode acessar a rede.');};
}
const HMAC='somente-fixture-de-teste-mais-de-32-caracteres';
const BUCKET_URL='http://localhost:19999';
const cfg={NODE_ENV:'production',SUPABASE_URL:BUCKET_URL,SUPABASE_SERVICE_ROLE_KEY:'servico-ficticio',IDENTITY_HMAC_KEY:HMAC} as const;

test('PEM-048: em produção a IA recusa a operação se o contador persistente não estiver configurado',async t=>{
 ambiente(t,{NODE_ENV:'production',AI_TUTOR_ENABLED:'true',GROQ_API_KEY:'ficticia'});
 await assert.rejects(cotaDaIa('sem-banco','rede-sem-banco','2026-12-30'),/contador|banco/i);
});
test('PEM-048: configurações inválidas de teto não viram permissões silenciosas',async t=>{
 ambiente(t,{NODE_ENV:'test'});
 for(const limit of ['0','-1','2.5','Infinity','foo','2147483648']){
  process.env.AI_DAILY_LIMIT=limit;
  await assert.rejects(cotaDaIa('config-finita','rede-config','2026-12-30'),/cota|teto|limite/i);
 }
});
test('PEM-048: RPC persistente separa alunos na mesma rede e aplica o teto diário compartilhado',async t=>{
 ambiente(t,{...cfg,AI_DAILY_LIMIT:'50'});
 const counts=new Map<string,number>();
 const calls:{bucket:string;max_count:number;seconds:number}[]=[];
 const hash=(value:string)=>createHmac('sha256',HMAC).update(value).digest('hex');
 globalThis.fetch=async (input,init)=>{
  const url=new URL(input instanceof Request?input.url:String(input));
  assert.equal(url.origin,BUCKET_URL);
  assert.equal(url.pathname,'/rest/v1/rpc/take_rate_limit');
  const body=typeof init?.body==='string'?init.body:input instanceof Request?await input.text():'';
  const row=JSON.parse(body);
  calls.push(row);
  const count=(counts.get(row.bucket)||0)+1;
  counts.set(row.bucket,count);
  return Response.json(count<=row.max_count);
 };
 for(const aluno of ['aluno-a','aluno-b']){
  for(let i=0;i<IA_POR_PESSOA;i++)assert.equal(await cotaDaIa(aluno,'rede-compartilhada','2026-12-30'),null);
  assert.match((await cotaDaIa(aluno,'rede-compartilhada','2026-12-30'))?.error||'',/25 pedidos/);
 }
 assert.equal(counts.get(hash('ia:pessoa:aluno-a')),26);
 assert.equal(counts.get(hash('ia:pessoa:aluno-b')),26);
 assert.match((await cotaDaIa('aluno-c','rede-compartilhada','2026-12-30'))?.error||'',/cota de hoje/);
 assert.equal(counts.get(hash('ia:dia:2026-12-30')),51);
 assert.equal(await cotaDaIa('aluno-c','rede-compartilhada','2026-12-31'),null);
 assert.equal(counts.get(hash('ia:dia:2026-12-31')),1);
 assert.ok(calls.every(row=>/^[a-f0-9]{64}$/.test(row.bucket)&&row.max_count>0&&row.seconds>0));
 assert.ok(calls.some(row=>row.max_count===50&&row.seconds===86400));
});
test('PEM-048: falha no RPC não autoriza chamada',async t=>{
 ambiente(t,cfg);
 globalThis.fetch=async (input)=>{
  const url=new URL(input instanceof Request?input.url:String(input));
  assert.equal(url.origin,BUCKET_URL);
  return Response.json({code:'XXX',message:'fixture indisponível'},{status:503});
 };
 await assert.rejects(cotaDaIa('rpc-falha','rede-fixture','2026-12-30'),/contador/i);
});
test('PEM-019: uma chave isolada nunca autoriza uso real',t=>{
 ambiente(t,{GROQ_API_KEY:'ficticia'});
 for(const flag of [undefined,'false','TRUE','1']){
  if(flag===undefined)delete process.env.AI_TUTOR_ENABLED;else process.env.AI_TUTOR_ENABLED=flag;
  assert.equal(groqConfigured(),false);
 }
 process.env.AI_TUTOR_ENABLED='true';
 assert.equal(groqConfigured(),true);
 delete process.env.GROQ_API_KEY;
 assert.equal(groqConfigured(),false);
});

test('PEM-016: cronograma usa datas de Brasília, semanas parciais e revisão no próprio dia',()=>{
 assert.match(contextoPrazo('2027-01-16','2026-12-30'),/17 dia\(s\).*3 semana\(s\)/);
 assert.match(contextoPrazo('2024-03-01','2024-02-28'),/2 dia\(s\).*1 semana\(s\)/);
 assert.match(contextoPrazo('2026-12-30','2026-12-30'),/A prova é hoje.*sem criar semanas futuras/);
 assert.match(contextoPrazo(undefined,'2026-12-30'),/assuma 8 semanas/);
 assert.match(contextoPrazo('2027-01-16','2026-12-30'),/Não inclua tarefas posteriores/);
});
test('PEM-019: sem liberação explícita, a rota responde em preparação e nenhuma chamada externa acontece',async t=>{
 ambiente(t,{NODE_ENV:'production',AI_TUTOR_ENABLED:'false',GROQ_API_KEY:'ficticia'});
 let chamadas=0;
 globalThis.fetch=async()=>{chamadas++;throw Error('Não era para chamar nenhum serviço.');};
 const response=await POST(new Request('http://localhost/api/ia',{method:'POST',headers:{origin:'http://localhost','content-type':'application/json'},body:'{"mode":"questao","topic":"porcentagem"}'}));
 assert.equal(response.status,503);
 assert.match((await response.json()).error,/em preparação/i);
 assert.equal(chamadas,0);
});

test('PEM-048: função SQL real de rate_limits conserva contadores e restringe execução ao serviço',async t=>{
 const db=await PGlite.create();
 t.after(()=>db.close());
 const base=readFileSync(new URL('../supabase/migrations/20260922160652_pem_platform.sql',import.meta.url),'utf8');
 const atual=readFileSync(new URL('../supabase/migrations/20260923235816_release_security_limits.sql',import.meta.url),'utf8');
 const inicio=base.indexOf('create table public.rate_limits(');
 const fim=base.indexOf('create function public.take_rate_limit',inicio);
 const sql=atual.slice(0,atual.indexOf('-- A student can keep a useful history'));
 assert.ok(inicio>=0&&fim>inicio&&sql.includes('grant execute on function public.take_rate_limit'));
 await db.exec('create role anon; create role authenticated; create role service_role bypassrls;');
 await db.exec(base.slice(inicio,fim));
 await db.exec(sql);
 await db.exec('grant all on public.rate_limits to service_role; set role service_role;');
 const reservar=async(bucket:string,max:number,seconds:number)=>(await db.query<{permitido:boolean}>('select public.take_rate_limit($1,$2,$3) permitido',[bucket,max,seconds])).rows[0].permitido;
 for(const bucket of ['pessoa-a','pessoa-b']){
  for(let i=0;i<25;i++)assert.equal(await reservar(bucket,25,600),true);
  assert.equal(await reservar(bucket,25,600),false);
 }
 assert.equal((await db.query<{count:number}>("select count from public.rate_limits where key='pessoa-a'")).rows[0].count,26);
 assert.equal((await db.query<{count:number}>("select count from public.rate_limits where key='pessoa-b'")).rows[0].count,26);
 assert.equal(await reservar('dia-30',2,86400),true);
 assert.equal(await reservar('dia-30',2,86400),true);
 assert.equal(await reservar('dia-30',2,86400),false);
 assert.equal(await reservar('dia-31',2,86400),true);
 await db.exec('reset role; set role anon;');
 await assert.rejects(db.query("select public.take_rate_limit('visitante',25,600)"),/permission denied/i);
});
