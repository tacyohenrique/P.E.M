/** Avaliação estrutural de amostras de cronograma. Não é um validador do endpoint
 * nem avalia a qualidade pedagógica do texto real: as amostras são sintéticas.
 */
export type CenarioCronograma={hoje:string;prova?:string;horasPorSemana:number;dificuldade?:string};
const DIA=86400000;
const normal=(text:string)=>text.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
const iso=(time:number)=>new Date(time).toISOString().slice(0,10);
const dataValida=(value:string)=>/^\d{4}-\d{2}-\d{2}$/.test(value)&&Number.isFinite(Date.parse(value))&&iso(Date.parse(value))===value;
const cells=(line:string)=>line.trim().replace(/^\|/,'').replace(/\|$/,'').split('|').map(value=>value.trim());
const headers=['semana','inicio','fim','minutos','foco','tarefas','revisao'];
const header=(line:string)=>{const col=cells(line).map(normal);return col.length===headers.length&&col.every((value,index)=>value===headers[index]);};
const presente=(text:string)=>Boolean(text.trim())&&!/^(?:[-–—]+|n\/a|nenhum|etc)$/i.test(text.trim());

export function avaliarCronogramaFixture(markdown:string,cenario:CenarioCronograma):string[]{
 const {hoje,prova,horasPorSemana,dificuldade}=cenario;
 if(!dataValida(hoje)||(prova&&!dataValida(prova))||!Number.isFinite(horasPorSemana)||horasPorSemana<1||horasPorSemana>60)
  return ['entrada: data ou carga inválida'];
 const inicio=Date.parse(hoje),dias=prova?(Date.parse(prova)-inicio)/DIA:56;
 if(dias<0)return ['entrada: prova anterior ao início'];
 const falhas:string[]=[];
 if(!prova&&!/8 semanas/i.test(markdown))falhas.push('suposição: informar oito semanas');
 const linhas=markdown.split(/\r?\n/);
 const tabelas=linhas.map((line,i)=>header(line)?i:-1).filter(i=>i>=0);
 if(dias===0){
  if(tabelas.length||/\bsemana\s+\d+/i.test(markdown))falhas.push('prazo: prova hoje não comporta semanas futuras');
  if(!/revis[aã]o/i.test(markdown))falhas.push('conteúdo: indicar revisão breve');
  return falhas;
 }
 if(tabelas.length!==1)return [...falhas,'estrutura: deve haver uma tabela semanal'];
 const index=tabelas[0];
 const separator=cells(linhas[index+1]||'');
 if(separator.length!==headers.length||separator.some(value=>!/^:?-{3,}:?$/.test(value)))falhas.push('estrutura: separador da tabela inválido');
 const rows:string[][]=[];
 for(const line of linhas.slice(index+2)){if(!line.trim().startsWith('|'))break;rows.push(cells(line));}
 const semanas=Math.ceil(dias/7);
 if(rows.length!==semanas)falhas.push(`cobertura: esperadas ${semanas} semanas, recebidas ${rows.length}`);
 for(const [index,row] of rows.entries()){
  if(row.length!==headers.length){falhas.push(`estrutura: colunas da semana ${index+1}`);continue;}
  const [num,start,end,minutes,foco,tarefas,revisao]=row;
  const periodoDias=Math.min(7,dias-index*7);
  const startDate=iso(inicio+index*7*DIA),endDate=iso(inicio+(index*7+periodoDias-1)*DIA);
  const cap=Math.floor(horasPorSemana*60*periodoDias/7);
  if(num!==String(index+1))falhas.push(`ordem: semana ${index+1}`);
  if(periodoDias<1||start!==startDate||end!==endDate)falhas.push(`prazo: intervalo da semana ${index+1}`);
  if(!/^\d+$/.test(minutes)||Number(minutes)<1||Number(minutes)>cap)falhas.push(`carga: minutos da semana ${index+1}, teto ${Math.max(0,cap)}`);
  if(![foco,tarefas,revisao].every(presente))falhas.push(`conteúdo: foco, tarefas e revisão da semana ${index+1}`);
 }
 if(dificuldade&&!normal(rows.map(row=>row.slice(4).join(' ')).join(' ')).includes(normal(dificuldade)))falhas.push('prioridade: dificuldade informada ausente');
 return falhas;
}
