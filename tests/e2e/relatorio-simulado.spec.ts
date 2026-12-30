import {test,expect} from '@playwright/test';
import {readFile} from 'node:fs/promises';

for(const [width,dia] of [[390,1],[1280,2]])test('PEM-030: PDF do simulado em '+width,async({page},info)=>{
  await page.setViewportSize({width,height:844});
  await page.goto('/demonstracao/enem');
  await page.getByRole('button',{name:'Simulado',exact:true}).click();
  await expect(page.locator('#main')).toHaveAttribute('aria-busy','false');
  const baixar=page.getByRole('button',{name:'Baixar relatório em PDF'});
  await expect(baixar).toHaveCount(0);
  await page.getByRole('button',{name:'Dia '+dia,exact:true}).click();
  await page.getByRole('button',{name:'Iniciar dia '+dia}).click();
  await page.getByRole('radio').first().check();
  await page.getByRole('button',{name:'Entregar prova'}).click();
  await page.getByRole('button',{name:'Confirmar entrega'}).click();
  const download=page.waitForEvent('download',{timeout:15000});
  await baixar.click();
  const arquivo=await download;
  expect(arquivo.suggestedFilename()).toBe('simulado-dia-'+dia+'.pdf');
  const destino=info.outputPath('resultado.pdf');
  await arquivo.saveAs(destino);
  const bytes=await readFile(destino,'latin1');
  expect(bytes.startsWith('%PDF-')).toBe(true);
  expect(bytes).toContain('/StructTreeRoot');
  expect(bytes).toContain('/Lang (pt-BR)');
  expect(bytes).toContain('/S /H1');
  expect(bytes).toContain('/S /H2');
  expect(bytes).toContain('%%EOF');
});
