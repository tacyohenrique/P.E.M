import {test,expect} from '@playwright/test';
import {SENHA_ALUNO} from '../ambiente';

test('PEM-026: a avaliação pertence à versão enviada',async({page,baseURL})=>{
 const login=await page.request.post('/api/login',{headers:{origin:baseURL!},data:{matricula:'9900007',senha:SENHA_ALUNO}});
 expect(login.ok()).toBe(true);
 await page.goto('/estudar/redacao');
 await page.getByRole('button',{name:'Escrever e revisar'}).click();
 await page.getByLabel('Tema da redação').fill('Educação');
 const texto=page.getByLabel('Seu texto',{exact:true});
 const pedir=page.getByRole('button',{name:'Pedir feedback ao tutor'});
 await texto.fill('Texto curto');
 await pedir.click();
 await expect(page.getByText(/pelo menos 200 caracteres/)).toBeVisible();
 await page.route('**/api/essays/review',route=>route.fulfill({json:{feedback:'Revise o argumento.'}}));
 await texto.fill('A educação é um direito. '.repeat(10));
 await pedir.click();
 await expect(page.getByText('Revise o argumento.')).toBeVisible();
 await expect(page.getByRole('link',{name:/Inep 2026/})).toBeVisible();
 await texto.fill('Outra versão.');
 await expect(page.getByText('Revise o argumento.')).toHaveCount(0);
});
