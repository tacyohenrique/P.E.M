import {z} from 'zod';
import {hojeEmBrasilia} from './progress';
export type Fala={role:'user'|'assistant';content:string};
/** O histórico é só contexto: o que passa do tamanho é cortado, nunca motivo para recusar a pergunta. */
export function cortarHistorico(value:unknown):Fala[]{
 if(!Array.isArray(value))return [];
 return value.filter((m):m is Fala=>(m?.role==='user'||m?.role==='assistant')&&typeof m.content==='string'&&m.content.trim()!=='')
  .slice(-6).map(m=>({role:m.role,content:m.content.length>1500?`${m.content.slice(0,1500)}…`:m.content}));
}
const texto=(min:number,max:number,curto:string,longo:string)=>z.string(curto).trim().min(min,curto).max(max,longo);
const HORAS='Preencha as horas por semana com um número de 1 a 60.',DATA='Confira a data da prova.';
const audience=z.enum(['public','student']).optional();
const pedido=z.discriminatedUnion('mode',[
 z.object({mode:z.literal('tutor'),audience,question:texto(3,1500,'Escreva sua dúvida com pelo menos 3 letras.','A pergunta passou de 1.500 letras. Divida em partes.'),history:z.unknown().transform(cortarHistorico)}),
 z.object({mode:z.literal('plano'),audience,goal:texto(2,200,'Escreva o objetivo do cronograma.','O objetivo passou de 200 letras.'),
  date:z.string(DATA).refine(d=>d===''||(/^\d{4}-\d{2}-\d{2}$/.test(d)&&!Number.isNaN(Date.parse(d))&&new Date(d).toISOString().slice(0,10)===d),DATA).refine(d=>d===''||d>=hojeEmBrasilia(),'A data da prova já passou. Escolha uma data de hoje em diante.').optional(),
  hours:z.union([z.string(),z.number()],HORAS).refine(h=>String(h).trim()!==''&&Number(h)>=1&&Number(h)<=60,HORAS).transform(Number),
  weak:texto(0,400,'Confira o campo de dificuldades.','O campo de dificuldades passou de 400 letras.').optional()}),
 z.object({mode:z.literal('questao'),audience,topic:texto(2,200,'Escreva o tema das questões.','O tema passou de 200 letras.')}),
]);
export type Pedido=z.infer<typeof pedido>;
export function lerPedido(value:unknown):{pedido:Pedido}|{erro:string}{
 const result=pedido.safeParse(value);if(result.success)return {pedido:result.data};
 const issue=result.error.issues[0];return {erro:issue.path[0]==='mode'||!issue.path.length?'Escolha tutor, cronograma ou questões.':issue.message};
}

/** Prazo calculado no servidor pelo calendário de Brasília, sem depender da interpretação do modelo. */
export function contextoPrazo(data:string|undefined,hoje=hojeEmBrasilia()){
 if(!data)return 'Data da prova: não informada (assuma 8 semanas; deixe esta suposição explícita).';
 const dias=Math.max(0,Math.round((Date.parse(data)-Date.parse(hoje))/86400000));
 const semanas=Math.ceil(dias/7);
 const janela=dias===0?'A prova é hoje: sugira apenas revisão breve antes da prova, sem criar semanas futuras.':
  `Prazo disponível: ${dias} dia(s) até a prova, distribuído em ${semanas} semana(s) (a última pode ser parcial).`;
 return `Hoje (calendário de Brasília): ${hoje}\nData da prova: ${data}\n${janela}\nO cronograma deve terminar até a data da prova. Não inclua tarefas posteriores; em prazos longos, agrupe semanas consecutivas deixando claros seus intervalos.`;
}
