import {test,expect} from '@playwright/test';
test.use({viewport:{width:390,height:844}});
const topo=(page:import('@playwright/test').Page)=>page.evaluate(()=>window.scrollY);

test('Voltar do celular sai do assunto para a lista, na mesma posição e com o mesmo filtro',async({page})=>{
 await page.goto('/demonstracao/materias');await page.getByRole('button',{name:/História/}).click();
 await page.getByLabel('Buscar assunto').fill('a');const ultimo=page.locator('.lesson-list button').last();const nome=await ultimo.getByRole('heading').innerText();
 await ultimo.scrollIntoViewIfNeeded();const antes=await topo(page);expect(antes).toBeGreaterThan(100);
 await ultimo.click();await expect(page.getByRole('heading',{level:1,name:nome})).toBeInViewport();expect(await topo(page)).toBe(0);
 await expect(page).toHaveURL(/\/demonstracao\/materias\?aula=aula-\d+$/);
 await page.goBack();await expect(page.locator('.lesson-list')).toBeVisible();await expect(page.getByLabel('Matéria')).toHaveValue('HISTÓRIA');await expect(page.getByLabel('Buscar assunto')).toHaveValue('a');
 await expect.poll(()=>topo(page)).toBe(antes);
 await page.locator('.lesson-list button').last().click();await page.getByRole('button',{name:'Voltar aos assuntos'}).click();await expect(page.locator('.lesson-list')).toBeVisible();await expect.poll(()=>topo(page)).toBe(antes);
 await page.goBack();await expect(page.locator('.subject-tile')).toHaveCount(12);
});
test('o link do assunto abre direto, e Voltar aos assuntos mostra a mesma matéria',async({page})=>{
 await page.goto('/demonstracao/materias?aula=aula-26');await expect(page.getByRole('heading',{level:1,name:'Segunda lei de Mendel'})).toBeVisible();
 await page.getByRole('button',{name:'Voltar aos assuntos'}).click();await expect(page.getByLabel('Matéria')).toHaveValue('BIOLOGIA');
 await page.goto('/demonstracao/materias?aula=nao-existe');await expect(page.locator('.subject-tile')).toHaveCount(12);
});
test('a página inicial do portal não baixa Acervo, fórmulas nem diagramas',async({page})=>{
 const baixados:Promise<number>[]=[];page.on('response',r=>{if(r.request().resourceType()==='script')baixados.push(r.body().then(b=>b.length,()=>0));});
 await page.goto('/demonstracao',{waitUntil:'networkidle'});const total=(await Promise.all(baixados)).reduce((a,b)=>a+b,0);
 expect(total/1024).toBeLessThan(900); // eram 2 MB quando o Acervo vinha junto
 await page.goto('/demonstracao/acervo');await expect(page.getByRole('heading',{name:'Acervo organizado.'})).toBeVisible();await expect(page.locator('.chat-message')).toBeVisible();
});
