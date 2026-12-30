import {expect,type Page} from '@playwright/test';
import axe from 'axe-core';

export const areas=['materias','aulas','questoes','enem','redacao','biblioteca','acervo','tutor','flashcards','perfil','ordem','professor'];
export type Auditoria={falhas:string[],avisos:string[],estados:number,textos:number,alvos:number};
export const auditoria=():Auditoria=>({falhas:[],avisos:[],estados:0,textos:0,alvos:0});

export async function abrir(page:Page,path:string){
 await page.goto(path);
 await expect(page.locator('main h1').first()).toBeVisible();
 if(await page.locator('#main[aria-busy]').count()) await expect(page.locator('#main')).toHaveAttribute('aria-busy','false');
}

/** Tests actual rendered text, color-contrast and stand-alone links and enabled controls; reports inline exceptions. */
export async function conferir(page:Page,a:Auditoria,rotulo:string){
 await expect(page.locator('main h1').first()).toBeVisible();
 if(await page.locator('#main[aria-busy]').count())await expect(page.locator('#main')).toHaveAttribute('aria-busy','false');
 if(!await page.evaluate(()=>Boolean((window as Window & {axe?:unknown}).axe))) await page.addScriptTag({content:axe.source});
 const measures=await page.evaluate(async()=>{
  const issues:string[]=[], inline:string[]=[];
  const textFailures=new Set<string>(); let texts=0,targets=0;
  const hidden=(el:Element)=>!!el.closest('[hidden],[aria-hidden="true"],[inert],.sr-only,script,style,noscript,svg');
  const visible=(el:Element)=>{const style=getComputedStyle(el);const r=el.getBoundingClientRect();return !hidden(el)&&style.visibility==='visible'&&style.display!=='none'&&Number(style.opacity)>0&&r.width>1&&r.height>1;};
  // Text nodes (not containers without text) avoid reporting irrelevant icon sizes.
  const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
  for(let n=walker.nextNode();n;n=walker.nextNode()){
   const el=n.parentElement;if(!el||!n.textContent?.trim()||!visible(el))continue;
   const range=document.createRange();range.selectNodeContents(n);
   if(!Array.from(range.getClientRects()).some(r=>r.width>1&&r.height>1))continue;
   texts++;
   const size=parseFloat(getComputedStyle(el).fontSize);
   if(size<12)textFailures.add(`${el.tagName.toLowerCase()} "${n.textContent.trim().slice(0,40)}": ${size}px`);
  }
  for(const el of document.querySelectorAll('a[href],button:not(:disabled),input:not([type=hidden]):not(:disabled),select:not(:disabled),textarea:not(:disabled)')){
   if(!visible(el))continue;
   // The keyboard-only skip link remains intentionally offscreen until focused.
   if(el.classList.contains('skip-link')&&el!==document.activeElement)continue;
   const r=el.getBoundingClientRect();targets++;
   if(r.width>=24&&r.height>=24)continue;
   const label=`${el.tagName.toLowerCase()} "${(el.textContent?.trim()||el.getAttribute('aria-label')||el.getAttribute('title')||'controle').slice(0,40)}": ${r.width.toFixed(1)}x${r.height.toFixed(1)}px`;
   if(el.tagName==='A'&&getComputedStyle(el).display==='inline'&&el.closest('p,li')&&el.parentElement?.textContent?.trim()!==el.textContent?.trim())inline.push(label);
   else issues.push(label);
  }
  const ax=await (window as Window & {axe:typeof axe}).axe.run(document,{runOnly:['color-contrast']});
  return {texts,targets,inline,overflow:document.documentElement.scrollWidth>window.innerWidth,textFailures:[...textFailures],issues,contrast:ax.violations.flatMap(v=>v.nodes.map(n=>n.target.join(' ')+' / '+n.any.map(check=>check.message).join('; '))),incomplete:ax.incomplete.flatMap(v=>v.nodes.map(n=>n.target.join(' ')))};
 });
 a.estados++;a.textos+=measures.texts;a.alvos+=measures.targets;
 expect(measures.texts,rotulo+' texto renderizado').toBeGreaterThan(0);
 if(measures.overflow)a.falhas.push(rotulo+' rolagem horizontal do documento');
 a.falhas.push(...measures.textFailures.map(x=>rotulo+' fonte '+x),...measures.issues.map(x=>rotulo+' toque '+x),...measures.contrast.map(x=>rotulo+' contraste '+x));
 a.avisos.push(...measures.inline.map(x=>rotulo+' toque inline (exceção a revisar) '+x),...measures.incomplete.map(x=>rotulo+' contraste inconclusivo '+x));
 // Start at the first naturally tabbable element rather than wherever a previous click left focus.
 // No tabindex or disabled/inert state changes: the remainder of the probe uses real Tab presses.
 const first=await page.evaluate(()=>{
  const candidates=Array.from(document.querySelectorAll<HTMLElement>('a[href],button,input,select,textarea,[tabindex]')).filter(el=>{
   const r=el.getBoundingClientRect(),style=getComputedStyle(el);
   return el.tabIndex>=0&&!el.matches(':disabled')&&!el.closest('[inert],[hidden],[aria-hidden="true"]')&&style.visibility==='visible'&&style.display!=='none'&&r.width>0&&r.height>0;
  });
  // Positive tabindex precedes normal document order, per the browser's tab sequence.
  candidates.sort((a,b)=>(a.tabIndex||Number.MAX_SAFE_INTEGER)-(b.tabIndex||Number.MAX_SAFE_INTEGER));
  const el=candidates[0];el?.focus();
  return {count:candidates.length,focused:!!el&&document.activeElement===el};
 });
 if(!first.focused)a.falhas.push(rotulo+' tab: primeiro controle não recebe foco');
 for(let i=0;i<Math.min(Math.max(first.count-1,0),3);i++){
  await page.keyboard.press('Tab');
  const focus=await page.evaluate(()=>{const el=document.activeElement;if(!el||el===document.body)return {ok:false,tag:'body'};const r=el.getBoundingClientRect(),s=getComputedStyle(el);return {ok:!el.closest('[hidden],[aria-hidden="true"],[inert]')&&s.visibility==='visible'&&s.display!=='none'&&r.width>0&&r.height>0,tag:el.tagName.toLowerCase()};});
  if(!focus.ok)a.falhas.push(rotulo+' tab: '+focus.tag+' invisível/inativo antes do fim da sonda');
 }
}

export function concluir(a:Auditoria){
 // Keep unresolved/manual checks visible in CI output; do not translate incomplete axe findings to passes.
 console.log(JSON.stringify({...a,falhas:[...new Set(a.falhas)],avisos:[...new Set(a.avisos)]}));
 expect([...new Set(a.falhas)]).toEqual([]);
}
