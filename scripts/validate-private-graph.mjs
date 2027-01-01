import assert from 'node:assert/strict';
import {normal} from './validate-curriculum.mjs';

const key = (subject,title) => JSON.stringify([subject.trim(),normal(title)]);
const versions = {
  2: new Set(['proposta_pendente_professor','nao_mapeado']),
  3: new Set(['proposta_pendente_professor','proposta_conceitual_pendente_professor','revisado_contexto_opcional','revisado_sem_base_definivel']),
};
const isPositive = (value) => Number.isSafeInteger(value) && value > 0;

function targets(raw, group, known) {
  assert.ok(raw == null || Array.isArray(raw),'Vínculos devem formar uma lista');
  const ids = new Set();
  for (const title of raw ?? []) {
    assert.ok(typeof title === 'string' && normal(title), 'Título de vínculo inválido');
    const target = key(group.subject,title);
    assert.ok(known.has(target),'Vínculo curricular inexistente na matéria');
    assert.notEqual(target,key(group.subject,group.title),'Autovínculo curricular');
    assert.ok(!ids.has(target),'Vínculo curricular duplicado');
    ids.add(target);
  }
  return ids;
}

// Optional study context is NOT an edge in the prerequisite DAG.
export function validatePrivateGraph(map) {
  const allowed=versions[map.version];
  assert.ok([2,3].includes(map.version) && allowed,'Versão do mapa privado não reconhecida');
  const known = new Set(map.groups.map(g=>key(g.subject,g.title)));
  const dependents = new Map([...known].map(id=>[id,[]]));
  const indegree = new Map();
  let edges=0, optionalEdges=0;
  const orderSlots = new Set(), orders = new Map();
  for (const group of map.groups) {
    const id=key(group.subject,group.title);
    assert.ok(allowed.has(group.prerequisiteStatus),'Estado de pré-requisito não reconhecido');
    const bases=targets(group.prerequisites,group,known);
    indegree.set(id,bases.size);
    for (const base of bases) dependents.get(base).push(id);
    edges+=bases.size;
    if (map.version===2) continue;
    const review=group.prerequisiteReview, order=group.candidateStudyOrder;
    assert.ok(review?.mandatory===false && review.teacherApproved===false,'Revisão técnica não equivale a aceite docente');
    assert.ok(isPositive(order?.track) && isPositive(order.position) && order.status==='hypothetical_pending_teacher_if_all_bases_accepted','Ordem candidata sem evidência');
    orders.set(id,order);
    const slot=JSON.stringify([group.subject,order.track,order.position]);
    assert.ok(!orderSlots.has(slot),'Posição candidata duplicada'); orderSlots.add(slot);
    assert.equal(bases.size>0,['proposta_pendente_professor','proposta_conceitual_pendente_professor'].includes(group.prerequisiteStatus),'Estado incompatível com bases propostas');
    const context=group.optionalContext;
    if(group.prerequisiteStatus==='revisado_contexto_opcional')assert.ok(context,'Estado contextual requer contexto opcional');
    if (context!=null) {
      assert.ok(context.kind==='optional_non_dependency' && context.status==='pendente_revisao_pedagogica' && Array.isArray(context.titles) && context.titles.length,'Contexto opcional inválido');
      optionalEdges+=targets(context.titles,group,known).size;
    }
  }
  const queue=[...known].filter(id=>indegree.get(id)===0);
  for (let cursor=0; cursor<queue.length; cursor++) {
    for (const target of dependents.get(queue[cursor])) {
      const left=indegree.get(target)-1; indegree.set(target,left);
      if (!left) queue.push(target);
    }
  }
  assert.equal(queue.length,known.size,'Ciclo entre pré-requisitos');
  if (map.version===3) {
    for(const [base,edges] of dependents){
      const prerequisite=orders.get(base);
      for(const dependent of edges){
        const position=orders.get(dependent);
        // Positions are local to a track: a cross-track edge has no comparable rank.
        if(prerequisite.track===position.track)assert.ok(prerequisite.position<position.position,'Ordem candidata antecede seu pré-requisito');
      }
    }
    assert.equal(map.review?.pedagogicalApprovalConfirmed,false,'Aceite docente não comprovado');
    for (const [field,count] of Object.entries({proposedPrerequisiteEdges:edges,optionalContextEdges:optionalEdges,groupsReviewed:known.size,pedagogicalApprovalsConfirmed:0})) {
      assert.equal(map.summary[field],count,'Contagem do grafo inconsistente');
    }
  }
  return {prerequisiteEdges:edges, optionalContextEdges:optionalEdges};
}
