import {test,expect} from '@playwright/test';

test('PEM-035: materiais pendentes têm somente metadados e o guia mantém link confirmado',async({page})=>{
 await page.goto('/demonstracao/acervo');
 const pastas=page.locator('.folders .folder');
 await expect(pastas).toHaveCount(4);
 const recursos=page.locator('.folder-body .resource-list');
 await expect(recursos.getByText('Aguardando confirmação dos monitores',{exact:false})).toHaveCount(3);
 await expect(recursos.locator('a')).toHaveCount(0);
 await pastas.filter({hasText:'Acervo da turma'}).click();
 await expect(recursos.getByText('Aguardando confirmação dos monitores',{exact:false})).toHaveCount(5);
 await expect(recursos.locator('a')).toHaveCount(0);
 await pastas.filter({hasText:'ENEM 2027'}).click();
 const guia=recursos.getByRole('link',{name:/Guia para o Professor/});
 await expect(guia).toHaveAttribute('href',/^https:\/\/drive\.google\.com\/file\/d\/[\w-]+\/view$/);
 await expect(recursos.locator('a')).toHaveCount(1);
});
