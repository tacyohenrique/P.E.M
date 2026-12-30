import {test,expect,type Page} from '@playwright/test';
import axe from 'axe-core';
declare global {interface Window {axe:typeof axe}}

const areas=['materias','aulas','questoes','enem','redacao','biblioteca','acervo','tutor','flashcards','perfil','ordem','professor'];

async function textosPequenos(page:Page){
 return page.evaluate(()=>{
  const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
  const falhas=new Set<string>();
  let total=0;
  for(let node=walker.nextNode();node;node=walker.nextNode()){
   const el=node.parentElement,texto=node.textContent?.trim();
   if(!el||!texto||el.closest('script,style,noscript,svg,[hidden],[aria-hidden="true"],[inert],.sr-only'))continue;
   const style=getComputedStyle(el);
   if(style.visibility!=='visible'||style.display==='none'||Number(style.opacity)===0)continue;
   const range=document.createRange();
   range.selectNodeContents(node);
   if(!Array.from(range.getClientRects()).some(rect=>rect.width>1&&rect.height>1))continue;
   total++;
   const size=Number.parseFloat(style.fontSize);
   if(size<12)falhas.add(`${el.tagName.toLowerCase()} "${texto.slice(0,80)}": ${size}px`);
  }
  return {total,falhas:[...falhas]};
 });
}

async function toque(page:Page,selector:string){
 return page.locator(selector).evaluateAll(elements=>elements.flatMap(el=>{
  const {width,height}=el.getBoundingClientRect();
  return width>=24&&height>=24?[]:[`${el.tagName.toLowerCase()} "${(el.textContent?.trim()||el.getAttribute('aria-label')||'controle').slice(0,80)}": ${width.toFixed(1)}×${height.toFixed(1)}px`];
 }));
}

for(const width of [390,1280])test('PEM-065: contraste, textos e toque em '+width,async({page})=>{
 test.setTimeout(120000);
 await page.setViewportSize({width,height:844});
 const falhas:string[]=[];
 async function conferir(path:string){
  const textos=await textosPequenos(page);
  expect(textos.total,`Textos renderizados em ${path}`).toBeGreaterThan(0);
  falhas.push(...textos.falhas.map(f=>`${path} fonte: ${f}`));
  const problemas=await page.evaluate(async()=>{
   const result=await window.axe.run(document,{runOnly:['color-contrast']});
   return result.violations.flatMap(v=>v.nodes.map(n=>n.target.join(' ')));
  });
  falhas.push(...problemas.map(seletor=>path+' contraste: '+seletor));
 }
 for(const path of ['/','/privacidade','/demonstracao',...areas.map(area=>'/demonstracao/'+area)]){
  await page.goto(path);
  if(path.startsWith('/demonstracao'))await expect(page.locator('#main')).toHaveAttribute('aria-busy','false');
  if(path==='/demonstracao/redacao')await expect(page.getByRole('button',{name:'Escrever e revisar'})).toBeEnabled();
  if(path==='/demonstracao/biblioteca'){
   const caixas=page.locator('input[type=checkbox]:visible');
   await expect(caixas.first()).toBeVisible();
   falhas.push(...(await toque(page,'input[type=checkbox]:visible')).map(f=>path+' toque: '+f));
  }
  await page.addScriptTag({content:axe.source});
  if(path==='/demonstracao/acervo'){
   await expect(page.getByRole('heading',{name:'Acervo organizado.'})).toBeVisible();
   const pastas=page.locator('.folders .folder');
   await expect(pastas).toHaveCount(4);
   for(let i=0;i<4;i++){
    const pasta=pastas.nth(i);
    await pasta.click();
    await expect(pasta).toHaveClass(/\bon\b/);
    const nome=await pasta.locator('b').innerText();
    const contexto=path+' / '+nome;
    // Mede os links reais de cada pasta sem abrir arquivos nem destinos externos.
    const links=page.locator('#main a:visible');
    await expect(links.first()).toBeVisible();
    falhas.push(...(await toque(page,'#main a:visible')).map(f=>contexto+' toque: '+f));
    await conferir(contexto);
   }
  }else await conferir(path);
 }
 expect(falhas).toEqual([]);
});
