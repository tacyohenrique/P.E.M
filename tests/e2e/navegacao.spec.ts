import {test,expect} from '@playwright/test';
test.use({viewport:{width:390,height:844}});
const topo=(page:import('@playwright/test').Page)=>page.evaluate(()=>window.scrollY);

test('Voltar do celular sai do assunto para a lista, na mesma posição e com o mesmo filtro',async({page})=>{
 await page.goto('/demonstracao/materias');await page.getByRole('button',{name:/História/}).click();
 await page.getByLabel('Buscar assunto').fill('a');const ultimo=page.locator('.lesson-list button').last();const nome=await ultimo.getByRole('heading').innerText();
 await ultimo.scrollIntoViewIfNeeded();const antes=await topo(page);expect(antes).toBeGreaterThan(100);
 await ultimo.click();await expect(page.getByRole('heading',{level:1,name:nome})).toBeInViewport();expect(await topo(page)).toBe(0);
 await expect(page).toHaveURL(/\/demonstracao\/materias\?aula=aula-\d+$/);
 await page.goBack();await expect(page.locator('.lesson-list')).toBeVisible();await expect(page.getByLabel('Matéria')).toHaveValue('HISTÓRIA');await expect(page.getByLabel('Buscar assunto')).toHaveValue('a');
 await expect.poll(()=>topo(page)).toBe(antes);
 await page.locator('.lesson-list button').last().click();await page.getByRole('button',{name:'Voltar aos assuntos'}).click();await expect(page.locator('.lesson-list')).toBeVisible();await expect.poll(()=>topo(page)).toBe(antes);
 await page.goBack();await expect(page.locator('.subject-tile')).toHaveCount(12);
});
test('o link do assunto abre direto, e Voltar aos assuntos mostra a mesma matéria',async({page})=>{
 await page.goto('/demonstracao/materias?aula=aula-26');await expect(page.getByRole('heading',{level:1,name:'Segunda lei de Mendel'})).toBeVisible();
 await page.getByRole('button',{name:'Voltar aos assuntos'}).click();await expect(page.getByLabel('Matéria')).toHaveValue('BIOLOGIA');
 await page.goto('/demonstracao/materias?aula=nao-existe');await expect(page.locator('.subject-tile')).toHaveCount(12);
});
test('PEM-051: mede JavaScript inicial e separa Acervo e plugins pesados',async({page,baseURL})=>{
 const origin=new URL(baseURL!).origin;
 const baixados=new Map<string,Promise<Buffer|undefined>>();
 const allScripts:Promise<number>[]=[];
 page.on('response',r=>{
  if(r.request().resourceType()!=='script')return;
  const body=r.body().catch(()=>undefined);
  allScripts.push(body.then(b=>b?.length??0));
  if(r.ok()&&new URL(r.url()).origin===origin)baixados.set(r.url(),body);
 });
 await page.goto('/demonstracao',{waitUntil:'networkidle'});
 await expect(page.locator('#main')).toHaveAttribute('aria-busy','false');
 await page.waitForLoadState('networkidle');
 // Fresh Playwright context; measure response bodies and resource timing separately.
 const initial=[...baixados.keys()];
 const initialMeasured=await Promise.all(initial.map(url=>baixados.get(url)!));
 expect(initialMeasured.length).toBeGreaterThan(0);
 expect(initialMeasured.every(b=>b!==undefined),'all same-origin script bodies measured').toBe(true);
 const bodies=initialMeasured.filter((b):b is Buffer=>b!==undefined);
 const decodedBodyBytes=bodies.reduce((sum,body)=>sum+body.length,0);
 const timings=await page.evaluate(urls=>urls.map(url=>{
  const entries=performance.getEntriesByName(url).filter((entry):entry is PerformanceResourceTiming=>entry.entryType==='resource');
  return {encodedBodyBytes:Math.max(0,...entries.map(e=>e.encodedBodySize)),transferBytes:Math.max(0,...entries.map(e=>e.transferSize))};
 }),initial);
 const measured=timings.every(t=>t.encodedBodyBytes>0);
 const encodedBodyBytes=measured?timings.reduce((sum,t)=>sum+t.encodedBodyBytes,0):null;
 const transferBytes=measured&&timings.every(t=>t.transferBytes>0)?timings.reduce((sum,t)=>sum+t.transferBytes,0):null;
 const gateDecodedBytes=(await Promise.all([...allScripts])).reduce((sum,bytes)=>sum+bytes,0);
 expect(gateDecodedBytes/1024).toBeLessThan(900); // same previous gate: all script responses; historical 229 KB method not known
 // Fingerprints of the actual current Acervo and vendor bundles (no dependency on hashed filenames).
 const fingerprints=['Acervo organizado.','KaTeX parse error','mermaidAPI','UnknownDiagramError'];
 const found=(blobs:Buffer[],marker:string)=>blobs.some(b=>b.includes(marker));
 for(const marker of fingerprints)expect(found(bodies,marker),'initial script contains '+marker).toBe(false);
 await page.goto('/demonstracao/acervo',{waitUntil:'networkidle'});
 await expect(page.getByRole('heading',{name:'Acervo organizado.'})).toBeVisible();
 await expect(page.locator('.chat-message')).toBeVisible();
 await page.waitForLoadState('networkidle');
 const extra=[...baixados.keys()].filter(url=>!initial.includes(url));
 const extraMeasured=await Promise.all(extra.map(url=>baixados.get(url)!));
 expect(extraMeasured.every(b=>b!==undefined),'all new Acervo script bodies measured').toBe(true);
 const extras=extraMeasured.filter((b):b is Buffer=>b!==undefined);
 expect(found(extras,'Acervo organizado.'),'Acervo chunk must arrive after opening').toBe(true);
 // The default SAEPE plan has no math delimiter or Mermaid block.
 for(const marker of fingerprints.slice(1))expect(found(extras,marker),'plain plan loaded '+marker).toBe(false);
 console.log(JSON.stringify({PEM_051:{route:'/demonstracao',viewport:page.viewportSize(),method:'real Chromium; same-origin unique script bodies and ResourceTiming, null if timing unavailable',chunks:initial.length,gateDecodedBytes,decodedBodyBytes,encodedBodyBytes,transferBytes,acervoAdditionalChunks:extra.length,acervoAdditionalDecodedBytes:extras.reduce((sum,body)=>sum+body.length,0)}}));
});
