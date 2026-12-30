'use client';
import {useEffect,useRef,useState} from 'react';
import Link from 'next/link';
import {useSearchParams} from 'next/navigation';
import {Button} from '@/components/ui/button';
import {Textarea} from '@/components/ui/textarea';
import {EstadoTutor} from './ia-estado';
import {Input} from '@/components/ui/input';
import {MessageResponse} from '@/components/ai-elements/message';
import {lessons} from '@/lib/content';
import {perguntaParaAula} from '@/lib/aulas';
import type {Identity} from '@/lib/identity';
import {hojeEmBrasilia} from '@/lib/progress';
import {chaveDaConversa,lerConversa,type Msg} from '@/lib/conversa';
const modes=[['tutor','Tutor de dúvidas'],['plano','Cronograma com IA'],['questao','Gerar questões']] as const;
type Answer={text:string;sources?:Msg['sources'];semMaterial?:boolean};
async function ask(payload:Record<string,unknown>,signal:AbortSignal):Promise<Answer>{
 const r=await fetch('/api/ia',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),signal});
 const data=await r.json().catch(()=>({}));if(!r.ok)throw Error(data.error||'A IA não respondeu. Tente de novo.');return data;
}
export function Tutor({user,iaDisponivel,visitanteIa=false}:{user:Identity;iaDisponivel:boolean;visitanteIa?:boolean}){
 const key=chaveDaConversa(user.id);
 const assunto=useSearchParams().get('assunto');
 const perguntaDaAula=perguntaParaAula(assunto);
 const [mode,setMode]=useState<(typeof modes)[number][0]>('tutor');
 const [text,setText]=useState(perguntaDaAula),[busy,setBusy]=useState(false),[error,setError]=useState(''),[messages,setMessages]=useState<Msg[]>([]);
 const [goal,setGoal]=useState('ENEM 2027'),[date,setDate]=useState(''),[hours,setHours]=useState('10'),[weak,setWeak]=useState(''),[plan,setPlan]=useState('');
 const [topic,setTopic]=useState(''),[quiz,setQuiz]=useState('');
 const request=useRef<AbortController|null>(null),again=useRef<(()=>void)|null>(null);
 // A conversa fica só nesta aba: some quando ela fecha ou quando a pessoa sai da conta.
 useEffect(()=>{setMessages(lerConversa(sessionStorage.getItem(key)));return()=>request.current?.abort();},[key]);
 useEffect(()=>{if(perguntaDaAula){setMode('tutor');setText(perguntaDaAula);}},[perguntaDaAula]);
 function keep(next:Msg[]){setMessages(next);try{sessionStorage.setItem(key,JSON.stringify(next.slice(-40)));}catch{/* sem espaço: a conversa continua na tela */}}
 async function run(work:(signal:AbortSignal)=>Promise<void>){
  if(!iaDisponivel||request.current)return;const controller=new AbortController();request.current=controller;again.current=()=>void run(work);setBusy(true);setError('');
  try{await work(controller.signal);again.current=null;}
  catch(e){if(controller.signal.aborted)setError('Pedido cancelado.');else setError(e instanceof TypeError?'Sem conexão com a internet. Confira a rede e tente de novo.':e instanceof Error?e.message:'Tente de novo.');}
  finally{request.current=null;setBusy(false);}
 }
 function answer(list:Msg[]){keep(list);const question=list[list.length-1].text;void run(async signal=>{
  const data=await ask({mode:'tutor',audience:user.kind==='demo'?'public':'student',question,history:list.slice(0,-1).slice(-6).map(m=>({role:m.role,content:m.text}))},signal);
  keep([...list,{role:'assistant',text:data.text,sources:data.sources,semMaterial:data.semMaterial}]);
 });}
 function send(e:React.FormEvent){e.preventDefault();const question=text.trim();if(!question||busy)return;setText('');answer([...messages.filter((m,i)=>i<messages.length-1||m.role==='assistant'),{role:'user',text:question}]);}
 const waiting=messages.at(-1)?.role==='user'&&!busy;
 const retry=mode==='tutor'?waiting?()=>answer(messages):null:again.current;
 const progress=(label:string)=>busy&&<div className="ia-espera"><p className="muted">{label}</p><Button type="button" variant="outline" onClick={()=>request.current?.abort()}>Cancelar</Button></div>;
 const visitante=user.kind==='demo'&&iaDisponivel&&visitanteIa;
 if(!visitante&&user.kind!=='turma'&&!(user.kind==='student'&&user.role==='student'))return <section className="paper">
  <h1>IA Monarcas para alunos</h1>
  <EstadoTutor iaDisponivel={iaDisponivel}/><p>Visitantes não chamam o provedor. Cada conta de aluno tem 25 pedidos a cada 10 minutos.</p>
  <p>Em uma conta de aluno, quando usar o tutor, sua pergunta vai para a Groq. Não escreva nome, telefone nem outro dado pessoal.</p>
  <Link href="/">Entrar para estudar</Link> · <Link href="/privacidade">Ler sobre privacidade</Link>
 </section>;
 if(!iaDisponivel)return <section className="paper">
  <h1>IA Monarcas em preparação</h1><EstadoTutor iaDisponivel={false}/><p>As aulas e questões continuam disponíveis.</p>
  <Link href="/estudar/aulas">Explorar aulas</Link> · <Link href="/estudar/questoes">Treinar questões</Link> · <Link href="/privacidade">Ler sobre privacidade</Link>
 </section>;
 return <><header className="page-heading"><p className="eyebrow">IA MONARCAS</p><h1>Quando o monitor não<br/>está, a IA ensina.</h1><p>Quando disponível, ajuda com dúvidas, cronogramas e questões usando as {lessons.length} aulas{visitante?' públicas':' e materiais explicitamente autorizados'}.</p>{visitante&&<EstadoTutor iaDisponivel={iaDisponivel} visitanteIa={visitanteIa}/>}</header><div className="metodo">{[["01 DIAGNOSTICAR","Entende onde você travou."],["02 EXPLICAR","Explica como colega, com exemplo."],["03 PRATICAR","Devolve uma questão pra você tentar."],["04 REVISAR","Diz o que revisar em 1, 7 e 30 dias."]].map(([t,d])=><div key={t}><b>{t}</b><p>{d}</p></div>)}</div>
 <div className="tabs" role="tablist" aria-label="Modo da IA" style={{marginBottom:20}}>{modes.map(([id,label])=><Button key={id} type="button" role="tab" aria-selected={mode===id} disabled={busy&&mode!==id} variant={mode===id?'default':'ghost'} onClick={()=>{setMode(id);setError('');again.current=null;}}>{label}</Button>)}</div>
 <div className="tutor-layout"><div className="chat-panel">
 {mode==='tutor'&&<><div className="chat-messages" role="log" aria-label="Conversa com a IA" aria-busy={busy}>{!messages.length&&<div className="empty"><span className="seal">✦</span><h2>Qual parte ficou confusa?</h2><p>Conte o que você já tentou. Uma pergunta específica ajuda a construir uma explicação melhor.</p><div className="suggestions">{['Por que a energia diminui na cadeia alimentar?','Me explica juros compostos com um exemplo','O que é ironia e como cai no SAEPE?','Qual a diferença entre chave primária e estrangeira?'].map(t=><button key={t} type="button" onClick={()=>setText(t)}>{t}</button>)}</div></div>}{messages.map((m,i)=><article key={i} className={`chat-message ${m.role}`}><p className="eyebrow">{m.role==='user'?'Você':'Tutor P.E.M'}</p><MessageResponse>{m.text}</MessageResponse>{m.sources?.map(s=><p className="source" key={s.number}>[{s.number}] {s.title}</p>)}</article>)}{progress('Preparando explicação…')}</div><form onSubmit={send}><Textarea aria-label="Sua dúvida" value={text} onChange={e=>setText(e.target.value)} maxLength={1500} placeholder="Escreva sua dúvida…"/><Button disabled={busy||!text.trim()}>{busy?'Pensando…':'Enviar pergunta'}</Button></form>{messages.length>0&&!busy&&<button type="button" className="text-link" onClick={()=>{keep([]);setError('');}}>Começar outra conversa</button>}</>}
 {mode==='plano'&&<><form onSubmit={e=>{e.preventDefault();void run(async signal=>{setPlan('');setPlan((await ask({mode:'plano',audience:user.kind==='demo'?'public':'student',goal,date,hours,weak},signal)).text);});}} className="plan-form" style={{display:'grid',gap:10}}><label>Objetivo (ENEM, SAEPE, CAED, nome do concurso…)<Input value={goal} onChange={e=>setGoal(e.target.value)} maxLength={200} placeholder="Ex.: Concurso Banco do Brasil – Escriturário"/></label><div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:10}}><label>Data da prova<Input type="date" min={hojeEmBrasilia()} value={date} onChange={e=>setDate(e.target.value)}/></label><label>Horas por semana<Input type="number" required min={1} max={60} value={hours} onChange={e=>setHours(e.target.value)}/></label></div><label>Onde você sente mais dificuldade?<Input value={weak} onChange={e=>setWeak(e.target.value)} maxLength={400} placeholder="Ex.: geometria, interpretação de texto"/></label><div className="suggestions">{['ENEM 2027','SAEPE 3º ano','CAED – Desenvolvimento de Sistemas','Concurso IFPE – Técnico de TI'].map(g=><button type="button" key={g} onClick={()=>setGoal(g)}>{g}</button>)}</div><Button disabled={busy||!goal.trim()}>{busy?'Montando cronograma…':'Gerar meu cronograma'}</Button></form><div role="log" aria-label="Cronograma" aria-busy={busy}>{progress('Montando seu cronograma…')}{plan&&<article className="chat-message assistant" style={{marginTop:20}}><p className="eyebrow">Seu plano · {goal}</p><MessageResponse>{plan}</MessageResponse></article>}</div></>}
 {mode==='questao'&&<><form onSubmit={e=>{e.preventDefault();void run(async signal=>{setQuiz('');setQuiz((await ask({mode:'questao',audience:user.kind==='demo'?'public':'student',topic},signal)).text);});}} style={{display:'grid',gap:10}}><label>Tema<Input value={topic} onChange={e=>setTopic(e.target.value)} maxLength={200} placeholder="Ex.: porcentagem, gêneros textuais, SQL JOIN"/></label><div className="suggestions">{['Porcentagem e juros','Inferência em tirinhas','Lógica de programação','Revolução Russa'].map(g=><button type="button" key={g} onClick={()=>setTopic(g)}>{g}</button>)}</div><Button disabled={busy||topic.trim().length<2}>{busy?'Criando questões…':'Gerar 3 questões'}</Button></form><div role="log" aria-label="Questões" aria-busy={busy}>{progress('Criando suas questões…')}{quiz&&<article className="chat-message assistant" style={{marginTop:20}}><p className="eyebrow">Treino · {topic}</p><MessageResponse>{quiz}</MessageResponse></article>}</div></>}
 <p role="status" className="status">{error}</p>{!busy&&retry&&<Button type="button" variant="outline" onClick={()=>retry()}>Tentar de novo</Button>}</div>
 <aside className="paper"><h2>Antes de perguntar</h2><p>Sua pergunta vai para a Groq, um serviço de fora do P.E.M. Não escreva nome, telefone nem outro dado pessoal. <Link className="text-link" href="/privacidade">Ler sobre privacidade</Link></p><h2>Como usar bem</h2><p>Peça uma explicação, um exemplo ou uma pista antes de pedir a resposta inteira.</p><p>A IA busca nas {lessons.length} aulas{visitante?' públicas':' e nos materiais explicitamente autorizados'} e mostra só as fontes confirmadas que usou.</p><p>No cronograma, confira sempre o conteúdo programático no edital oficial do concurso.</p><p className="small muted">IA via Groq, quando habilitada. Limite de 25 pedidos a cada 10 minutos por {visitante?'perfil do navegador':'conta de aluno'}.</p></aside></div></>;
}
