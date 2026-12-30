import {test,expect} from '@playwright/test';

test('PEM-019: IA desativada no guia do professor e no tutor visitante',async({page})=>{
 const chamadas:string[]=[];
 page.on('request',req=>{if(/\/api\/(?:ia|chat)(?:[/?]|$)/.test(req.url()))chamadas.push(req.url());});
 await page.goto('/demonstracao/professor');
 await expect(page.getByText('A IA aguarda a validação de qualidade.',{exact:false})).toBeVisible();
 await expect(page.getByText('Visitantes não chamam o provedor.',{exact:false})).toBeVisible();
 await expect(page.getByText('está liberada',{exact:false})).toHaveCount(0);
 await page.getByRole('link',{name:/IA Monarcas/}).click();
 await expect(page.getByText('A IA aguarda a validação de qualidade.',{exact:false})).toBeVisible();
 await expect(page.getByRole('button',{name:'Enviar pergunta'})).toHaveCount(0);
 expect(chamadas).toEqual([]);
});
