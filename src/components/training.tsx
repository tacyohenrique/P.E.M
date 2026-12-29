'use client';
import {cardKey,reviewDay,schedule} from '@/lib/flashcards';
import {useState} from 'react';
import {Button} from '@/components/ui/button';
import {questions,cards,subjectName,type Question} from '@/lib/content';
import type {Progress} from '@/lib/progress';
export function QuestionCard({question:q,selected,onAnswer,retry=false}:{question:Question;retry?:boolean;selected?:number;onAnswer:(n:number)=>void}){return <div className="question"><p className="source">{q.source}</p><h2>{q.question}</h2><div className="options">{(q.order ?? q.options.map((_,i)=>i)).map((i,position)=><button key={i} disabled={!retry&&selected!==undefined} className={selected!==undefined?(i===q.answer?'correct':i===selected?'wrong':''):''} onClick={()=>onAnswer(i)}><span>{String.fromCharCode(65+position)}</span>{q.options[i]}</button>)}</div>{selected!==undefined&&<div role="status" className="answer-feedback"><strong>{selected===q.answer?'Acertou.':'Vamos rever esse ponto.'}</strong><p>{q.feedback}</p></div>}</div>;}
export function Training({progress,update,bank=questions}:{progress:Progress;update:(p:Progress)=>void;bank?:Question[]}){
 const [subject,setSubject]=useState(''),[topic,setTopic]=useState(''),[index,setIndex]=useState(0),[errorsOnly,setErrors]=useState(false);
 const isPending=(q:Question)=>{
  const answer=progress.answers[q.id];
  return answer===undefined ? progress.pendingErrors?.[q.id]===true : answer!==q.answer;
 };
 const filtered=bank.filter(q=>(!subject||q.subject===subject)&&(!topic||q.title===topic)&&(!errorsOnly||isPending(q)));
 const position=Math.min(index,Math.max(0,filtered.length-1));
 const q=filtered[position];
 const answered=filtered.filter(item=>progress.answers[item.id]!==undefined);

 function resetSelection(){
  const count=answered.length;
  if(!count)return;
  const description=count===1?'1 resposta será apagada':`${count} respostas serão apagadas`;
  if(!window.confirm(`${description}. Os erros continuam no caderno até você acertar. Refazer seleção?`))return;
  const answers={...progress.answers};
  const pendingErrors={...progress.pendingErrors};
  for(const item of answered){
   if(isPending(item))pendingErrors[item.id]=true;
   delete answers[item.id];
  }
  update({...progress,answers,pendingErrors});
  setIndex(0);
 }

 function answer(value:number){
  const pendingErrors={...progress.pendingErrors};
  delete pendingErrors[q.id];
  update({...progress,pendingErrors,answers:{...progress.answers,[q.id]:value}});
  if(errorsOnly&&value===q.answer)setIndex(Math.min(position,Math.max(0,filtered.length-2)));
 }

 return <>
  <div className="filters">
   <select aria-label="Matéria das questões" value={subject} onChange={e=>{setSubject(e.target.value);setTopic('');setIndex(0);}}>
    <option value="">Todas as matérias</option>
    {[...new Set(bank.map(q=>q.subject))].map(s=><option key={s}>{s}</option>)}
   </select>
   <select aria-label="Assunto das questões" value={topic} onChange={e=>{setTopic(e.target.value);setIndex(0);}}>
    <option value="">Todos os assuntos</option>
    {[...new Set(bank.filter(q=>!subject||q.subject===subject).map(q=>q.title))].map(t=><option key={t}>{t}</option>)}
   </select>
   <Button variant={errorsOnly?'default':'outline'} aria-pressed={errorsOnly} onClick={()=>{setErrors(!errorsOnly);setIndex(0);}}>Caderno de erros</Button>
  </div>
  {q?<><p className="eyebrow">{subjectName(q.subject)} · Questão {position+1} de {filtered.length}</p>
   <QuestionCard question={q} selected={progress.answers[q.id]} onAnswer={answer} retry={errorsOnly}/>
   <div className="controls">
    <Button variant="outline" onClick={()=>setIndex(position-1)} disabled={position===0}>Anterior</Button>
    <Button onClick={()=>setIndex(position+1)} disabled={position>=filtered.length-1}>Próxima questão</Button>
    <Button variant="ghost" onClick={resetSelection} disabled={!answered.length}>Refazer seleção</Button>
   </div>
  </>:<div className="empty"><h2>{errorsOnly?'Nenhum erro registrado nessa seleção.':'Nenhuma questão encontrada.'}</h2><p>Escolha outra matéria ou volte ao treino completo.</p></div>}
 </>;
}
export function Flashcards({progress,update}:{progress:Progress;update:(p:Progress)=>void}){const [subject,setSubject]=useState(''),[index,setIndex]=useState(0),[flipped,setFlipped]=useState(false);const today=reviewDay();
 const due=(c:string[])=>(progress.reviews?.[cardKey(c)]?.due??Infinity)<=today;
 const filtered=cards.filter(c=>!subject||c[0]===subject).sort((a,b)=>Number(due(b))-Number(due(a)));
 const card=filtered[index%filtered.length];
 function mark(remembered:boolean){
  const key=cardKey(card);
  const review=schedule(progress.reviews?.[key],remembered,today);
  update({...progress,reviews:{...progress.reviews,[key]:review}});
  setIndex(due(card)?0:(index+1)%filtered.length);
  setFlipped(false);
 }
 return <><div className="filters"><select aria-label="Matéria dos flashcards" value={subject} onChange={e=>{setSubject(e.target.value);setIndex(0);setFlipped(false);}}><option value="">Todas as matérias</option>{[...new Set(cards.map(c=>c[0]))].map(s=><option key={s}>{s}</option>)}</select></div><p className="eyebrow">{subjectName(card[0])} · {index%filtered.length+1}/{filtered.length}</p><button className="flashcard" onClick={()=>setFlipped(!flipped)}><span>{flipped?'RESPOSTA':'TENTE LEMBRAR'}</span><h2>{flipped?card[2]:card[1]}</h2><small>{flipped?'Clique para voltar':'Pense antes de clicar para revelar'}</small></button><div className="controls"><Button variant="outline" onClick={()=>{setIndex(Math.max(0,index-1));setFlipped(false);}}>Anterior</Button><Button onClick={()=>setFlipped(!flipped)}>{flipped?'Ver pergunta':'Revelar resposta'}</Button><Button variant="outline" onClick={()=>{setIndex(index+1);setFlipped(false);}}>Próximo</Button></div>
 {flipped&&<div className="controls"><Button onClick={()=>mark(true)}>Lembrei</Button><Button variant="outline" onClick={()=>mark(false)}>Ainda não</Button></div>}
 </>;}
