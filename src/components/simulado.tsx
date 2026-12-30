'use client';
import {useEffect,useState} from 'react';
import {subjectName} from '@/lib/content';
import {letra,minutos,provas,type Prova} from '@/lib/simulado';
import type {Progress} from '@/lib/progress';
import {Button} from './ui/button';

export function Simulado({progress,update}:{progress:Progress;update:(p:Progress)=>void}){
  const [dia,setDia]=useState(0);
  const [agora,setAgora]=useState(Date.now);
  const [confirmar,setConfirmar]=useState(false);
  const prova=progress.simulado?.[dia];
  const banco=provas[dia];
  const salvar=(nova:Prova)=>update({...progress,simulado:{...progress.simulado,[dia]:nova}});
  useEffect(()=>{
    const timer=setInterval(()=>setAgora(Date.now()),1000);
    return ()=>clearInterval(timer);
  },[]);
  const restante=prova?Math.max(0,Math.ceil((prova.fim-agora)/1000)):0;
  const encerrada=prova?.encerrada||restante===0;
  function marcar(mudanca:Partial<Prova>){
    if(!prova||prova.encerrada||Date.now()>=prova.fim)return;
    salvar({...prova,...mudanca});
  }
  const q=banco[prova?.indice??0];
  const acertos=banco.filter(item=>prova?.respostas[item.id]===item.answer).length;
  const [exportando,setExportando]=useState(false);
  const [erro,setErro]=useState('');
  async function baixar(){
    if(!prova)return;
    setExportando(true);
    setErro('');
    try{
      const {relatorioSimulado}=await import('@/lib/relatorio-simulado');
      const arquivo=await relatorioSimulado(dia,prova);
      const link=document.createElement('a');
      link.href=URL.createObjectURL(arquivo);
      link.download='simulado-dia-'+(dia+1)+'.pdf';
      link.click();
      setTimeout(()=>URL.revokeObjectURL(link.href),60000);
    }catch{
      setErro('Não foi possível gerar o PDF. Tente novamente.');
    }finally{
      setExportando(false);
    }
  }
  return <section className="paper">
    <h2>Simulado reduzido</h2>
    <p>Questões autorais do portal. A redação fica disponível para revisão pessoal. O resultado mostra acertos, sem nota TRI.</p>
    <div className="controls">{provas.map((_,i)=><Button key={i} aria-pressed={dia===i}
      onClick={()=>{setDia(i);setConfirmar(false);setAgora(Date.now());}}>Dia {i+1}</Button>)}</div>
    <p>{dia===0?'Linguagens, Ciências Humanas e redação':'Matemática e Ciências da Natureza'} · {banco.length} questões · {minutos[dia]} minutos</p>
    {!prova?<Button onClick={()=>{
      const inicio=Date.now();
      setAgora(inicio);
      salvar({fim:inicio+minutos[dia]*60000,encerrada:false,respostas:{},redacao:'',indice:0});
    }}>Iniciar dia {dia+1}</Button>:encerrada?<section>
      <Button disabled={exportando} onClick={baixar}>{exportando?'Gerando PDF…':'Baixar relatório em PDF'}</Button>
      {erro&&<p role="alert">{erro}</p>}
      <h3>{acertos} de {banco.length} acertos</h3>
      <p>{prova.encerrada?'Prova entregue.':'Tempo esgotado.'} Revise os assuntos das questões erradas ou em branco.</p>
      {banco.map((item,i)=>{
        const resposta=prova.respostas[item.id];
        const certo=resposta===item.answer;
        return <details key={item.id} open={!certo}>
          <summary>{i+1}. {subjectName(item.subject)} · {certo?'Acerto':resposta===undefined?'Em branco':'Erro'}</summary>
          <p>{item.question}</p>
          <p>Sua resposta {resposta===undefined?'—':letra(item.order,resposta)} · Correta {letra(item.order,item.answer)}. {item.options[item.answer]}</p>
          <p>{item.feedback}</p>
          {!certo&&<p>Estude {subjectName(item.subject)} em Matérias e refaça a questão.</p>}
        </details>;
      })}
      {dia===0&&<><h3>Redação</h3><p style={{whiteSpace:'pre-wrap'}}>{prova.redacao||'Em branco'}</p></>}
    </section>:<>
      <p role="timer">Tempo restante {new Date(restante*1000).toISOString().slice(11,19)}</p>
      <h3>Cartão-resposta · {Object.keys(prova.respostas).length} de {banco.length}</h3>
      <div className="controls">{banco.map((item,i)=><Button key={item.id} variant="outline"
        aria-pressed={prova.indice===i} onClick={()=>marcar({indice:i})}>
        {i+1} · {prova.respostas[item.id]===undefined?'—':letra(item.order,prova.respostas[item.id])}
      </Button>)}</div>
      <fieldset className="question">
        <legend>Questão {prova.indice+1} · {subjectName(q.subject)}</legend>
        <p>{q.question}</p>
        {(q.order??q.options.map((_,i)=>i)).map(i=><label key={i} style={{display:'block',padding:'12px 0'}}>
          <input type="radio" name="resposta" checked={prova.respostas[q.id]===i}
            onChange={()=>marcar({respostas:{...prova.respostas,[q.id]:i}})}/> {letra(q.order,i)}. {q.options[i]}
        </label>)}
      </fieldset>
      <div className="controls">
        <Button disabled={!prova.indice} onClick={()=>marcar({indice:prova.indice-1})}>Anterior</Button>
        <Button disabled={prova.indice===banco.length-1} onClick={()=>marcar({indice:prova.indice+1})}>Próxima</Button>
      </div>
      {dia===0&&<label>Redação · Desafios para ampliar o acesso à educação no Brasil
        <textarea className="paper" rows={10} maxLength={15000} style={{width:'100%'}} value={prova.redacao}
          onChange={e=>marcar({redacao:e.target.value})}/>
      </label>}
      {confirmar?<div className="controls">
        <p>Depois da entrega, as respostas ficam bloqueadas.</p>
        <Button onClick={()=>{marcar({encerrada:true});setConfirmar(false);}}>Confirmar entrega</Button>
        <Button onClick={()=>setConfirmar(false)}>Voltar à prova</Button>
      </div>:<Button onClick={()=>setConfirmar(true)}>Entregar prova</Button>}
    </>}
  </section>;
}
