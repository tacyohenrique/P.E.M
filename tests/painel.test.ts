import {test} from 'node:test';
import assert from 'node:assert/strict';
import {codigoValido,listarTurma,type Entry} from '../src/lib/turma-painel';
const aluno=(identifier:string,nome:string,extra:Partial<Entry>={}):Entry=>({identifier,nome,matricula:`99000${identifier}`,turma:'3A DS',activated_at:'2026-01-01T00:00:00Z',code_expires_at:null,code_consumed_at:null,...extra});
const turma=[aluno('01','Élida Conceição Teste'),aluno('02','Bruno Teste',{activated_at:null}),aluno('03','Ana  Teste'),aluno('04','Caio Teste')];
const pedidos=[{identifier:'04',requested_at:'2026-12-02T10:00:00Z'},{identifier:'01',requested_at:'2026-12-01T10:00:00Z'}];
const nomes=(busca:string,filtro:'todos'|'ativar'|'recuperar'='todos')=>listarTurma(turma,pedidos,busca,filtro).map(({row})=>row.identifier).join();
test('acha por nome ou matrícula, com ou sem acento, com os pedidos primeiro',()=>{
 assert.equal(nomes(''),'01,04,03,02');
 for(const busca of ['elida','ÉLIDA','conceicao élida',' 9900001 ','teste 01'])assert.equal(nomes(busca),'01',busca);
 assert.equal(nomes('ana teste'),'03');assert.equal(nomes('zeca'),'');
 assert.equal(nomes('','recuperar'),'01,04');assert.equal(nomes('','ativar'),'02');assert.equal(nomes('ana','ativar'),'');
});
test('código válido: não usado e no prazo',()=>{
 const agora=Date.parse('2026-12-01T00:00:00Z');
 assert.equal(codigoValido(aluno('01','A'),agora),false);assert.equal(codigoValido(aluno('01','A',{code_expires_at:'2026-12-01T01:00:00Z'}),agora),true);
 assert.equal(codigoValido(aluno('01','A',{code_expires_at:'2026-11-30T01:00:00Z'}),agora),false);
 assert.equal(codigoValido(aluno('01','A',{code_expires_at:'2026-12-01T01:00:00Z',code_consumed_at:'2026-11-30T00:00:00Z'}),agora),false);
});
