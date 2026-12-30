import 'server-only';
import {lessons} from './content';
import {criarBusca} from './busca';
import manifest from '../../content/editorial-manifest.json';
import {allowsEditorialUse} from './editorial-policy.mjs';

export type EditorialChunk={sourceId:string,reviewed:boolean,authorized:boolean,text:string,subject:string};
/** Uma conferência de OCR nunca é autorização editorial. Fonte ausente, pendente ou link-only não entra na busca. */
type Source=NonNullable<Parameters<typeof allowsEditorialUse>[0]>;
export function approvedEditorialChunks(chunks:EditorialChunk[],resources:Source[]=manifest.resources){
 return chunks.flatMap(chunk=>{
  const source=resources.find(item=>item.id===chunk.sourceId);
  if(!source||!allowsEditorialUse(source,'tutor')||chunk.reviewed!==true||chunk.authorized!==true||!chunk.text.trim()||!chunk.subject.trim())return [];
  return [{title:source.title,subject:chunk.subject,text:chunk.text}];
 });
}
// As aulas autorais já publicadas no catálogo são a base disponível. Nenhum PDF ou chunk legado é empacotado.
const aulasPublicas=lessons.map(l=>({title:l.title,subject:l.subject,text:[...l.text,l.example,l.trap].join(' ').slice(0,2000)}));
/** Acesso visitante nunca inclui chunks de turma, mesmo quando autorizados para alunos. */
export const buscarMaterialPublico=criarBusca(aulasPublicas);
export function criarBuscaEditorial(chunks:EditorialChunk[]=[],resources:Source[]=manifest.resources){
 const trechos=approvedEditorialChunks(chunks,resources);
 return trechos.length?criarBusca([...aulasPublicas,...trechos]):buscarMaterialPublico;
}
export const buscarMaterial=criarBuscaEditorial();

/** O público usa somente o catálogo público, inclusive quando o navegador tem sessão de aluno. */
export function fontesDaIa(pergunta:string,publico:boolean,buscaAluno=buscarMaterial){
 return (publico?buscarMaterialPublico:buscaAluno)(pergunta);
}
