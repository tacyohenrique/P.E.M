import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buscarMaterial} from '../src/lib/materiais';
import {lessons} from '../src/lib/content';

test('PEM-035: o JSON importado pelo cliente contém exclusivamente cronogramas públicos',()=>{
 const acervo=JSON.parse(readFileSync('content/acervo.json','utf8'));
 assert.deepEqual(Object.keys(acervo),['plans']);
 assert.deepEqual(Object.keys(acervo.plans).sort(),['caed','enem','saepe']);
});
test('PEM-035: nenhuma fonte de monitoria pendente ou guia operacional entra no tutor',()=>{
 const catalogo=new Set(lessons.map(aula=>aula.title));
 for(const pergunta of ['matemática revisão monitoria','Clarice Lispector teatro','texto didático futebol 2026','guia professor','estatística média mediana']){
  const fontes=buscarMaterial(pergunta);
  for(const fonte of fontes){
   assert.ok(catalogo.has(fonte.title),'Fonte precisa pertencer às aulas autorizadas do catálogo');
   assert.notEqual(fonte.subject,'PDF da turma');
  }
 }
});

import manifest from '../content/editorial-manifest.json';
import {allowsEditorialUse,publicEditorialResources} from '../src/lib/editorial-policy.mjs';
import {approvedEditorialChunks,criarBuscaEditorial} from '../src/lib/materiais';
import {checkEditorial,validateEditorialManifest} from '../scripts/check-editorial.mjs';
import {checkAssets} from '../scripts/check-assets.mjs';

test('PEM-035: nove recursos; só o guia próprio contém link individual, nenhum download ou tutor aprovado',()=>{
 assert.deepEqual(checkEditorial(),{resources:9,links:1,tutor:0});
 const publicos=publicEditorialResources(manifest.resources);
 assert.equal(publicos.filter(x=>x.href).length,1);
 assert.equal(publicos.find(x=>x.href)?.id,'guia-professor');
 for(const recurso of manifest.resources){
  assert.equal(allowsEditorialUse(recurso,'download'),false);
  assert.equal(allowsEditorialUse(recurso,'tutor'),false);
 }
});
test('PEM-035: o manifesto recusa texto extraído, link pendente ou aprovação sem prova',()=>{
 const semProva=structuredClone(manifest);
 semProva.resources[0].permissions.link.approved=true;
 assert.throws(()=>validateEditorialManifest(semProva),/evidência/);
 const indevido=structuredClone(manifest);
 indevido.resources[0].href='https://drive.google.com/file/d/fixture/view';
 assert.throws(()=>validateEditorialManifest(indevido),/pendente/);
 assert.equal(publicEditorialResources(indevido.resources)[0].href,undefined);
 const payload={...structuredClone(manifest),resources:[{...manifest.resources[0],text:'Texto sintético privado'},...manifest.resources.slice(1)]};
 assert.throws(()=>validateEditorialManifest(payload),/Campos editoriais inesperados/);
});
test('PEM-035: nenhuma decisão de link, OCR ou flag de chunk isolada autoriza IA',()=>{
 const candidates=['monitoria-matematica','guia-professor','inexistente'].map(sourceId=>({sourceId,reviewed:true,authorized:true,text:'FONTE SINTÉTICA PRIVADA RESTRITA',subject:'Teste'}));
 assert.deepEqual(approvedEditorialChunks(candidates),[]);
 assert.ok(criarBuscaEditorial(candidates)('fonte sintética privada restrita').every(item=>!item.text.includes('FONTE SINTÉTICA PRIVADA RESTRITA')));
 const approved={...manifest.resources[0],pedagogicalReviewed:true,permissions:{...manifest.resources[0].permissions,tutor:{approved:true,evidence:'Prova fictícia de autorização de uso por IA'}}};
 const [candidate]=candidates;
 assert.equal(approvedEditorialChunks([candidate],[approved]).length,1);
 assert.deepEqual(approvedEditorialChunks([{...candidate,reviewed:false}],[approved]),[]);
 assert.deepEqual(approvedEditorialChunks([{...candidate,authorized:false}],[approved]),[]);
 assert.deepEqual(approvedEditorialChunks([candidate],[{...approved,pedagogicalReviewed:false}]),[]);
});
test('PEM-035: caminho local citado e inexistente reprova a verificação',()=>{
 assert.throws(()=>checkAssets(['/monarcas.webp','/__fixture_editorial_arquivo_inexistente.pdf']),/ausentes/);
});
