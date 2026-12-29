import {test,expect} from '@playwright/test';

for(const width of [360,390])test('PEM-066: cronogramas em '+width,async({page})=>{
 await page.setViewportSize({width,height:844});
 await page.goto('/demonstracao/acervo');
 for(const id of ['saepe','caed','enem']){
  await page.goto('/demonstracao/acervo?aula='+id);
  const region=page.getByRole('region',{name:'Cronograma com rolagem horizontal'}).first();
  await expect(region).toBeVisible();
  await region.focus();
  await page.keyboard.press('ArrowRight');
  await expect.poll(()=>region.evaluate(el=>el.scrollLeft)).toBeGreaterThan(0);
  await page.emulateMedia({media:'print'});
  await expect(page.locator('.plan-print table').first()).toBeVisible();
  await page.emulateMedia({media:'screen'});
 }
});
