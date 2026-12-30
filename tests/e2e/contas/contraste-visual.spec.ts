import {test,expect} from '@playwright/test';
import {abrir} from '../acessibilidade-matriz';
import {capturaContraste,contrastePixels,medirLogin} from '../contraste-pixels';
import {SERVICOS,SENHA_ALUNO} from '../ambiente';

for(const width of [360,1280])for(const role of ['turma','aluno'] as const)test(`PEM-065 fundo real: selo do Tutor e Aulas ${role} ${width}px`,async({page,request,baseURL},info)=>{
 test.setTimeout(90000);
 expect(new URL(baseURL!).hostname).toMatch(/^(localhost|127\.0\.0\.1)$/);
 expect((await request.post(`${SERVICOS}/controle`,{data:{}})).ok()).toBe(true);
 expect((await page.request.post('/api/login',{headers:{origin:baseURL!},data:{matricula:'9900001',senha:role==='turma'?'01/02/2009':SENHA_ALUNO}})).ok()).toBe(true);
 await page.setViewportSize({width,height:844});
 await abrir(page,'/estudar/tutor');
 await capturaContraste(page.locator('.chat-messages > .empty'),'tutor',info);
 await contrastePixels(page.locator('.chat-messages .seal'),'.seal',info);
 await abrir(page,'/estudar/aulas');
 const placeholders=page.locator('.call-card .call-ph');
 expect(await placeholders.count()).toBeGreaterThan(0);
 await capturaContraste(page.locator('.call-card').first(),'aula-autenticada',info);
 for(let i=0;i<await placeholders.count();i++)await contrastePixels(placeholders.nth(i),`.call-ph[${i}]`,info);
});

for(const width of [360,1280])test(`PEM-065 fundos reais: erro e recuperação fictícios ${width}px`,async({page,request,baseURL},info)=>{
 test.setTimeout(120000);
 expect(new URL(baseURL!).hostname).toMatch(/^(localhost|127\.0\.0\.1)$/);
 expect((await request.post(`${SERVICOS}/controle`,{data:{}})).ok()).toBe(true);
 await page.setViewportSize({width,height:844});
 await abrir(page,'/');await page.getByLabel('Matrícula',{exact:true}).fill('9900001');
 await page.getByLabel('Senha',{exact:true}).fill('00/00/0000');
 await page.getByRole('button',{name:'Entrar para estudar'}).click();
 await expect(page.getByText('Confira a matrícula e a senha.')).toBeVisible();await medirLogin(page,width,'erro',info);
 await abrir(page,'/');await page.getByRole('button',{name:'Tenho um código para criar minha senha pessoal'}).click();
 await medirLogin(page,width,'ativacao',info);
 await abrir(page,'/');await page.getByRole('button',{name:'Solicitar um código de recuperação'}).click();
 await medirLogin(page,width,'recuperacao',info);
});
