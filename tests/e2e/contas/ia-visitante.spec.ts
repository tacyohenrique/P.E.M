import {test,expect,type APIRequestContext} from '@playwright/test';
import {SERVICOS,SENHA_ADMIN,SENHA_ALUNO} from '../ambiente';

const COOKIE='__Secure-pem_ia_aparelho';
const rede={'x-forwarded-for':'192.0.2.42'};
test.skip(process.env.PEM_VISITOR_IA_TESTS!=='1','O visitante só é habilitado neste cenário fictício explicitamente selecionado.');

test('PEM-048: dois navegadores visitantes, mesmo Wi-Fi, 25 pedidos cada inclusive sob concorrência',async({browser,request,baseURL})=>{
 expect(new URL(baseURL!).hostname).toMatch(/^(localhost|127\.0\.0\.1)$/);
 expect((await request.post(`${SERVICOS}/controle`,{data:{texto:'Questão fictícia.'}})).ok()).toBe(true);
 const [a,b]=await Promise.all([browser.newContext({baseURL}),browser.newContext({baseURL})]);
 const pedir=(r:APIRequestContext)=>r.post('/api/ia',{headers:{origin:baseURL!,...rede},data:{mode:'questao',audience:'public',topic:'porcentagem'}});
 try{
  const initial=await Promise.all([pedir(a.request),pedir(b.request)]);
  expect(initial.map(r=>r.status())).toEqual([200,200]);
  const cookies=await Promise.all([a,b].map(async ctx=>(await ctx.cookies(`${baseURL}/api/ia`)).find(c=>c.name===COOKIE)));
  expect(cookies.every(c=>c?.httpOnly&&c.secure&&c.sameSite==='Strict'&&c.path==='/api/ia')).toBe(true);
  expect(cookies[0]?.value).not.toBe(cookies[1]?.value);
  expect(cookies.every(c=>c&&c.expires>Math.floor(Date.now()/1000))).toBe(true);
  const results=await Promise.all([a,b].map(async ctx=>Promise.all(Array.from({length:26},()=>pedir(ctx.request)))));
  for(const respostas of results){
   expect(respostas.filter(r=>r.status()===200)).toHaveLength(24);
   const bloqueadas=respostas.filter(r=>r.status()===429);
   expect(bloqueadas).toHaveLength(2);
   expect((await bloqueadas[0].json()).error).toContain('25 pedidos');
  }
  const {pedidos}=await (await request.get(`${SERVICOS}/controle`)).json();
  expect(pedidos).toHaveLength(50);
  const rows=await (await request.get(`${SERVICOS}/rest/v1/rate_limits`)).json();
  expect(rows.every((r:{key:string})=>/^[a-f0-9]{64}$/.test(r.key))).toBe(true);
  const contagens=rows.map((r:{count:number})=>r.count).sort((x:number,y:number)=>x-y);
  expect(contagens).toHaveLength(6);
  // As reservas podem contar tentativas concorrentes que o último hit do
  // aparelho rejeita, mas nunca deixam passar mais de 25 respostas por aparelho.
  expect(contagens.slice(0,2).every((n:number)=>n>=25&&n<=27)).toBe(true);
  expect(contagens.slice(2).every((n:number)=>n>=50&&n<=54)).toBe(true);
 }finally{await Promise.all([a.close(),b.close()]);}
});
test('PEM-048: adulteração e sessão inválida não são rebaixadas nem chamam o provedor',async({request,browser,baseURL})=>{
 expect((await request.post(`${SERVICOS}/controle`,{data:{}})).ok()).toBe(true);
 const payload={mode:'questao',audience:'public',topic:'porcentagem'};
 expect((await request.post('/api/ia',{headers:{origin:'https://outro.test',...rede},data:payload})).status()).toBe(403);
 expect((await request.post('/api/ia',{headers:{origin:baseURL!,...rede},data:{mode:'questao',topic:'porcentagem'}})).status()).toBe(401);
 for(const cookie of [`${COOKIE}=adulterado`,'pem_turma=nao-assinado','pem_session=expirada','sb-fixture-auth-token=invalid']){
  const response=await request.post('/api/ia',{headers:{origin:baseURL!,...rede,cookie},data:payload});
  expect(response.status()).toBe(401);
 }
 const admin=await browser.newContext({baseURL});
 try{
  expect((await admin.request.post('/api/login',{headers:{origin:baseURL!},data:{area:'admin',matricula:'9900001',senha:SENHA_ADMIN}})).ok()).toBe(true);
  expect((await admin.request.post('/api/ia',{headers:{origin:baseURL!,...rede},data:payload})).status()).toBe(403);
  expect((await admin.cookies(`${baseURL}/api/ia`)).some(c=>c.name===COOKIE)).toBe(false);
 }finally{await admin.close();}
 expect((await (await request.get(`${SERVICOS}/controle`)).json()).pedidos).toHaveLength(0);
});
test('PEM-048: falta de contador persistente responde 503 sem cookie nem consumo de provedor',async({request,browser,baseURL})=>{
 expect((await request.post(`${SERVICOS}/controle`,{data:{falhaCota:true}})).ok()).toBe(true);
 const anon=await browser.newContext({baseURL});
 try{
  const r=await anon.request.post('/api/ia',{headers:{origin:baseURL!,...rede},data:{mode:'questao',audience:'public',topic:'porcentagem'}});
  expect(r.status()).toBe(503);
  expect((await anon.cookies(`${baseURL}/api/ia`)).some(c=>c.name===COOKIE)).toBe(false);
  expect((await (await request.get(`${SERVICOS}/controle`)).json()).pedidos).toHaveLength(0);
 }finally{await anon.close();await request.post(`${SERVICOS}/controle`,{data:{}});}
});
test('PEM-048: demonstração habilitada envia só o contexto público, sem identificador do aparelho ao Groq',async({page,request,baseURL})=>{
 expect((await request.post(`${SERVICOS}/controle`,{data:{texto:'A energia diminui na cadeia alimentar. [1]'}})).ok()).toBe(true);
 await page.goto('/demonstracao/tutor');
 await expect(page.getByLabel('Sua dúvida')).toBeVisible();
 await page.getByLabel('Sua dúvida').fill('Por que a energia diminui na cadeia alimentar?');
 await page.getByRole('button',{name:'Enviar pergunta'}).click();
 await expect(page.locator('.source')).toContainText('Ecologia');
 const dispositivo=(await page.context().cookies(`${baseURL}/api/ia`)).find(c=>c.name===COOKIE);
 expect(dispositivo).toBeDefined();
 const r=await page.request.post('/api/ia',{headers:{origin:baseURL!,...rede},data:{mode:'tutor',audience:'public',question:'zefirono candurante',history:[]}});
 expect(r.ok()).toBe(true);
 const dados=await r.json();expect(dados.sources).toEqual([]);expect(dados.semMaterial).toBe(true);
 const {pedidos}=await (await request.get(`${SERVICOS}/controle`)).json();
 expect(pedidos).toHaveLength(1);
 const payload=JSON.stringify(pedidos);
 expect(payload).not.toContain(dispositivo!.value);
 expect(payload).not.toContain(dispositivo!.value.split('.')[1]);
 expect(payload).not.toContain('Guia para o Professor');
});

test('PEM-048: aluno autenticado na demo conserva cota de conta, mas questao/plano públicos não usam contexto da turma',async({browser,request,baseURL})=>{
 expect((await request.post(`${SERVICOS}/controle`,{data:{texto:'Resposta fictícia para estudo público.'}})).ok()).toBe(true);
 const aluno=await browser.newContext({baseURL});
 try{
  expect((await aluno.request.post('/api/login',{headers:{origin:baseURL!},data:{matricula:'9900007',senha:SENHA_ALUNO}})).ok()).toBe(true);
  for(const data of [{mode:'questao',audience:'public',topic:'porcentagem'},{mode:'plano',audience:'public',goal:'ENEM',hours:8,date:''}]){
   expect((await aluno.request.post('/api/ia',{headers:{origin:baseURL!,...rede},data})).ok()).toBe(true);
  }
  expect((await aluno.cookies(`${baseURL}/api/ia`)).some(c=>c.name===COOKIE)).toBe(false);
  const {pedidos}=await (await request.get(`${SERVICOS}/controle`)).json();
  expect(pedidos).toHaveLength(2);
  for(const pedido of pedidos){
   expect(pedido.messages[0].content).toContain('tutor público do P.E.M');
   expect(pedido.messages[0].content).not.toContain('Exemplos do banco da turma');
   expect(pedido.messages[0].content).not.toContain('3º A, Desenvolvimento');
  }
  expect(pedidos[1].messages[1].content).toContain('Horas por semana: 8');
  const rows=await (await request.get(`${SERVICOS}/rest/v1/rate_limits`)).json();
  // O login correto limpa a cota de senha, deixando só três buckets de IA:
  // conta, rede, dia. Nenhuma subcota ou cookie de visitante.
  expect(rows.map((r:{count:number})=>r.count).sort((a:number,b:number)=>a-b)).toEqual([2,2,2]);
 }finally{await aluno.close();}
});
