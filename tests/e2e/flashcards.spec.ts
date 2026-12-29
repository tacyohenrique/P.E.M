import {test,expect} from '@playwright/test';

test('PEM-063: revisões em 1, 7 e 30 dias',async({page})=>{
 const day=async(n:number)=>page.clock.setFixedTime(new Date(Date.UTC(2027,0,1+n,3)));
 const mark=async(name:string)=>{
  await page.getByRole('button',{name:'Revelar resposta'}).click();
  await page.getByRole('button',{name,exact:true}).click();
 };
 await day(0);
 await page.goto('/demonstracao/flashcards');
 const title=await page.locator('.flashcard h2').innerText();
 await mark('Lembrei');
 for(const n of [1,7,30]){
  await day(n);
  await page.goto('/demonstracao');
  const link=page.getByRole('link',{name:/Flashcards para revisar hoje/});
  await expect(link).toContainText('1');
  await link.click();
  await expect(page.locator('.flashcard h2')).toHaveText(title);
  await mark('Lembrei');
  await page.goto('/demonstracao');
  await expect(link).toContainText('0');
 }
 await page.goto('/demonstracao/flashcards');
 await mark('Ainda não');
 await day(31);
 await page.goto('/demonstracao');
 await expect(page.getByRole('link',{name:/Flashcards para revisar hoje/})).toContainText('1');
});
