import {test,expect} from '@playwright/test';

test('PEM-060: importa estudo local e continua em outro aparelho',async({browser,baseURL})=>{
 test.skip(process.env.PEM_TURMA_STORAGE!=='true','Apenas no ambiente de teste da migração');
 const a=await browser.newContext({baseURL}),b=await browser.newContext({baseURL});
 try{
  for(const ctx of [a,b]){
   const login=await ctx.request.post('/api/login',{headers:{origin:baseURL!},data:{matricula:'9900002',senha:'01/02/2009'}});
   expect(login.ok()).toBe(true);
  }
  const page=await a.newPage();
  await page.goto('/');
  await page.waitForFunction(()=>Object.keys(localStorage).some(k=>k.startsWith('pem-v2-progress-turma-')));
  await page.evaluate(()=>{
   const key=Object.keys(localStorage).find(k=>k.startsWith('pem-v2-progress-turma-'))!;
   localStorage.setItem(key,JSON.stringify({progress:{notes:{'aula-1':'Nota original'}}}));
   localStorage.setItem(key.replace('progress','writing'),JSON.stringify([{id:crypto.randomUUID(),theme:'Versão local',text:'Texto',date:new Date().toISOString()}]));
  });
  await page.goto('/estudar/redacao');
  await page.getByRole('button',{name:'Minhas versões'}).click();
  await expect(page.getByText('Versão local',{exact:true})).toBeVisible();
  await expect.poll(async()=>(await (await b.request.get('/api/progress')).json()).progress?.notes?.['aula-1']).toBe('Nota original');
  const other=await b.newPage();
  await other.goto('/estudar/redacao');
  await other.getByRole('button',{name:'Minhas versões'}).click();
  await expect(other.getByText('Versão local',{exact:true})).toHaveCount(1);
  const headers={origin:baseURL!};
  expect((await a.request.post('/api/turma-session',{headers})).status()).toBe(200);
  expect((await a.request.post('/api/logout?all',{headers})).status()).toBe(200);
  expect((await b.request.post('/api/turma-session',{headers})).status()).toBe(401);
  expect((await b.request.get('/api/progress')).status()).toBe(401);
 }finally{await a.close();await b.close();}
});
