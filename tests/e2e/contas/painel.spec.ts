import {test,expect} from '@playwright/test';
import {SERVICOS,SENHA_ADMIN} from '../ambiente';
test.use({viewport:{width:390,height:844}});
test('atende dois pedidos pelo celular e pergunta antes de trocar um código que vale',async({page,request,baseURL})=>{
 expect((await request.post(`${SERVICOS}/controle`,{data:{}})).ok()).toBe(true);
 expect((await request.post(`${SERVICOS}/controle/admin`,{data:{matriculas:['9900007','9900001']}})).ok()).toBe(true);
 for(const matricula of ['9900007','9900001'])expect((await request.post('/api/recovery',{headers:{origin:baseURL!},data:{matricula}})).ok()).toBe(true);
 await page.goto('/?area=admin');await page.getByLabel('Matrícula',{exact:true}).fill('9900001');await page.getByLabel('Senha',{exact:true}).fill(SENHA_ADMIN);await page.getByRole('button',{name:'Entrar na administração'}).click();
 const linhas=page.locator('.resource-list>div'),codigo=page.getByRole('region',{name:'Código individual gerado'}).locator('code');
 await expect(linhas.first()).toContainText('Recuperação solicitada');
 await page.getByLabel('Mostrar').selectOption('recuperar');await expect(linhas).toHaveCount(2);
 await page.getByLabel('Buscar aluno').fill('elida conceicao');await expect(linhas).toHaveCount(1);await expect(linhas).not.toContainText('Código válido');await linhas.getByRole('button').click();await expect(codigo).toBeVisible();const primeiro=await codigo.innerText();
 page.once('dialog',d=>{expect(d.message()).toContain('já tem um código que ainda vale');void d.dismiss();});await linhas.getByRole('button').click();await expect(codigo).toHaveText(primeiro);
 page.once('dialog',d=>void d.accept());await linhas.getByRole('button').click();await expect(codigo).not.toHaveText(primeiro);
 await page.getByLabel('Buscar aluno').fill('9900001');await expect(linhas).toHaveCount(1);await linhas.getByRole('button').click();await expect(page.getByRole('heading',{name:'Matrícula 9900001',exact:true})).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});
