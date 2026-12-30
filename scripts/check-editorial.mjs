import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {allowsEditorialUse,publicEditorialResources} from '../src/lib/editorial-policy.mjs';

const keys=(value,allowed)=>assert.deepEqual(Object.keys(value).sort(),[...allowed].sort(),'Campos editoriais inesperados');
const uses=['link','download','tutor'];
/** A lista pública é só uma lista de títulos e decisões, nunca um arquivo de texto extraído. */
export function validateEditorialManifest(manifest){
 keys(manifest,['version','resources']);
 assert.equal(manifest.version,1);
 assert.ok(Array.isArray(manifest.resources));
 const ids=new Set();
 for(const source of manifest.resources){
  keys(source,['id','folder','title','kind','pedagogicalReviewed','permissions',...(source.href===undefined?[]:['href'])]);
  assert.ok(typeof source.id==='string'&&/^[\w-]+$/.test(source.id)&&!ids.has(source.id),'Identificador editorial inválido ou repetido');
  ids.add(source.id);
  assert.ok(['saepe','caed','enem','acervo'].includes(source.folder));
  assert.ok(typeof source.title==='string'&&source.title.trim()&&source.title.length<=200);
  assert.ok(['pdf','img'].includes(source.kind));
  assert.equal(typeof source.pedagogicalReviewed,'boolean');
  keys(source.permissions,uses);
  for(const use of uses){
   const decision=source.permissions[use];
   keys(decision,['approved','evidence']);
   assert.equal(typeof decision.approved,'boolean');
   if(decision.approved){
    assert.ok(allowsEditorialUse(source,use),'Autorização sem evidência ou revisão pedagógica');
    assert.ok(decision.evidence.length<=500);
   }else assert.equal(decision.evidence,null);
  }
  if(allowsEditorialUse(source,'link')){
   assert.ok(publicEditorialResources([source])[0].href,'Link não aprovado no formato seguro');
  }else assert.equal(source.href,undefined,'Material pendente não pode conter um link individual');
 }
 const links=manifest.resources.filter(source=>allowsEditorialUse(source,'link')).length;
 return {resources:ids.size,links,tutor:manifest.resources.filter(source=>allowsEditorialUse(source,'tutor')).length};
}
export function checkEditorial(){
 const acervo=JSON.parse(readFileSync('content/acervo.json','utf8'));
 keys(acervo,['plans']);
 keys(acervo.plans,['saepe','caed','enem']);
 assert.ok(Object.values(acervo.plans).every(plan=>typeof plan==='string'&&plan.length>0),'Cronograma ausente');
 return validateEditorialManifest(JSON.parse(readFileSync('content/editorial-manifest.json','utf8')));
}
