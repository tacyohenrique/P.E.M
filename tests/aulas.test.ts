import assert from 'node:assert/strict';
import {test} from 'node:test';
import {aulas,filtrosAulas,filtrarAulas,perguntaParaAula} from '../src/lib/aulas';

test('PEM-041: filtros só apresentam exames com aulas e pesquisa aceita acentos',()=>{
 assert.deepEqual(filtrosAulas,['','SAEPE','ENEM']);
 assert.equal(filtrarAulas('','').length,aulas.length);
 for(const filtro of filtrosAulas.slice(1))assert.ok(filtrarAulas(filtro,'').length>0);
 assert.deepEqual(filtrarAulas('CAED',''),[]);
 assert.deepEqual(filtrarAulas('Concurso',''),[]);
 assert.deepEqual(filtrarAulas('SAEPE','geometricos').map(a=>a.id),['volume']);
 assert.deepEqual(filtrarAulas('ENEM','geometricos'),[]);
 assert.deepEqual(filtrarAulas('','termo inexistente 123'),[]);
 assert.ok(aulas.every(a=>a.date.trim()&&!a.date.includes('Agenda até')));
});

test('PEM-041: só cada aula conhecida preenche uma dúvida editável',()=>{
 for(const aula of aulas)assert.equal(perguntaParaAula(aula.title),`Quero entender melhor: ${aula.title}. `);
 for(const assunto of [null,'','<script>alert(1)</script>','Assunto inexistente'])assert.equal(perguntaParaAula(assunto),'');
});
