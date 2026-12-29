import {test,expect} from '@playwright/test';

test('PEM-068: diferencia falha do banco e sessão expirada',async({page,baseURL})=>{
 const result=await page.request.post('/api/login',{headers:{origin:baseURL!},data:{matricula:'9900001',senha:'Senha-de-Teste-1'}});
 expect(result.ok()).toBe(true);
 let status=503;
 await page.route('**/api/progress',route=>status?route.fulfill({status,json:{error:'Falha'}}):route.continue());
 await page.goto('/estudar');
 await expect(page.getByText(/Não foi possível acessar o banco/)).toBeVisible();
 await expect(page.getByRole('link',{name:'Abrir demonstração'})).toBeVisible();
 status=401;
 await page.getByRole('button',{name:'Tentar de novo'}).click();
 await expect(page.getByText(/Sua sessão expirou/)).toBeVisible();
 status=0;
 await page.getByRole('button',{name:'Tentar de novo'}).click();
 await expect(page.getByText('Sincronizado com sua conta')).toBeVisible();
});
