import {z} from 'zod';

export const body=z.discriminatedUnion('mode',[
 z.object({mode:z.literal('tutor'),question:z.string().trim().min(3).max(1500),history:z.array(z.object({role:z.enum(['user','assistant']),content:z.string().transform(text=>text.slice(0,4000))})).max(8).optional()}),
 z.object({mode:z.literal('plano'),goal:z.string().trim().min(2).max(200),date:z.string().refine(value=>{
  if(!value)return true;
  const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Recife'}).format(new Date());
  const date=new Date(value+'T00:00:00Z');
  return Number.isFinite(date.getTime())&&date.toISOString().slice(0,10)===value&&value>=today;
 },'Informe uma data de prova válida, a partir de hoje.').optional(),hours:z.coerce.number().min(1,'Informe as horas por semana (1 a 60).').max(60,'Informe as horas por semana (1 a 60).').optional(),weak:z.string().max(400).optional()}),
 z.object({mode:z.literal('questao'),topic:z.string().trim().min(2).max(200)}),
]);
