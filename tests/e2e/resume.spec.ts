import {test,expect} from '@playwright/test';

test('PEM-064: retoma a sexta questão e preserva o filtro dos cartões',async({page})=>{
 await page.goto('/demonstracao/questoes');
 const click=(name:string)=>page.getByRole('button',{name,exact:true}).click();
 for(let i=0;i<5;i++)await click('Próxima questão');
 await page.reload();
 await expect(page.getByText(/Questão 6 de/)).toBeVisible();
 await page.locator('.options button').first().click();
 await expect(page.getByText(/1 respondidas · [01] acertos/)).toBeVisible();
 await click('Próxima não respondida');
 await expect(page.getByText(/Questão 7 de/)).toBeVisible();
 await page.goto('/demonstracao/flashcards');
 const subject=page.getByLabel('Matéria dos flashcards');
 await subject.selectOption({index:1});
 const value=await subject.inputValue();
 await click('Próximo');
 const text=await page.locator('.flashcard h2').innerText();
 await page.reload();
 await expect(subject).toHaveValue(value);
 await expect(page.locator('.flashcard h2')).toHaveText(text);
 await page.goto('/demonstracao/questoes');
 await expect(page.getByText(/Questão 7 de/)).toBeVisible();
});
