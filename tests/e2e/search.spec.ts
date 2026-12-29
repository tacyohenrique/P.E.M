import {test,expect} from '@playwright/test';

test('PEM-045: busca ignora acentos e caixa e sugere alternativas',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await page.goto('/demonstracao');
 for(const [section,label,selector,terms] of [
  ['Matérias','Buscar assunto','.lesson-list button',['elétrica','química','genética']],
  ['Biblioteca','Buscar material','.resource-list>div',['mutações']],
  ['ENEM','Buscar videoaula','.video-grid article',['química']]
 ] as const){
  await page.goto('/demonstracao/'+section.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase());
  if(section==='ENEM')await page.getByRole('button',{name:'Videoaulas',exact:true}).click();
  const input=page.getByLabel(label);
  const results=page.locator(selector);
  for(const term of terms){
   await input.fill(term);
   await expect(results.first()).toBeVisible();
   const titles=await results.allTextContents();
   await input.fill(term.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase());
   expect(await results.allTextContents()).toEqual(titles);
  }
  await input.fill('zzzsemresultado');
  await expect(page.getByText(/Tente outro termo/)).toBeVisible();
 }
});
