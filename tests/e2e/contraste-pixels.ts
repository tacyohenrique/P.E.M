import {expect,type Locator,type Page,type TestInfo} from '@playwright/test';

/**
 * Complementa axe-core onde havia fundo inconclusivo. Captura pixels reais do
 * fundo com apenas a tinta do texto temporariamente invisível. Mede o menor
 * contraste WCAG entre a cor renderizada e os pixels sob os retângulos do texto.
 * É conservador (inclui toda a caixa dos glifos, sem medir antialiasing).
 */
export async function contrastePixels(target:Locator,selector:string,info:TestInfo){
 await expect(target).toBeVisible();
 await target.scrollIntoViewIfNeeded();
 const sample=await target.evaluate(el=>{
  const bounds=el.getBoundingClientRect(),rects=[];
  for(const node of el.childNodes){
   if(node.nodeType!==Node.TEXT_NODE||!node.textContent?.trim())continue;
   const range=document.createRange();range.selectNodeContents(node);
   for(const r of range.getClientRects())if(r.width>0&&r.height>0)
    rects.push({x:r.x-bounds.x,y:r.y-bounds.y,width:r.width,height:r.height});
  }
  let opacity=1;const complex:string[]=[];
  for(let parent:Element|null=el;parent;parent=parent.parentElement){const style=getComputedStyle(parent);opacity*=Number(style.opacity);if(style.filter!=='none'||style.mixBlendMode!=='normal')complex.push(parent.tagName);}
  return {rects,color:getComputedStyle(el).color,width:bounds.width,height:bounds.height,opacity,complex};
 });
 expect(sample.rects.length,selector+' contém texto real').toBeGreaterThan(0);
 expect(sample.opacity,selector+' sem opacidade composta').toBe(1);
 expect(sample.complex,selector+' sem filtros de cor/blending não medidos').toEqual([]);
 // Única intervenção, apenas no screenshot de medição; não modifica layout/texto do DOM.
 await target.evaluate(el=>el.setAttribute('data-pem-pixel-probe','on'));
 let png:Buffer;
 try{
  png=await target.screenshot({scale:'css',animations:'disabled',style:'[data-pem-pixel-probe="on"] { color:transparent !important; -webkit-text-fill-color:transparent !important; text-shadow:none !important; }'});
 }finally{await target.evaluate(el=>el.removeAttribute('data-pem-pixel-probe'));}
 const result=await target.page().evaluate(async({png:base64,sample})=>{
  const bytes=Uint8Array.from(atob(base64),c=>c.charCodeAt(0));
  const image=await createImageBitmap(new Blob([bytes],{type:'image/png'}));
  const canvas=document.createElement('canvas');canvas.width=image.width;canvas.height=image.height;
  const ctx=canvas.getContext('2d')!;ctx.drawImage(image,0,0);image.close();
  const data=ctx.getImageData(0,0,canvas.width,canvas.height).data;
  ctx.clearRect(0,0,canvas.width,canvas.height);ctx.fillStyle=sample.color;ctx.fillRect(0,0,1,1);
  const fg=ctx.getImageData(0,0,1,1).data;
  const rgb=(n:number)=>{const c=n/255;return c<=0.04045?c/12.92:((c+0.055)/1.055)**2.4;};
  const luminance=(r:number,g:number,b:number)=>.2126*rgb(r)+.7152*rgb(g)+.0722*rgb(b);
  const lf=luminance(fg[0],fg[1],fg[2]);let min=Number.POSITIVE_INFINITY,pixels=0;
  for(const rect of sample.rects){
   // Ignore only the part outside the element's captured border box.
   const x0=Math.max(0,Math.floor(rect.x)),y0=Math.max(0,Math.floor(rect.y));
   const x1=Math.min(canvas.width,Math.ceil(rect.x+rect.width)),y1=Math.min(canvas.height,Math.ceil(rect.y+rect.height));
   for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){
    const i=(y*canvas.width+x)*4,lb=luminance(data[i],data[i+1],data[i+2]);
    min=Math.min(min,(Math.max(lf,lb)+.05)/(Math.min(lf,lb)+.05));pixels++;
   }
  }
  return {min,pixels,foregroundAlpha:fg[3],width:canvas.width,height:canvas.height};
 },{png:png.toString('base64'),sample});
 expect(result.foregroundAlpha,selector+' cor opaca').toBe(255);
 expect(result.pixels,selector+' pixels medidos').toBeGreaterThan(0);
 expect(result.min,selector+' pior contraste sob caixa de texto').toBeGreaterThanOrEqual(4.5);
 console.log(JSON.stringify({PEM_065_pixel:{test:info.title,selector,min:Number(result.min.toFixed(3)),pixels:result.pixels}}));
}

export async function capturaContraste(target:Locator,id:string,info:TestInfo){
 await target.screenshot({path:info.outputPath(`contraste-${id}.png`),animations:'disabled',scale:'css'});
}

/** Same login art in the public, administrative and synthetic recovery states. */
export async function medirLogin(page:Page,width:number,id:string,info:TestInfo){
 const login=page.locator('.login-art');
 await capturaContraste(login,'login-'+id,info);
 for(const selector of ['.wordmark','.wordmark > span','.art-copy > .eyebrow','.login-art-title','.login-art-title em','.art-copy p:last-child','.login-foot']){
  const target=login.locator(selector);
  if(width<760&&selector!=='.wordmark'&&selector!=='.art-copy > .eyebrow'){
   // Layout compacto esconde estes elementos; os demais têm de estar realmente presentes.
   await expect(target).toBeHidden();
  }else await contrastePixels(target,id+' '+selector,info);
 }
}
