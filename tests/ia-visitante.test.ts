import {test,type TestContext} from 'node:test';
import assert from 'node:assert/strict';
import {createHmac} from 'node:crypto';
import * as visitante from '../src/lib/server/ia-visitante';
import * as limites from '../src/lib/server/limits';
import {buscarMaterialPublico,criarBuscaEditorial,fontesDaIa} from '../src/lib/materiais';
import manifest from '../content/editorial-manifest.json';

const names=['NODE_ENV','SUPABASE_URL','SUPABASE_SERVICE_ROLE_KEY','IDENTITY_HMAC_KEY','AI_DAILY_LIMIT','AI_TUTOR_ENABLED','AI_VISITOR_ENABLED','AI_VISITOR_TRUST_INGRESS','GROQ_API_KEY'] as const;
const env=process.env as Record<string,string|undefined>;
const HMAC='somente-fixture-opaca-com-mais-de-trinta-e-dois-caracteres';
const URL='http://localhost:19998';
const cfg={NODE_ENV:'production',SUPABASE_URL:URL,SUPABASE_SERVICE_ROLE_KEY:'servico-ficticio',IDENTITY_HMAC_KEY:HMAC,AI_DAILY_LIMIT:'240',AI_TUTOR_ENABLED:'true',GROQ_API_KEY:'groq-ficticia'} as const;
function ambiente(t:TestContext,values:Partial<Record<(typeof names)[number],string>>){
 const previous=Object.fromEntries(names.map(k=>[k,env[k]]));
 const fetchOriginal=globalThis.fetch;
 for(const k of names){const value=values[k];if(value===undefined)delete env[k];else env[k]=value;}
 globalThis.fetch=async()=>{throw Error('Nenhuma chamada externa é permitida.');};
 t.after(()=>{for(const k of names){const v=previous[k];if(v===undefined)delete env[k];else env[k]=v;}globalThis.fetch=fetchOriginal;});
}
function bancoFalso(){
 const counts=new Map<string,number>();
 const hash=(value:string)=>createHmac('sha256',HMAC).update(value).digest('hex');
 globalThis.fetch=async(input,init)=>{
  const url=new globalThis.URL(input instanceof Request?input.url:String(input));
  assert.equal(url.origin,URL);
  if(url.pathname==='/rest/v1/rate_limits'){
   const filtro=url.searchParams.get('key');assert.ok(filtro&&filtro.startsWith('eq.'));
   const count=counts.get(filtro.slice(3));
   return Response.json(count===undefined?[]:[{count}]);
  }
  assert.equal(url.pathname,'/rest/v1/rpc/take_rate_limit');
  const body=typeof init?.body==='string'?init.body:input instanceof Request?await input.text():'';
  const {bucket,max_count}=JSON.parse(body);
  assert.match(bucket,/^[a-f0-9]{64}$/);
  const count=(counts.get(bucket)||0)+1;counts.set(bucket,count);
  return Response.json(count<=max_count);
 };
 return {counts,hash};
}
test('PEM-048: opt-in de visitante é independente e depende do contador persistente',t=>{
 ambiente(t,cfg);
 assert.equal(visitante.iaVisitanteSolicitada(),false);assert.equal(visitante.iaVisitanteDisponivel(),false);
 for(const flag of ['false','TRUE','1']){env.AI_VISITOR_ENABLED=flag;assert.equal(visitante.iaVisitanteDisponivel(),false);}
 env.AI_VISITOR_ENABLED='true';assert.equal(visitante.iaVisitanteDisponivel(),false);
 env.AI_VISITOR_TRUST_INGRESS='true';assert.equal(visitante.iaVisitanteDisponivel(),true);
 delete env.SUPABASE_URL;assert.equal(visitante.iaVisitanteDisponivel(),false);env.SUPABASE_URL=URL;
 env.AI_TUTOR_ENABLED='false';assert.equal(visitante.iaVisitanteDisponivel(),false);
});
test('PEM-048: aparelho usa token aleatório assinado, expirável, restrito à rota e inacessível ao JavaScript',t=>{
 ambiente(t,cfg);
 const now=1800000000;
 const a=visitante.emitirAparelho(now),b=visitante.emitirAparelho(now);
 assert.notEqual(a.id,b.id);assert.match(a.id,/^[a-f0-9]{32}$/);
 assert.equal(visitante.lerAparelho(a.token,now)?.id,a.id);
 const parts=a.token.split('.');
 const adulterado=parts.map((value,i)=>i===1?'0'.repeat(32):value).join('.');
 assert.equal(visitante.lerAparelho(adulterado,now),null);
 assert.equal(visitante.lerAparelho(a.token,now+visitante.VISITANTE_MAX_AGE),null);
 assert.equal(visitante.lerAparelho(b.token+'extra',now),null);
 assert.equal(visitante.cookieDoAparelho.httpOnly,true);
 assert.equal(visitante.cookieDoAparelho.secure,true);
 assert.equal(visitante.cookieDoAparelho.sameSite,'strict');
 assert.equal(visitante.cookieDoAparelho.path,'/api/ia');
 assert.equal(visitante.cookieDoAparelho.maxAge,86400);
});
test('PEM-048: nunca rebaixa conta com sessão, inclusive expirada, ao modo visitante',()=>{
 for(const name of ['pem_turma','pem_session','sb-project-auth-token','sb-project-auth-token.0'])assert.equal(visitante.temCookieDeConta([{name}]),true);
 assert.equal(visitante.temCookieDeConta([{name:visitante.VISITANTE_COOKIE}]),false);
});
test('PEM-048: dois aparelhos e conta têm contadores independentes e o mesmo teto diário',async t=>{
 ambiente(t,{...cfg,AI_VISITOR_ENABLED:'true'});
 const {hash,counts}=bancoFalso();
 const a=visitante.emitirAparelho(),b=visitante.emitirAparelho();
 for(const aparelho of [a.id,b.id]){
  for(let i=0;i<25;i++)assert.equal(await limites.cotaDaIaAparelho(aparelho,'rede-ficticia','2026-12-30'),null);
  assert.match((await limites.cotaDaIaAparelho(aparelho,'rede-ficticia','2026-12-30'))?.error||'',/25 pedidos/);
 }
 assert.equal(counts.get(hash('ia:aparelho:'+a.id)),25);
 assert.equal(counts.get(hash('ia:aparelho:'+b.id)),25);
 assert.equal(await limites.cotaDaIa(a.id,'rede-ficticia','2026-12-30'),null);
 assert.equal(counts.get(hash('ia:pessoa:'+a.id)),1);
 assert.equal(counts.get(hash('ia:dia:2026-12-30')),51);
 assert.equal(counts.get(hash('ia:visitante:dia:2026-12-30')),50);
});
test('PEM-048: apagar o cookie não contorna o teto de rede e o contador nunca cai para memória',async t=>{
 ambiente(t,{...cfg,AI_DAILY_LIMIT:'900',AI_VISITOR_ENABLED:'true'});
 const {counts,hash}=bancoFalso();
 for(let i=0;i<100;i++)assert.equal(await limites.cotaDaIaAparelho(visitante.emitirAparelho().id,'rede-ficticia','2026-12-30'),null);
 const tamanho=counts.size;
 for(let i=0;i<100;i++){
  const novo=visitante.emitirAparelho().id;
  assert.match((await limites.cotaDaIaAparelho(novo,'rede-ficticia','2026-12-30'))?.error||'',/rede/);
  assert.equal(counts.has(hash('ia:aparelho:'+novo)),false);
 }
 assert.equal(counts.size,tamanho);
 assert.equal(counts.get(hash('ia:visitante:rede:rede-ficticia')),100);
 assert.equal(counts.get(hash('ia:rede:rede-ficticia')),100);
 assert.equal(await limites.cotaDaIa('aluno-a','rede-ficticia','2026-12-30'),null);
 delete env.SUPABASE_URL;env.NODE_ENV='development';
 await assert.rejects(limites.cotaDaIaAparelho(visitante.emitirAparelho().id,'rede-ficticia','2026-12-30'),/contador|banco/i);
});
test('PEM-048: busca visitante não recebe chunk class-only mesmo se permitido para tutor de aluno',()=>{
 const source={...manifest.resources[0],pedagogicalReviewed:true,permissions:{...manifest.resources[0].permissions,tutor:{approved:true,evidence:'Autorização fictícia somente para turma'}}};
 const chunk={sourceId:source.id,reviewed:true,authorized:true,text:'Termo inventado zefirono candurante',subject:'Teste fictício'};
 const buscaAluno=criarBuscaEditorial([chunk],[source]);
 assert.ok(fontesDaIa('zefirono candurante',false,buscaAluno).some(x=>x.text.includes('zefirono')));
 assert.equal(fontesDaIa('zefirono candurante',true,buscaAluno).length,0);
 assert.equal(buscarMaterialPublico('zefirono candurante').length,0);
});

test('PEM-048: visitante falha fechado sem ingresso atestado ou endereço válido',t=>{
 ambiente(t,{...cfg,AI_VISITOR_ENABLED:'true'});
 const req=(header?:string)=>new Request('https://pem.test/api/ia',{headers:header?{'x-forwarded-for':header}:{}});
 assert.throws(()=>visitante.redeVisitante(req('192.0.2.5')),/ingresso/i);
 env.AI_VISITOR_TRUST_INGRESS='true';
 assert.throws(()=>visitante.redeVisitante(req()),/rede/i);
 assert.throws(()=>visitante.redeVisitante(req('fabricado')),/rede/i);
 assert.equal(visitante.redeVisitante(req('192.0.2.5, 192.0.2.7')),'192.0.2.5');
 assert.equal(visitante.redeVisitante(req('2001:db8::1')),'2001:db8::1');
});

test('PEM-048: subcota de um quarto preserva margem diária das contas e teto global comum',async t=>{
 ambiente(t,{...cfg,AI_DAILY_LIMIT:'4',AI_VISITOR_ENABLED:'true'});
 const {counts,hash}=bancoFalso();
 const dia='2026-12-30',rede='rede-ficticia';
 assert.equal(await limites.cotaDaIaAparelho(visitante.emitirAparelho().id,rede,dia),null);
 const tamanho=counts.size;
 for(let i=0;i<100;i++)assert.match((await limites.cotaDaIaAparelho(visitante.emitirAparelho().id,rede,dia))?.error||'',/visitantes/);
 assert.equal(counts.size,tamanho);
 for(let i=0;i<3;i++)assert.equal(await limites.cotaDaIa('aluno-'+i,rede,dia),null);
 assert.match((await limites.cotaDaIa('aluno-4',rede,dia))?.error||'',/cota de hoje/);
 assert.equal(counts.get(hash('ia:visitante:dia:'+dia)),1);
 assert.equal(counts.get(hash('ia:dia:'+dia)),5);
});
