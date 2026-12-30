import {lessons} from './content';
import acervo from '../../content/acervo.json';
import {criarBusca} from './busca';
// Apenas os três materiais de monitoria já publicados no acervo do portal.
// PDFs privados e o guia de uso ficam fora da busca.
const monitoria=new Set(['clarice-lispector-teatro.pdf','matematica-revisao.pdf','texto-didatico-futebol.pdf']);
export const buscarMaterial=criarBusca([
 ...lessons.map(l=>({title:l.title,subject:l.subject,text:[...l.text,l.example,l.trap].join(' ').slice(0,2000)})),
 ...acervo.chunks.filter(c=>monitoria.has(c.file)&&c.title.trim()&&c.text.trim()).map(c=>({title:c.title,subject:'PDF da turma',text:c.text})),
]);
