import {test} from 'node:test';
import assert from 'node:assert/strict';
import {avaliarCronogramaFixture,type CenarioCronograma} from './fixtures/cronograma';
const cenario:CenarioCronograma={hoje:'2026-12-30',prova:'2027-01-16',horasPorSemana:8,dificuldade:'geometria'};
const linhas=[
 '| Semana | Início | Fim | Minutos | Foco | Tarefas | Revisão |',
 '| --- | --- | --- | --- | --- | --- | --- |',
 '| 1 | 2026-12-30 | 2027-01-05 | 480 | Geometria | Resolver 10 exercícios | Corrigir os erros |',
 '| 2 | 2027-01-06 | 2027-01-12 | 480 | Linguagens | Interpretar textos | Refazer questões |',
 '| 3 | 2027-01-13 | 2027-01-15 | 205 | Revisão | Simulado breve | Ler o caderno de erros |'
];
const amostra=linhas.join('\n');
test('PEM-016: avaliação determinística de fixture respeita 17 dias, semana parcial e foco informado',()=>{
 assert.deepEqual(avaliarCronogramaFixture(amostra,cenario),[]);
});
test('PEM-016: avaliação de fixture detecta lacunas, sobreposição e trabalho após a prova',()=>{
 const faltando=linhas.slice(0,-1).join('\n');
 assert.ok(avaliarCronogramaFixture(faltando,cenario).some(f=>f.startsWith('cobertura')));
 assert.ok(avaliarCronogramaFixture(amostra.replace('2027-01-15','2027-01-18'),cenario).some(f=>f.startsWith('prazo')));
 assert.ok(avaliarCronogramaFixture(amostra.replace('| 2 | 2027-01-06','| 1 | 2027-01-05'),cenario).some(f=>f.startsWith('ordem')));
 assert.ok(avaliarCronogramaFixture(amostra+'\n'+linhas[4],cenario).some(f=>f.startsWith('cobertura')));
});
test('PEM-016: avaliação de fixture detecta carga excessiva, revisão vazia e prioridade omitida',()=>{
 assert.ok(avaliarCronogramaFixture(amostra.replace('| 205 |','| 206 |'),cenario).some(f=>f.startsWith('carga')));
 assert.ok(avaliarCronogramaFixture(amostra.replace('Ler o caderno de erros','—'),cenario).some(f=>f.startsWith('conteúdo')));
 assert.ok(avaliarCronogramaFixture(amostra.replace('Geometria','Química'),cenario).some(f=>f.startsWith('prioridade')));
});
test('PEM-016: no próprio dia a fixture exige revisão breve sem semanas futuras',()=>{
 const dia={hoje:'2026-12-30',prova:'2026-12-30',horasPorSemana:8};
 assert.deepEqual(avaliarCronogramaFixture('Faça revisão breve antes da prova.',dia),[]);
 assert.ok(avaliarCronogramaFixture(amostra,dia).some(f=>f.startsWith('prazo')));
});
test('PEM-016: sem data a fixture precisa explicitar a janela presumida de oito semanas',()=>{
 const semData={hoje:'2026-12-30',horasPorSemana:8};
 assert.ok(avaliarCronogramaFixture(amostra,semData).some(f=>f.startsWith('suposição')));
 assert.ok(avaliarCronogramaFixture('Assuma 8 semanas.\n'+amostra,semData).some(f=>f.startsWith('cobertura')));
});
