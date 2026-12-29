import {test,expect} from '@playwright/test';
import {createHmac} from 'node:crypto';

test('PEM-069: turma importa apenas anotações da chave verificada',async({page,context,baseURL})=>{
 const secret=process.env.PEM_TEST_TURMA_SECRET;
 test.skip(!secret,'Requer servidor local com segredo sintético');
 const payload=Buffer.from(JSON.stringify({id:'00000000-0000-4000-8000-000000000001',name:'Teste',exp:Math.floor(Date.now()/1000)+600})).toString('base64url');
 const mac=createHmac('sha256',secret!).update(payload).digest('base64url');
 await context.addCookies([{url:baseURL!,name:'pem_turma',value:payload+'.'+mac}]);
 await page.addInitScript(()=>{
  localStorage.setItem('pem-note-outro-aula-1','Outro aluno');
  localStorage.setItem('pem-note-teste-aula-1','Nota de teste');
 });
 await page.route('**/api/legacy-key',route=>route.fulfill({json:{legacyKey:'teste'}}));
 await page.goto('/estudar');
 await page.getByRole('button',{name:/Importar dados locais/}).click();
 await expect(page.getByText(/Dados antigos salvos neste navegador/)).toBeVisible();
 const data=await page.evaluate(()=>JSON.parse(localStorage.getItem('pem-v2-progress-turma-00000000-0000-4000-8000-000000000001')!));
 expect(data.progress.notes['aula-1']).toBe('Nota de teste');
 await page.reload();
 await expect(page.getByRole('button',{name:/Importar dados locais/})).toHaveCount(0);
});
