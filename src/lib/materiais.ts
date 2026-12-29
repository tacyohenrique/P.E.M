import {lessons} from './content';
import acervo from '../../content/acervo.json';
import {criarBusca} from './busca';
// O Guia do Professor explica a plataforma, não matéria: fica fora da busca da IA.
export const buscarMaterial=criarBusca([
 ...lessons.map(l=>({title:l.title,subject:l.subject,text:[...l.text,l.example,l.trap].join(' ').slice(0,2000)})),
 ...acervo.chunks.filter(c=>!/guia para o professor/i.test(c.title)).map(c=>({title:c.title,subject:'PDF da turma',text:c.text})),
]);
