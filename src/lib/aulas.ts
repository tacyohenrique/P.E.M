import {matchesSearch} from './search';
// EDITE AQUI: cada aula da tela "Aulas ao vivo".
// Para trocar a foto, coloque o arquivo em public/aulas/ e mude o campo `image` (ex.: '/aulas/minha-foto.jpg').
export type Aula={id:string;monitor:string;role:string;subject:string;title:string;exam:'SAEPE'|'CAED'|'ENEM'|'Concurso';image:string;imageAuthorized?:boolean;date:string;duration:string;attendees:number|null;video?:string;summary:string};
export const aulas:Aula[]=[
 {id:'juros',monitor:'Lucas Kauan',role:'Monitor de Matemática',subject:'Matemática',title:'Juros compostos sem decoreba',exam:'SAEPE',image:'',date:'Aula registrada',duration:'50 min',attendees:null,summary:'Montante, taxa e tempo com exemplos de compra parcelada e investimento.'},
 {id:'ironia',monitor:'Lucas Ferreira',role:'Monitor de Português',subject:'Português',title:'Humor e ironia na leitura',exam:'SAEPE',image:'',date:'Aula registrada',duration:'45 min',attendees:null,summary:'Como reconhecer efeito de humor, ironia e sentido implícito em tirinhas e crônicas.'},
 {id:'volume',monitor:'Lucas Kauan',role:'Monitor de Matemática',subject:'Matemática',title:'Volume de sólidos geométricos',exam:'SAEPE',image:'',date:'Aula registrada',duration:'50 min',attendees:null,summary:'Prismas, cilindros e pirâmides com problemas do cotidiano.'},
 {id:'portugues',monitor:'Lucas Ferreira',role:'Monitor de Português',subject:'Português',title:'Revisão de Português',exam:'SAEPE',image:'',date:'Aula registrada',duration:'45 min',attendees:null,summary:'Gêneros textuais, inferência e relação entre partes do texto.'},
 {id:'call',monitor:'Turma Monarcas',role:'Call de estudos',subject:'Geral',title:'Call de estudos coletiva',exam:'ENEM',image:'',date:'Aula registrada',duration:'—',attendees:null,summary:'Encontro online para tirar dúvidas e revisar em grupo.'},
];

export const filtrosAulas=['',...new Set(aulas.map(a=>a.exam))];

export function filtrarAulas(exam:string,search:string){
 return aulas.filter(a=>(!exam||a.exam===exam)&&matchesSearch(search,a.title,a.subject,a.monitor,a.exam));
}

// Só títulos do catálogo local podem iniciar a dúvida. O tutor não envia a pergunta automaticamente.
export function perguntaParaAula(assunto:string|null){
 const aula=aulas.find(a=>a.title===assunto);
 return aula?`Quero entender melhor: ${aula.title}. `:'';
}
