import {test,expect} from '@playwright/test';
import {SERVICOS} from '../ambiente';

test('PEM-069: turma importa apenas anotações da chave verificada',async({page,request,baseURL})=>{
 await request.post(`${SERVICOS}/controle`,{data:{}});
 const login=await page.request.post('/api/login',{headers:{origin:baseURL!},data:{matricula:'9900002',senha:'01/02/2009'}});
 expect(login.ok()).toBe(true);
 await page.addInitScript(()=>{
  localStorage.setItem('pem-note-outro-aula-1','Outro aluno');
  localStorage.setItem('pem-note-teste-aula-1','Nota de teste');
 });
 await page.route('**/api/legacy-key',route=>route.fulfill({json:{legacyKey:'teste'}}));
 await page.goto('/estudar');
 await page.getByRole('button',{name:/Importar dados locais/}).click();
 await expect(page.getByText(/Dados antigos salvos neste navegador/)).toBeVisible();
 const notes=await page.evaluate(()=>{
  const keys=Object.keys(localStorage).filter(key=>key.startsWith('pem-v2-progress-turma-'));
  return keys.map(key=>JSON.parse(localStorage.getItem(key)!).progress.notes);
 });
 expect(notes).toEqual([{'aula-1':'Nota de teste'}]);
 await page.reload();
 await expect(page.getByRole('button',{name:/Importar dados locais/})).toHaveCount(0);
});
