import {questions} from './content';

export const letra=(ordem:number[]|undefined,valor:number)=>String.fromCharCode(65+(ordem?ordem.indexOf(valor):valor));

const exatas = new Set(['MATEMÁTICA','FÍSICA','QUÍMICA','BIOLOGIA']);
export const provas = [
  questions.filter(q=>!exatas.has(q.subject)),
  questions.filter(q=>exatas.has(q.subject)),
];
export const minutos = [330,300];
export type Prova = {
  fim:number;
  encerrada:boolean;
  respostas:Record<string,number>;
  redacao:string;
  indice:number;
};

export function lerSimulado(value:unknown):Record<string,Prova>{
  const resultado:Record<string,Prova>={};
  if(!value||typeof value!=='object')return resultado;
  for(const [dia,banco] of provas.entries()){
    const prova=(value as Record<string,Prova>)[dia];
    if(!prova||!Number.isSafeInteger(prova.fim)||prova.fim<=0)continue;
    const respostas:Record<string,number>={};
    for(const q of banco){
      const resposta=prova.respostas?.[q.id];
      if(Number.isInteger(resposta)&&resposta>=0&&resposta<q.options.length)respostas[q.id]=resposta;
    }
    resultado[dia]={
      fim:prova.fim,encerrada:prova.encerrada===true,respostas,
      redacao:dia===0&&typeof prova.redacao==='string'?prova.redacao.slice(0,15000):'',
      indice:Number.isInteger(prova.indice)&&prova.indice>=0&&prova.indice<banco.length?prova.indice:0,
    };
  }
  return resultado;
}
