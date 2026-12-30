import {test,expect} from '@playwright/test';
import {SERVICOS,SENHA_ALUNO} from '../ambiente';

test.use({serviceWorkers:'block'});

const math='KaTeX parse error',diagram=['mermaidAPI','UnknownDiagramError'];
const casos=[
 {nome:'fórmula',texto:'Fórmula fictícia:\n\n$$\nx^2 + 1 = 5\n$$',necessarios:[math],ausentes:diagram},
 {nome:'diagrama',texto:'Diagrama fictício:\n\n```mermaid\nflowchart TD\n  A[Inicio] --> B[Fim]\n```',necessarios:diagram,ausentes:[math]},
] as const;

for(const caso of casos)test(`PEM-051: carrega e renderiza ${caso.nome} apenas após a resposta que precisa dele`,async({page,request,baseURL})=>{
 test.setTimeout(90000);
 const origin=new URL(baseURL!).origin;
 expect(new URL(origin).hostname).toMatch(/^(localhost|127\.0\.0\.1)$/);
 // Banco e Groq são exclusivamente as fixtures locais existentes.
 expect((await request.post(`${SERVICOS}/controle`,{data:{texto:'Plano fictício sem fórmula nem diagrama.'}})).ok()).toBe(true);
 expect((await page.request.post('/api/login',{headers:{origin:baseURL!},data:{matricula:'9900001',senha:SENHA_ALUNO}})).ok()).toBe(true);
 await page.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
 const scripts=new Map<string,Promise<Buffer|undefined>>();
 page.on('response',r=>{
  if(r.ok()&&r.request().resourceType()==='script'&&new URL(r.url()).origin===origin)
   scripts.set(r.url(),r.body().catch(()=>undefined));
 });
 await page.goto('/estudar/tutor',{waitUntil:'networkidle'});
 await expect(page.locator('#main')).toHaveAttribute('aria-busy','false');
 await page.getByRole('tab',{name:'Cronograma com IA'}).click();
 const gerar=page.getByRole('button',{name:'Gerar meu cronograma'});
 const plan=page.getByRole('log',{name:'Cronograma'});
 await gerar.click();await expect(plan).toContainText('Plano fictício sem fórmula nem diagrama.');
 await expect(plan).toHaveAttribute('aria-busy','false');
 await page.waitForLoadState('networkidle');
 const before=[...scripts.keys()],plainMeasured=await Promise.all(before.map(url=>scripts.get(url)!));
 expect(plainMeasured.every(b=>b!==undefined),'todos os scripts iniciais medidos').toBe(true);
 const plain=plainMeasured.filter((b):b is Buffer=>b!==undefined);
 expect(plain.length).toBeGreaterThan(0);
 for(const marker of [math,...diagram])expect(plain.some(body=>body.includes(marker)),`resposta simples baixou ${marker}`).toBe(false);
 expect((await request.post(`${SERVICOS}/controle`,{data:{texto:caso.texto}})).ok()).toBe(true);
 await gerar.click();await expect(plan).toHaveAttribute('aria-busy','false');
 if(caso.nome==='fórmula'){
  await expect(plan.locator('.katex')).toBeVisible({timeout:30000});
  await expect(plan.locator('.katex math annotation')).toHaveText('x^2 + 1 = 5');
 }else{
  const svg=plan.locator('[data-streamdown="mermaid"] [role="img"] > svg');
  await expect(svg).toBeVisible({timeout:30000});
  await expect(svg).toContainText('Inicio');await expect(svg).toContainText('Fim');
 }
 await page.waitForLoadState('networkidle');
 const extra=[...scripts.keys()].filter(url=>!before.includes(url));
 const measured=await Promise.all(extra.map(url=>scripts.get(url)!));
 expect(measured.every(b=>b!==undefined),'todos os scripts novos medidos').toBe(true);
 const loaded=measured.filter((b):b is Buffer=>b!==undefined);
 for(const marker of caso.necessarios)expect(loaded.some(body=>body.includes(marker)),`plugin carregado/renderizado: ${marker}`).toBe(true);
 for(const marker of caso.ausentes)expect(loaded.some(body=>body.includes(marker)),`plugin não solicitado: ${marker}`).toBe(false);
 console.log(JSON.stringify({PEM_051_plugin:caso.nome,plainChunks:before.length,additionalChunks:extra.length,additionalDecodedBytes:loaded.reduce((n,b)=>n+b.length,0)}));
});
