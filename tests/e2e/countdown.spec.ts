import {test,expect} from '@playwright/test';

test('PEM-057: resultado na virada do dia em Brasília',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 for(const path of ['/demonstracao','/demonstracao/enem']){
  for(const day of [17,18,19]){
   await page.clock.setFixedTime(new Date(Date.UTC(2027,0,day,3)));
   await page.goto(path);
   const result=page.locator('.countdown [role=status]');
   if(day===17)await expect(result).toContainText(/1 *dia para o resultado/);
   else await expect(result.getByRole('link',{name:/Resultado disponível/})).toHaveAttribute('href','https://enem.inep.gov.br/participante/');
   await expect(page.locator('.countdown')).toContainText('Data ainda não divulgada');
  }
 }
});
