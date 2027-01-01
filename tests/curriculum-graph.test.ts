import test from 'node:test';
import assert from 'node:assert/strict';
import {validatePrivateGraph} from '../scripts/validate-private-graph.mjs';

function make(version=3) {
 const groups=['Á','B','C'].map((title,i)=>({
  subject:'Teste', title, prerequisites:(i?['Á']:[]) as string[], prerequisiteStatus:i?'proposta_pendente_professor':(version===2?'nao_mapeado':'revisado_sem_base_definivel'),
  prerequisiteReview:{mandatory:false,teacherApproved:false},
  optionalContext:null as null|{kind:string;status:string;titles:string[]},
  candidateStudyOrder:{track:1,position:i+1,status:'hypothetical_pending_teacher_if_all_bases_accepted'}
 }));
 return {version,groups,review:{pedagogicalApprovalConfirmed:false},summary:{proposedPrerequisiteEdges:2,optionalContextEdges:0,groupsReviewed:3,pedagogicalApprovalsConfirmed:0}};
}
for (const version of [2,3]) {
 test('V'+version+': aceita grafo válido e rejeita ciclo, vínculo ausente, duplicado ou de si mesmo',()=>{
  assert.equal(validatePrivateGraph(make(version)).prerequisiteEdges,2);
  for(const [edges,reason] of [[['B'],/Autovínculo/],[['Z'],/inexistente/],[['Á','a'],/duplicado/]] as const){
   const m=make(version);m.groups[1].prerequisites=[...edges];
   assert.throws(()=>validatePrivateGraph(m),reason);
  }
  const cyclic=make(version);
  cyclic.groups[0].prerequisites=['B'];cyclic.groups[0].prerequisiteStatus='proposta_pendente_professor';
  assert.throws(()=>validatePrivateGraph(cyclic),/Ciclo/);
 });
}
test('V3: ciclos apenas contextuais não são ciclos de dependência',()=>{
 const m=make();
 m.groups[0].optionalContext={titles:['B'],kind:'optional_non_dependency',status:'pendente_revisao_pedagogica'};
 m.groups[0].prerequisiteStatus='revisado_contexto_opcional';m.groups[1].prerequisiteStatus='proposta_conceitual_pendente_professor';m.summary.optionalContextEdges=1;
 assert.deepEqual(validatePrivateGraph(m),{prerequisiteEdges:2,optionalContextEdges:1});
 m.groups[0].optionalContext.titles=['Z'];assert.throws(()=>validatePrivateGraph(m),/inexistente/);
});
test('Rejeita versão desconhecida, estado da versão errada, falsa aprovação e contagens incompatíveis',()=>{
 const badVersion=make(4);assert.throws(()=>validatePrivateGraph(badVersion),/Versão/);
 const v2=make(2);v2.groups[0].prerequisiteStatus='revisado_sem_base_definivel';assert.throws(()=>validatePrivateGraph(v2),/Estado/);
 const badStatus=make();badStatus.groups[0].prerequisiteStatus='inventado';assert.throws(()=>validatePrivateGraph(badStatus),/Estado/);
 const approved=make();approved.groups[0].prerequisiteReview.teacherApproved=true;assert.throws(()=>validatePrivateGraph(approved),/aceite docente/);
 const counts=make();counts.summary.proposedPrerequisiteEdges=8;assert.throws(()=>validatePrivateGraph(counts),/Contagem/);
});

test('V3: ordem local respeita a base; estado contextual requer uma lista, não uma dependência',()=>{
 const m=make();m.groups[0].candidateStudyOrder.position=4;
 assert.throws(()=>validatePrivateGraph(m),/Ordem candidata/);
 m.groups[0].candidateStudyOrder.track=2;assert.doesNotThrow(()=>validatePrivateGraph(m));
 const c=make();c.groups[0].prerequisiteStatus='revisado_contexto_opcional';assert.throws(()=>validatePrivateGraph(c),/requer contexto/);
});
