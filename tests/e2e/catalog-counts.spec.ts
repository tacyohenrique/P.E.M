import {test,expect} from '@playwright/test';
import {readFileSync} from 'node:fs';
const catalog=JSON.parse(readFileSync('content/catalog.json','utf8'));

test('PEM-071: totais do catálogo e progresso em materiais',async({page})=>{
 await page.goto('/demonstracao');
 const stats=page.locator('.home-stats');
 await expect(stats).toContainText(String(catalog.lessons.length));
 await expect(stats).toContainText(String(catalog.materials.length));
 await page.goto('/demonstracao/biblioteca');
 await page.locator('.resource-list input').first().check();
 await expect(page.getByText('1 de '+catalog.materials.length+' materiais estudados',{exact:false})).toBeVisible();
});
