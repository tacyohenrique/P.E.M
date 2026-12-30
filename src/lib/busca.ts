// Busca nos materiais da turma para a IA Monarcas. Só devolve o que fala mesmo do assunto da pergunta.
export type Material={title:string;subject:string;text:string};
const COMUNS=new Set(`a o e de da do das dos um uma uns umas em no na nos nas por pelo pela para pra pro com sem sob sobre que se eu me meu minha voce tu ele ela eles elas isso isto esse essa este esta aquele aquela
 como qual quais quando onde quem quanto quantos quantas porque porquê mais menos muito pouco ja ainda tambem so ate entre ser ter estar foi era sao esta tem vai vou pode posso quer quero queria preciso precisa sei saber
 explica explicar explique ensina ensinar entender entendi entendo ajuda ajudar mostra mostrar fala falar diz dizer faz fazer resolve resolver resolva calcula calcular calcule significa significar funciona funcionar serve cai cair
 exemplo exemplos conceito definicao diferenca resumo resuma resumir questao questoes pergunta perguntas resposta duvida duvidas assunto materia aula aulas prova provas conteudo tema coisa coisas parte jeito forma tipo simples facil
 novo nova novamente vez vezes outro outra outros melhor passo comecar comeco final certo errado gente obter usar uso usa existe existem principal principais nao sim nunca sempre alem apenas mesmo mesma cada todo toda todos todas nada tudo algo alguem
 enem saepe caed vestibular favor obrigado oi ola bom boa dia monitor turma professor`.normalize('NFD').replace(/[̀-ͯ]/g,'').split(/\s+/));
/** Palavras que dizem o assunto, sem acento, plural nem gênero: "compostos" e "composta" viram a mesma. */
export function palavras(texto:string){
 const lista=texto.normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().match(/[a-z0-9]+/g)||[];
 return new Set(lista.filter(p=>p.length>=3&&!COMUNS.has(p)).map(p=>p.length>4?p.replace(/s$/,'').replace(/[aeo]$/,''):p));
}
export function criarBusca(materiais:Material[]){
 const docs=materiais.map(material=>({material,titulo:palavras(material.title),corpo:palavras(`${material.title} ${material.text}`)}));
 const peso=(p:string)=>Math.log((docs.length+1)/(docs.filter(d=>d.corpo.has(p)).length+0.5));
 return (pergunta:string,max=4)=>{
  const termos=[...palavras(pergunta)].map(p=>({p,peso:peso(p)}));const total=termos.reduce((n,t)=>n+t.peso,0);
  if(!termos.length)return [];
  // Palavra rara vale mais que palavra comum, e o material precisa cobrir mais da metade do que foi perguntado.
  return docs.map(d=>{const achou=termos.filter(t=>d.corpo.has(t.p));return {material:d.material,cobre:achou.reduce((n,t)=>n+t.peso,0)/total,nota:achou.reduce((n,t)=>n+t.peso*(d.titulo.has(t.p)?3:1),0)};})
   .filter(d=>d.cobre>0.5).sort((a,b)=>b.nota-a.nota).filter((d,_,todos)=>d.nota>=todos[0].nota/2).slice(0,max).map(d=>d.material);
 };
}
/** Só as fontes que a resposta citou, com o mesmo número que aparece no texto. */
function referencias(texto:string){
 return new Set([...texto.matchAll(/\[(\d+(?:\s*,\s*\d+)*)\]/g)].flatMap(m=>m[1].split(',').map(Number)));
}
export function referenciasValidas(texto:string,fontes:Material[]){
 const numeros=referencias(texto);
 return numeros.size>0&&[...numeros].every(n=>n>0&&n<=fontes.length);
}
export function citadas(texto:string,fontes:Material[]){
 const numeros=referencias(texto);
 return fontes.map((f,i)=>({number:i+1,title:`${f.title} · ${f.subject}`})).filter(f=>numeros.has(f.number));
}
