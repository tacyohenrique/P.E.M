import {test,expect} from '@playwright/test';
import {SERVICOS} from '../ambiente';

const minutos=60_000;

test('PEM-062: renova a sessão com atividade e para de renovar após inatividade',async({page,request,baseURL})=>{
 await request.post(`${SERVICOS}/controle`,{data:{}});
 // O relógio simulado controla somente o navegador; o servidor local continua assinando cookies reais de teste.
 await page.clock.install();
 const login=await page.request.post('/api/login',{headers:{origin:baseURL!},data:{matricula:'9900002',senha:'01/02/2009'}});
 expect(login.ok()).toBe(true);
 const renovacoes:string[]=[];
 page.on('request',req=>{
  if(new URL(req.url()).pathname==='/api/turma-session'&&req.method()==='POST')renovacoes.push(req.url());
 });
 await page.goto('/estudar');
 await expect(page.locator('#main')).toHaveAttribute('aria-busy','false');
 await expect(page.locator('.topbar')).toContainText('3º A DS');
 expect(await page.evaluate(()=>document.visibilityState)).toBe('visible');

 // Após 15 minutos sem interação, o temporizador não deve fazer uma chamada de renovação.
 await page.clock.fastForward(15*minutos);
 expect(renovacoes).toHaveLength(0);

 // Uma interação real volta a habilitar a renovação. Não simulamos a resposta da API.
 await page.locator('.topbar').click();
 const resposta=page.waitForResponse(r=>new URL(r.url()).pathname==='/api/turma-session'&&r.request().method()==='POST');
 await page.clock.fastForward(5*minutos);
 const renovada=await resposta;
 expect(renovada.status()).toBe(200);
 expect(await renovada.headerValue('set-cookie')).toMatch(/pem_turma=.*Max-Age=1800/i);
 expect(renovacoes).toHaveLength(1);
 await expect(page).toHaveURL(/\/estudar$/);

 // Mais uma janela acima do limite de inatividade não pode prolongar a sessão.
 await page.clock.fastForward(15*minutos);
 expect(renovacoes).toHaveLength(1);
});

test('PEM-062: bloquear aluno fictício expulsa duas sessões abertas na próxima renovação (até 5 minutos de relógio do navegador)',async({browser,request,baseURL})=>{
 test.setTimeout(60_000);
 const contexts=await Promise.all([browser.newContext({baseURL}),browser.newContext({baseURL})]);
 const pages=await Promise.all(contexts.map(context=>context.newPage()));
 const escola=(bloqueada:boolean)=>request.post(`${SERVICOS}/controle/turma`,{data:{matricula:'9900002',bloqueada}});
 const headers={origin:baseURL!};
 try{
  expect((await escola(false)).ok()).toBe(true);
  await request.post(`${SERVICOS}/controle`,{data:{}});
  for(const [index,page] of pages.entries()){
   await page.clock.install();
   const login=await contexts[index].request.post('/api/login',{headers,data:{matricula:'9900002',senha:'01/02/2009'}});
   expect(login.ok()).toBe(true);
   await page.goto('/estudar');
   await expect(page.locator('.topbar')).toContainText('3º A DS');
   await expect(page.locator('#main')).toHaveAttribute('aria-busy','false');
   const cookie=(await contexts[index].cookies()).find(item=>item.name==='pem_turma');
   expect(cookie?.httpOnly).toBe(true);
   expect(cookie?.sameSite).toBe('Lax');
  }
  expect((await escola(true)).ok()).toBe(true);
  for(const [index,page] of pages.entries()){
   await page.bringToFront();
   expect(await page.evaluate(()=>document.visibilityState)).toBe('visible');
   const resposta=page.waitForResponse(r=>new URL(r.url()).pathname==='/api/turma-session'&&r.request().method()==='POST');
   await page.locator('.topbar').click();
   await page.clock.fastForward(5*minutos);
   expect((await resposta).status()).toBe(401);
   await expect(page.getByLabel('Matrícula',{exact:true})).toBeVisible();
   expect((await contexts[index].cookies()).some(item=>item.name==='pem_turma')).toBe(false);
   await page.goto('/estudar');
   await expect(page.getByLabel('Matrícula',{exact:true})).toBeVisible();
   const bloqueada=await contexts[index].request.post('/api/login',{headers,data:{matricula:'9900002',senha:'01/02/2009'}});
   expect(bloqueada.status()).toBe(401);
   expect(await bloqueada.json()).toEqual({error:'Confira a matrícula e a senha.'});
  }
 }finally{
  await escola(false);
  await Promise.all(contexts.map(context=>context.close()));
 }
});

test('PEM-062: sair de todos revoga a sessão de outro navegador, preserva outro aluno e permite novo login',async({browser,request,baseURL})=>{
 test.skip(process.env.PEM_TURMA_STORAGE!=='true','Requer a flag de armazenamento de turma somente no ambiente fictício.');
 await request.post(`${SERVICOS}/controle`,{data:{}});
 const contexts=await Promise.all([browser.newContext({baseURL}),browser.newContext({baseURL}),browser.newContext({baseURL})]);
 const [a,b,c]=contexts;
 const headers={origin:baseURL!};
 const login=(ctx:typeof a,matricula:string)=>ctx.request.post('/api/login',{headers,data:{matricula,senha:'01/02/2009'}});
 try{
  for(const [context,id] of [[a,'9900002'],[b,'9900002'],[c,'9900001']] as const){
   expect((await login(context,id)).ok()).toBe(true);
   expect((await context.request.get('/api/progress')).status()).toBe(200);
   expect((await context.request.post('/api/turma-session',{headers})).status()).toBe(200);
  }
  expect((await a.request.post('/api/logout?all',{headers})).status()).toBe(200);
  expect((await b.request.get('/api/progress')).status()).toBe(401);
  expect((await b.request.post('/api/turma-session',{headers})).status()).toBe(401);
  expect((await b.cookies()).some(cookie=>cookie.name==='pem_turma')).toBe(false);
  expect((await c.request.get('/api/progress')).status()).toBe(200);
  expect((await c.request.post('/api/turma-session',{headers})).status()).toBe(200);
  expect((await login(b,'9900002')).ok()).toBe(true);
  expect((await b.request.get('/api/progress')).status()).toBe(200);
  expect((await a.request.get('/api/progress')).status()).toBe(401);
 }finally{await Promise.all(contexts.map(context=>context.close()));}
});

test('primeiro acesso da turma em dois navegadores mantém as duas sessões válidas',async({browser,request,baseURL})=>{
 test.skip(process.env.PEM_TURMA_STORAGE!=='true','Requer armazenamento fictício.');
 await request.post(`${SERVICOS}/controle`,{data:{}});
 const contexts=await Promise.all([browser.newContext({baseURL}),browser.newContext({baseURL})]);
 try{
  const headers={origin:baseURL!};
  const response=await Promise.all(contexts.map(c=>c.request.post('/api/login',{headers,data:{matricula:'9901040',senha:'01/02/2009'}})));
  expect(response.map(r=>r.status())).toEqual([200,200]);
  for(const c of contexts)expect((await c.request.get('/api/progress')).status()).toBe(200);
 }finally{await Promise.all(contexts.map(c=>c.close()));}
});
