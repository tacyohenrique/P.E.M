import {test,expect} from '@playwright/test';
import {SENHA_ALUNO} from '../ambiente';

test('PEM-061: decide entre duas notas e volta a sincronizar',async({page,baseURL})=>{
 const login=await page.request.post('/api/login',{headers:{origin:baseURL!},data:{matricula:'9900007',senha:SENHA_ALUNO}});
 expect(login.ok()).toBe(true);
 const initial=await page.request.put('/api/progress',{headers:{origin:baseURL!},data:{revision:0,progress:{notes:{'aula-1':'Anotação da conta pessoal.'}}}});
 expect(initial.ok()).toBe(true);
 await page.goto('/estudar');
 await expect(page.getByText('Sincronizado com sua conta')).toBeVisible();
 await page.evaluate(()=>{
  const key=Object.keys(localStorage).find(k=>k.startsWith('pem-v2-progress-'))!;
  const data=JSON.parse(localStorage.getItem(key)!);
  data.pending=true;
  data.revision=0;
  data.base={};
  data.progress.notes={'aula-1':'Outra versão','aula-2':'Nota independente'};
  localStorage.setItem(key,JSON.stringify(data));
 });
 await page.reload();
 await expect(page.getByText('Outra versão',{exact:true})).toBeVisible();
 await expect(page.getByText('Anotação da conta pessoal.',{exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Manter deste aparelho'}).click();
 await expect(page.getByText('Sincronizado com sua conta')).toBeVisible();
 const {progress}=await (await page.request.get('/api/progress')).json();
 expect(progress.notes).toMatchObject({'aula-1':'Outra versão','aula-2':'Nota independente'});
});
