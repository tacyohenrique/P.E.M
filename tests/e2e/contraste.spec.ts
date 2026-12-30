import {test,expect} from '@playwright/test';
import axe from 'axe-core';
declare global {interface Window {axe:typeof axe}}

const areas=['materias','aulas','questoes','enem','redacao','biblioteca','acervo','tutor','flashcards','perfil','ordem','professor'];
for(const width of [390,1280])test('PEM-065: contraste em '+width,async({page})=>{
 test.setTimeout(90000);
 await page.setViewportSize({width,height:844});
 const falhas:string[]=[];
 for(const path of ['/','/privacidade','/demonstracao',...areas.map(area=>'/demonstracao/'+area)]){
  await page.goto(path);
  if(path==='/demonstracao/redacao')await expect(page.getByRole('button',{name:'Escrever e revisar'})).toBeEnabled();
  if(path==='/demonstracao/biblioteca'){
   const caixa=page.locator('input[type=checkbox]').first();
   await expect(caixa).toBeVisible();
   const dimensoes=await caixa.boundingBox();
   expect(dimensoes?.width).toBeGreaterThanOrEqual(24);
   expect(dimensoes?.height).toBeGreaterThanOrEqual(24);
  }
  await page.addScriptTag({content:axe.source});
  const problemas=await page.evaluate(async()=>{
   const result=await window.axe.run(document,{runOnly:['color-contrast']});
   return result.violations.flatMap(v=>v.nodes.map(n=>n.target.join(' ')));
  });
  falhas.push(...problemas.map(seletor=>path+' '+seletor));
 }
 expect(falhas).toEqual([]);
});
