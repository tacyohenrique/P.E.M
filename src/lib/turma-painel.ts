export type Entry={identifier:string;matricula:string;nome:string;turma:string;activated_at:string|null;code_expires_at:string|null;code_consumed_at:string|null};
export type RequestEntry={identifier:string;requested_at:string};
export type Filtro='todos'|'ativar'|'recuperar';
const simples=(s:string)=>s.normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().trim().replace(/\s+/g,' ');
export const codigoValido=(row:Entry,agora=Date.now())=>!row.code_consumed_at&&!!row.code_expires_at&&Date.parse(row.code_expires_at)>agora;
/** Quem pediu recuperação vem primeiro, do pedido mais antigo para o mais novo; depois, por nome. */
export function listarTurma(roster:Entry[],requests:RequestEntry[],busca:string,filtro:Filtro){
 const pedidos=new Map(requests.map(r=>[r.identifier,r.requested_at])),partes=simples(busca).split(' ').filter(Boolean);
 return roster.map(row=>({row,pedido:pedidos.get(row.identifier)}))
  .filter(({row,pedido})=>(filtro==='todos'||(filtro==='ativar'?!row.activated_at:!!pedido))&&partes.every(p=>simples(`${row.nome} ${row.matricula}`).includes(p)))
  .sort((a,b)=>a.pedido&&b.pedido?a.pedido.localeCompare(b.pedido):a.pedido?-1:b.pedido?1:a.row.nome.localeCompare(b.row.nome,'pt-BR'));
}
