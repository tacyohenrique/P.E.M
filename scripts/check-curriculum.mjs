import assert from 'node:assert/strict';
import { validateCurriculum } from './validate-curriculum.mjs';

const fixture = {
  groups: [{ subject: 'Teste', title: 'Ângulos' }],
  documents: [
    { source: 'a', subject: 'Teste', courseGroup: 'Ângulos', matchStatus: 'screenshot_title_or_explicit_alias' },
    { source: 'b', subject: 'Teste', courseGroup: null, matchStatus: 'requires_review' },
  ],
  summary: { courseGroups: 1, documents: 2, matchedDocuments: 1, unmatchedDocuments: 1 },
};
const totals = validateCurriculum(fixture);
assert.deepEqual(totals, fixture.summary);
for (const [change, reason] of [
  [m => m.groups.push({ subject: 'Teste', title: 'angulos' }), /Grupo duplicado/],
  [m => m.documents[1].source = 'a', /Documento duplicado/],
  [m => m.documents[0].subject = 'Outra', /Grupo inexistente/],
  [m => m.documents[0].source = ' ', /Identificador ausente/],
  [m => m.documents[1].courseGroup = 'Ângulos', /Estado inconsistente/],
  [m => m.summary.matchedDocuments++, /Cobertura inconsistente/],
]) {
  const sample = structuredClone(fixture);
  change(sample);
  assert.throws(() => validateCurriculum(sample), reason);
}
console.log(JSON.stringify(totals));

// O modo padrão é CI sintético. A validação real é opt-in, fora da árvore pública.
import {readFileSync,realpathSync} from 'node:fs';
import {resolve,relative,isAbsolute,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {validatePrivateCurriculum} from './validate-private-curriculum.mjs';
const privateFixture={
 version:2,manifestSha256:'a'.repeat(64),
 groups:[{subject:'Teste',title:'Ângulos',studyOrder:{track:1,position:1},images:['captura-ficticia'],prerequisites:null,prerequisiteStatus:'nao_mapeado'}],
 documents:[
  {source:'s1',subject:'Teste',topic:'Ângulos',enemArea:'Área',courseGroup:'Ângulos',matchStatus:'screenshot_title_or_explicit_alias',publication:'private-unreviewed'},
  {source:'s2',subject:'Teste',topic:'Triângulos',enemArea:'Área',courseGroup:null,matchStatus:'requires_review',assadProgress:{title:'Tópico',source:'referencia-ficticia',page:1,matchType:'same_topic'},publication:'private-unreviewed'},
  {source:'s3',subject:'Teste',topic:'Quadrados',enemArea:'Área',courseGroup:null,matchStatus:'requires_review',supplemental:{topic:'Quadrados',page:2,order:1,basis:'pdf_text',approval:'pending'},publication:'private-unreviewed'},
 ],
 summary:{courseGroups:1,documents:3,matchedDocuments:1,unmatchedDocuments:2,assadProgressDocumentLinks:1,supplementalLinks:1,withoutTopic:0}
};
assert.equal(validatePrivateCurriculum(privateFixture).approval,'pending');
// Os quatro tipos são produzidos pelo gerador, inclusive a correspondência exata de tópicos.
for(const matchType of ['exact','same_topic','broader_topic','proposed_from_pdf_title']){
 const sample=structuredClone(privateFixture);
 sample.documents[1].assadProgress.matchType=matchType;
 assert.equal(validatePrivateCurriculum(sample).assadProgressDocumentLinks,1);
}
for(const [change,message] of [
 [m=>{m.documents[1].assadProgress.page=0;},/sem evidência/],
 [m=>{m.documents[1].assadProgress.matchType='unsupported';},/sem evidência/],
 [m=>{m.documents[2].supplemental.approval='approved';},/aprovação não comprovada/],
 [m=>{m.documents[0].publication='public';},/Publicação não autorizada/],
 [m=>{m.groups[0].studyOrder.position=0;},/Ordem de estudo/],
 [m=>{m.summary.withoutTopic=2;},/Contagem complementar/],
]){
 const sample=structuredClone(privateFixture);change(sample);assert.throws(()=>validatePrivateCurriculum(sample),message);
}
const args=process.argv.slice(2);
if(args.length){
 if(args.length!==2||args[0]!=='--map')throw Error('Use --map CAMINHO_PRIVADO');
 const repo=resolve(dirname(fileURLToPath(import.meta.url)),'..');
 const candidate=realpathSync(args[1]),rel=relative(repo,candidate);
 if(rel===''||(!rel.startsWith('..'+(process.platform==='win32'?'\\':'/'))&&!isAbsolute(rel)))throw Error('O mapa deve permanecer fora do repositório');
 const data=JSON.parse(readFileSync(candidate,'utf8'));
 console.log('Mapa privado (somente agregados):',JSON.stringify(validatePrivateCurriculum(data)));
}
