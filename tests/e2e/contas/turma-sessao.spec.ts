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
