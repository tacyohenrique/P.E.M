import assert from 'node:assert/strict';
import {validatePrivateGraph} from './validate-private-graph.mjs';
import {validateCurriculum} from './validate-curriculum.mjs';
const label=(value)=>typeof value==='string'&&value.trim().length>0;
const integer=(value)=>Number.isInteger(value)&&value>0;
/** Validação de estrutura e contagens: não declara qualidade/autoridade pedagógica. Somente o agregado sai do comando. */
export function validatePrivateCurriculum(map){
 const totals=validateCurriculum(map);
 const graph=validatePrivateGraph(map);
 assert.ok(/^[a-f0-9]{64}$/.test(map.manifestSha256),'Identidade do manifesto ausente');
 const positions=new Set();
 for(const group of map.groups){
  const {track,position}=group.studyOrder||{};
  assert.ok(integer(track)&&integer(position)&&Array.isArray(group.images)&&group.images.length>0,'Ordem de estudo sem evidência');
  const slot=JSON.stringify([group.subject,track,position]);
  assert.ok(!positions.has(slot),'Posição de estudo duplicada');positions.add(slot);

 }
 let indirect=0,supplemental=0,withoutTopic=0;
 for(const doc of map.documents){
  assert.ok(label(doc.topic)&&label(doc.enemArea),'Tópico ou área ausente');
  assert.equal(doc.publication,'private-unreviewed','Publicação não autorizada no mapa curricular');
  const routes=Number(Boolean(doc.courseGroup))+Number(Boolean(doc.assadProgress))+Number(Boolean(doc.supplemental));
  assert.ok(routes<=1,'Documento com vínculos concorrentes');
  if(!routes)withoutTopic++;
  if(doc.assadProgress){
   indirect++;
   const link=doc.assadProgress;
   assert.ok(label(link.title)&&label(link.source)&&integer(link.page)&&['exact','same_topic','broader_topic','proposed_from_pdf_title'].includes(link.matchType),'Referência complementar sem evidência');
  }
  if(doc.supplemental){
   supplemental++;
   const link=doc.supplemental;
   assert.ok(label(link.topic)&&integer(link.page)&&integer(link.order)&&link.basis==='pdf_text'&&link.approval==='pending','Complemento sem evidência ou aprovação não comprovada');
  }
 }
 const counts={assadProgressDocumentLinks:indirect,supplementalLinks:supplemental,withoutTopic};
 for(const [field,count] of Object.entries(counts))assert.equal(map.summary[field],count,'Contagem complementar inconsistente');
 return {...totals,...counts,...graph,approval:'pending'};
}
