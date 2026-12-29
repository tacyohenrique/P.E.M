import {lessons} from './content';
import {chaveDaConversa} from './conversa';
import type {Identity} from './identity';
/** Tudo o que o P.E.M guarda deste aluno no navegador. Usado para apagar na saída, no computador do laboratório por exemplo. */
export function apagarCopiaLocal(user:Identity){
 localStorage.removeItem(`pem-v2-writing-draft-${user.id}`);localStorage.removeItem(`pem-v2-progress-${user.id}`);localStorage.removeItem(`pem-v2-writing-${user.id}`);
 if(!user.legacyKey)return;
 localStorage.removeItem(`pem-progress-${user.legacyKey}`);localStorage.removeItem(`pem-legacy-imported-${user.id}-${user.legacyKey}`);
 for(const lesson of lessons)localStorage.removeItem(`pem-note-${user.legacyKey}-${lesson.id}`);
}
/** A conversa com a IA nunca fica para a próxima pessoa, mesmo quando a cópia dos estudos é mantida. */
export const apagarConversa=(user:Identity)=>sessionStorage.removeItem(chaveDaConversa(user.id));
export function baixarJson(nome:string,dados:unknown){
 const url=URL.createObjectURL(new Blob([JSON.stringify(dados,null,2)],{type:'application/json'}));
 const link=document.createElement('a');link.href=url;link.download=nome;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
