import {test,expect} from '@playwright/test';
import {readFileSync} from 'node:fs';

const manifest=JSON.parse(readFileSync('content/editorial-manifest.json','utf8')) as {resources:Array<{folder:string;title:string;href:string}>};

test('PEM-035: links autorizados por arquivo, sem oferecer download pelo P.E.M.',async({page})=>{
 await page.goto('/demonstracao/acervo');
 const pastas=page.locator('.folders .folder');
 await expect(pastas).toHaveCount(4);
 const recursos=page.locator('.folder-body .resource-list');
 const assertFolder=async(id:string,count:number)=>{
  const links=recursos.getByRole('link');
  await expect(links).toHaveCount(count);
  await expect(recursos.getByText('Aguardando confirmação dos monitores',{exact:false})).toHaveCount(0);
  for(const recurso of manifest.resources.filter(item=>item.folder===id)){
   const link=recursos.getByRole('link',{name:`PDF · Abrir no Drive ${recurso.title}`,exact:true});
   await expect(link).toHaveAttribute('href',recurso.href);
   await expect(link).toHaveAttribute('target','_blank');
   await expect(link).toHaveAttribute('rel','noopener noreferrer');
   await expect(link).not.toHaveAttribute('download',/.*/);
  }
 };
 await assertFolder('saepe',3);
 await pastas.filter({hasText:'Acervo da turma'}).click();
 await assertFolder('acervo',5);
 await expect(recursos.getByRole('link',{name:/Revolução Russa.*recorte: contexto e causas/})).toBeVisible();
 await pastas.filter({hasText:'ENEM 2027'}).click();
 await assertFolder('enem',1);
 await pastas.filter({hasText:'Estudos CAED'}).click();
 await expect(recursos).toHaveCount(0);
 await expect(page.getByText(/Aprovar um link individual não autoriza.*uso pelo tutor/)).toBeVisible();
});
