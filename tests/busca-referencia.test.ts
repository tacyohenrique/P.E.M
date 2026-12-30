import {test} from 'node:test';
import assert from 'node:assert/strict';
import {buscarMaterial} from '../src/lib/materiais';
import {lessons} from '../src/lib/content';

// O gabarito usa IDs estáveis do catálogo, sem depender da ordem do resultado.
const casos:[string,number][]=[
 ['Como o atentado de Sarajevo desencadeou a guerra?',1],
 ['Quem eram os bolcheviques na Revolução Russa?',2],
 ['Por que a bolsa quebrou em 1929?',3],
 ['Como o totalitarismo controla a sociedade?',4],
 ['Por que a Guerra Fria recebeu esse nome?',5],
 ['Qual a importância geopolítica do petróleo?',6],
 ['Como entender o conflito entre Israel e Palestina?',7],
 ['O que marcou o modernismo brasileiro?',8],
 ['Como reconhecer uma oração subordinada substantiva?',9],
 ['O que diferencia orações adjetivas restritivas e explicativas?',10],
 ['O que indica uma oração adverbial concessiva?',11],
 ['Como identificar orações reduzidas?',12],
 ['O que é transitividade verbal?',13],
 ['Como funciona a regência nominal?',14],
 ['Como calcular seno e cosseno?',15],
 ['Como reconhecer uma função periódica?',16],
 ['Qual a diferença entre média e mediana?',17],
 ['Como calcular volume em geometria espacial?',18],
 ['O que é corrente elétrica?',19],
 ['Como aplicar a segunda lei de Ohm?',20],
 ['Como associar resistores em paralelo?',21],
 ['Qual a potência de um circuito elétrico?',22],
 ['Como ocorre a oxirredução nas pilhas?',23],
 ['Como calcular o potencial de uma pilha?',24],
 ['Como funciona a eletrólise?',25],
 ['O que é a segunda lei de Mendel?',26],
 ['Como surgem mutações genéticas?',27],
 ['O que são relações ecológicas?',28],
 ['Como a energia circula na cadeia alimentar?',29],
 ['Como transformar direct speech em reported speech?',31],
];
test('PEM-024: pelo menos 27 de 30 fontes corretas em primeiro lugar',()=>{
 const falhas=casos.filter(([pergunta,id])=>{
  const esperada=lessons.find(l=>l.id==='aula-'+id);
  assert.ok(esperada);
  return buscarMaterial(pergunta)[0]?.title!==esperada.title;
 });
 console.log('Fontes corretas:',casos.length-falhas.length,'de',casos.length);
 assert.equal(casos.length,30);
 assert.ok(falhas.length<=3,JSON.stringify(falhas));
});
