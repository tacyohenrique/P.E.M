import {test,expect} from '@playwright/test';

test('PEM-046: menu móvel, histórico e link compartilhado',async({page,context})=>{
 await page.setViewportSize({width:390,height:844});
 await page.goto('/demonstracao');
 await page.getByRole('button',{name:'Abrir menu'}).click();
 await page.getByRole('link',{name:'Matérias',exact:true}).click();
 await page.getByLabel('Matéria',{exact:true}).selectOption('MATEMÁTICA');
 const last=page.locator('.lesson-list button').last();
 await last.scrollIntoViewIfNeeded();
 const position=await page.evaluate(()=>scrollY);
 await last.click();
 await expect(page).toHaveURL(/\?aula=aula-/);
 const url=page.url();
 const title=page.locator('.reading h1');
 await expect(title).toBeVisible();
 await expect.poll(async()=> (await title.boundingBox())!.y).toBeGreaterThan(63);
 const peer=await context.newPage();
 await peer.goto(url);
 await expect(peer.locator('.reading h1')).toHaveText(await title.innerText());
 await page.goBack();
 await expect(page.getByLabel('Matéria',{exact:true})).toHaveValue('MATEMÁTICA');
 await expect.poll(()=>page.evaluate(()=>scrollY)).toBe(position);
 await page.goForward();
 await expect(title).toBeVisible();
 await page.getByRole('button',{name:'Voltar aos assuntos'}).click();
 await expect(last).toBeVisible();
});
