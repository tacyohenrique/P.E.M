'use client';
import {useEffect,useState} from 'react';
import {daysUntil} from '@/lib/progress';
import {INEP} from '@/lib/content';
import {result,examDays} from '@/lib/enem-calendar';

const fmt=(date:string)=>new Date(date+'T12:00:00Z').toLocaleDateString('pt-BR',{timeZone:'America/Sao_Paulo',day:'numeric',month:'long'});

export function Countdown(){
 const [now,setNow]=useState<Date>();
 useEffect(()=>{
  const tick=()=>setNow(new Date());
  tick();
  const id=setInterval(tick,60000);
  return()=>clearInterval(id);
 },[]);
 const remaining=now?daysUntil(result.date,now):null;
 const next=now&&examDays.find(day=>daysUntil(day,now)>0);
 return <section className="countdown" aria-label="Contagem para o ENEM 2027">
  <div><span className="eyebrow">RUMO AO ENEM 2027</span><h2>Um dia de cada vez.</h2>
   <a href={INEP} target="_blank" rel="noopener noreferrer">Cronograma oficial · fonte: Inep ↗</a>
  </div>
  <div className="count-item" role="status">
   {remaining===0?<a href={result.url} target="_blank" rel="noopener noreferrer">Resultado disponível · {result.label} ↗</a>:
    <><strong>{remaining??'—'}</strong><span>{remaining===1?'dia':'dias'} para o resultado<br/><b>do {result.label} · {fmt(result.date)}</b></span></>}
  </div>
  <div className="count-item">
   <strong style={{fontSize:28}}>{next&&now?daysUntil(next,now):'2027'}</strong>
   <span>{next?'dias até a próxima prova':'Provas do ENEM 2027'}<br/><b>{examDays.length?examDays.map(fmt).join(' e '):'Data ainda não divulgada pelo Inep'}</b></span>
  </div>
  <small>Horário de Brasília. As datas do ENEM 2027 entram aqui assim que o Inep publicar o edital.</small>
 </section>;
}
