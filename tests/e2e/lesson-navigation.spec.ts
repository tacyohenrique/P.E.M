import {test,expect} from '@playwright/test';
import {aulas} from '../../src/lib/aulas';

test('PEM-046: menu móvel, histórico e link compartilhado',async({page,context})=>{
 await page.setViewportSize({width:390,height:844});
 await page.goto('/demonstracao');
 await page.getByRole('button',{name:'Abrir menu'}).click();
 await page.getByRole('link',{name:'Matérias',exact:true}).click();
 await page.getByLabel('Matéria',{exact:true}).selectOption('MATEMÁTICA');
 const last=page.locator('.lesson-list button').last();
 await last.scrollIntoViewIfNeeded();
 const position=await page.evaluate(()=>scrollY);
 await last.click();
 await expect(page).toHaveURL(/\?aula=aula-/);
 const url=page.url();
 const title=page.locator('.reading h1');
 await expect(title).toBeVisible();
 await expect.poll(async()=> (await title.boundingBox())!.y).toBeGreaterThan(63);
 const peer=await context.newPage();
 await peer.goto(url);
 await expect(peer.locator('.reading h1')).toHaveText(await title.innerText());
 await page.goBack();
 await expect(page.getByLabel('Matéria',{exact:true})).toHaveValue('MATEMÁTICA');
 await expect.poll(()=>page.evaluate(()=>scrollY)).toBe(position);
 await page.goForward();
 await expect(title).toBeVisible();
 await page.getByRole('button',{name:'Voltar aos assuntos'}).click();
 await expect(last).toBeVisible();
});


test('PEM-015: visitante consulta a agenda e precisa entrar para abrir a aula',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await page.goto('/demonstracao/aulas');
 await expect(page.getByRole('heading',{name:'Aulas dos monitores.'})).toBeVisible();
 await expect(page.locator('.call-list a')).toHaveCount(aulas.length);
 await expect(page.locator('.call-list img')).toHaveCount(aulas.filter(a=>a.image&&a.imageAuthorized===true).length);
 for(const aula of aulas){
  await expect(page.locator('.call-list').getByText(aula.title,{exact:true})).toBeVisible();
  await expect(page.getByText(aula.summary,{exact:true})).toHaveCount(0);
 }
 await expect(page.getByRole('link',{name:'Tirar dúvida sobre esta aula com o Tutor IA'})).toHaveCount(0);
 await page.getByRole('button',{name:'SAEPE',exact:true}).click();
 await expect(page.locator('.call-list a')).toHaveCount(aulas.filter(a=>a.exam==='SAEPE').length);
 await page.getByRole('button',{name:'ENEM',exact:true}).click();
 await expect(page.locator('.call-list a')).toHaveCount(aulas.filter(a=>a.exam==='ENEM').length);
 await page.getByLabel('Buscar videoaula').fill('termo inexistente 123');
 await expect(page.locator('.call-list a')).toHaveCount(0);
 await expect(page.getByRole('status').filter({hasText:'Nenhum'})).toBeVisible();
 await page.getByLabel('Buscar videoaula').clear();
 await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
 await page.getByRole('link',{name:`Entrar para abrir ${aulas.find(a=>a.exam==='ENEM')!.title}`}).click();
 await expect(page).toHaveURL(/\/$/);
 await expect(page.getByRole('heading',{name:'Bom ter você aqui.'})).toBeVisible();
});

for(const width of [390,1280]){
 test(`PEM-053: abre e fecha primeiro/último vídeo sem perder a posição (${width}px)`,async({page})=>{
  await page.setViewportSize({width,height:844});
  await page.route('https://www.youtube-nocookie.com/**',route=>route.fulfill({status:200,contentType:'text/html',body:'<!doctype html><title>Vídeo simulado</title><p>Reprodutor de teste, sem provedor real.</p>'}));
  await page.goto('/demonstracao/enem');
  await page.getByRole('button',{name:'Videoaulas',exact:true}).click();
  const videos=page.locator('.video-grid article');
  for(const card of [videos.first(),videos.last()]){
   const trigger=card.getByRole('button',{name:'▶ Assistir'});
   await trigger.evaluate(e=>e.scrollIntoView({block:'center',behavior:'instant'}));
   const previous=await trigger.evaluate(e=>e.getBoundingClientRect().top);
   const title=await card.getByRole('heading',{level:2}).innerText();
   const author=await card.locator('p.muted.small').innerText();
   await trigger.click();
   const player=card.getByRole('region',{name:`Reprodutor: ${title}`});
   await expect(player).toBeInViewport({ratio:0.5});
   await expect(player.getByText(title,{exact:true})).toBeVisible();
   await expect(player.getByText(author,{exact:true})).toBeVisible();
   await expect(player.locator('iframe')).toHaveAttribute('title',`${title} — ${author}`);
   await expect(page.locator('.video-grid iframe')).toHaveCount(1);
   const close=card.getByRole('button',{name:'Fechar vídeo'});
   await close.click();
   await expect(page.locator('.video-grid iframe')).toHaveCount(0);
   await expect.poll(()=>card.getByRole('button',{name:'▶ Assistir'}).evaluate((e,previousTop)=>Math.abs(e.getBoundingClientRect().top-previousTop),previous)).toBeLessThan(3);
  }
 });
}
