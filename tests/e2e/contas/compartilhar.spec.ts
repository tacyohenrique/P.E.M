import {test,expect} from '@playwright/test';
import {SENHA_ALUNO} from '../ambiente';

test('PEM-067: nomes, revogação e resposta uniforme',async({browser,baseURL})=>{
 const a=await browser.newContext({baseURL}),b=await browser.newContext({baseURL});
 const headers={origin:baseURL!};
 try{
  for(const [ctx,matricula] of [[a,'9900001'],[b,'9900007']] as const){
   const result=await ctx.request.post('/api/login',{headers,data:{matricula,senha:SENHA_ALUNO}});
   expect(result.ok()).toBe(true);
  }
  const {essay}=await (await a.request.post('/api/essays',{headers,data:{theme:'Tema fictício',text:'Redação fictícia'}})).json();
  const send=async(matricula:string)=>a.request.post('/api/essays/share',{headers,data:{essayId:essay.id,matricula}});
  const missing=await send('9999999'),valid=await send('9900007');
  expect(missing.status()).toBe(valid.status());
  expect(await missing.json()).toEqual(await valid.json());
  const list='/api/essays/share?id='+essay.id;
  expect((await (await b.request.get(list)).json()).recipients).toEqual([]);
  const page=await a.newPage();
  await page.goto('/estudar/redacao');
  await page.getByRole('button',{name:'Minhas versões'}).click();
  await page.getByRole('button',{name:'Compartilhar ou revogar'}).click();
  const revoke=page.getByRole('button',{name:/Revogar acesso de Élida/});
  await expect(revoke).toBeVisible();
  const received=async()=>(await (await b.request.get('/api/essays')).json()).essays;
  expect((await received())[0].author).toContain('Ana');
  await revoke.click();
  await expect(revoke).toHaveCount(0);
  expect(await received()).toEqual([]);
 }finally{await a.close();await b.close();}
});
