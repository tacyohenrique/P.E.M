import {test,expect} from '@playwright/test';

test('PEM-072: catálogo offline sem cache de dados privados',async({page,context})=>{
 await page.goto('/demonstracao');
 await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true));
 const cached=await page.evaluate(async()=>Promise.all((await caches.keys()).map(async name=>(await (await caches.open(name)).keys()).map(r=>new URL(r.url).pathname))));
 expect(cached.flat()).not.toContain('/demonstracao');
 expect(cached.flat()).toContain('/offline/catalog');
 await context.setOffline(true);
 await page.goto('/offline');
 await expect(page.locator('#study h2')).toBeVisible();
 await page.getByRole('button',{name:'Questões'}).click();
 await expect(page.locator('#study button').first()).toBeVisible();
 await page.locator('#study button').first().click();
 await page.getByRole('button',{name:'Flashcards'}).click();
 await page.getByRole('button',{name:'Revelar resposta'}).click();
 await expect(page.locator('#study p')).toBeVisible();
 await context.setOffline(false);
 await page.goto('/demonstracao');
 await page.getByRole('button',{name:'Importar prática offline'}).click();
 await page.goto('/demonstracao/questoes');
 await expect(page.getByText(/1 respondidas/)).toBeVisible();
});
