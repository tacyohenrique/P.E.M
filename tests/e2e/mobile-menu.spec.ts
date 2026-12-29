import {test,expect} from '@playwright/test';

test('PEM-052: teclado e toque no menu móvel',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await page.goto('/demonstracao');
 const trigger=page.locator('.mobile-menu');
 await expect(trigger).toBeVisible();
 await page.keyboard.press('Tab');
 await expect(page.getByRole("link",{name:"Ir ao conteúdo"})).toBeFocused();
 await page.keyboard.press("Tab");
 await expect(trigger).toBeFocused();
 await expect(trigger).toHaveAttribute('aria-expanded','false');
 await page.keyboard.press('Enter');
 await expect(trigger).toHaveAttribute('aria-expanded','true');
 await expect(page.locator('nav [aria-current="page"]')).toHaveCount(1);
 await page.keyboard.press('Escape');
 await expect(trigger).toBeFocused();
 await expect(trigger).toHaveAttribute('aria-expanded','false');
 await page.keyboard.press('Space');
 await page.mouse.click(350,400);
 await expect(trigger).toHaveAttribute('aria-expanded','false');
 await page.keyboard.press('Enter');
 await page.keyboard.press('Tab');
 await expect(page.getByRole('link',{name:'Matérias',exact:true})).toBeFocused();
 await page.keyboard.press('Enter');
 await expect(page).toHaveURL(/materias$/);
});
