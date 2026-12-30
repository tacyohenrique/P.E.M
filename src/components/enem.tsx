'use client';
import {useLayoutEffect,useRef,useState} from 'react';
import {matchesSearch,emptySearch} from '@/lib/search';
import {Button} from '@/components/ui/button';
import {Input} from '@/components/ui/input';
import {enem,subjectName,type Question} from '@/lib/content';
import type {Progress} from '@/lib/progress';
import {Countdown} from './countdown';
import {Simulado} from './simulado';
import {Training} from './training';
const bank:Question[]=enem.questions.map(q=>({id:`enem-${q.subject}-${q.number}`,title:q.subject,...q,source:`${q.exam} · caderno da turma, p. ${q.page}, nº ${q.number}`}));
export function Enem({progress,update}:{progress:Progress;update:(p:Progress)=>void}){const [tab,setTab]=useState('roteiro'),[search,setSearch]=useState(''),[subject,setSubject]=useState(''),[video,setVideo]=useState('');const anchor=useRef<{url:string;top:number}|null>(null);
 const jump=useRef<{button:HTMLButtonElement;restore?:number}|null>(null);
 useLayoutEffect(()=>{
  const next=jump.current;if(!next)return;jump.current=null;
  if(next.restore!==undefined){
   next.button.focus({preventScroll:true});
   window.scrollBy({top:next.button.getBoundingClientRect().top-next.restore,behavior:'instant'});
  }else{
   next.button.closest('article')?.querySelector('.video-player')?.scrollIntoView({block:'center',behavior:'instant'});
  }
 },[video]);
 function changeVideo(url:string,button:HTMLButtonElement){
  if(video===url){
   jump.current={button,restore:anchor.current?.url===url?anchor.current.top:button.getBoundingClientRect().top};
   anchor.current=null;setVideo('');
  }else{
   anchor.current={url,top:button.getBoundingClientRect().top};
   jump.current={button};setVideo(url);
  }
 }
 function clearVideo(){jump.current=null;anchor.current=null;setVideo('');}
 const videos=enem.videos.filter(v=>(!subject||v.subject===subject)&&matchesSearch(search,v.title,v.subject,v.author));return <><header className="page-heading"><p className="eyebrow">SUA ROTA ATÉ A PROVA</p><h1>Ainda dá para dar<br/>o próximo passo.</h1><p>Você não precisa saber tudo para começar. Encontre a base que falta, pratique e volte aos erros.</p></header><Countdown/><nav className="tabs" aria-label="Seções do ENEM">{[['roteiro','Roteiro de estudo'],['videos','Videoaulas'],['questoes','Questões ENEM'],['simulado','Simulado']].map(([id,label])=><Button key={id} variant={tab===id?'default':'ghost'} onClick={()=>{if(id!==tab)clearVideo();setTab(id);}}>{label}</Button>)}</nav>{tab==='roteiro'&&<><div className="study-cycle"><h2>Seu ciclo de hoje · 40 minutos</h2><p><b>5 min</b> para escolher uma dúvida → <b>15 min</b> para estudar → <b>15 min</b> para praticar → <b>5 min</b> para anotar o que revisar.</p></div><div className="roadmap">{enem.units.map((u,i)=><article key={u.title}><span className="step-number">{String(i+1).padStart(2,'0')}</span><div><p className="eyebrow">{subjectName(u.area)}</p><h2>{u.title}</h2><p>{u.body}</p><details><summary>Exemplo e próximo passo</summary><p>{u.example}</p><p><strong>Agora você:</strong> {u.task}</p></details><label className="checkline"><input type="checkbox" checked={!!progress.read[`enem-${i}`]} onChange={e=>update({...progress,read:{...progress.read,[`enem-${i}`]:e.target.checked}})}/> Etapa revisada</label></div></article>)}</div><section className="paper"><h2>Como escolher prioridades</h2><p>Os mapas recebidos ajudam a organizar a sequência. Combine essa orientação com seus erros e com o tempo disponível. Incidência passada não prevê o que cairá na próxima prova.</p>{enem.priorities.map(([s,t])=><p key={s}><strong>{s}:</strong> {t}</p>)}<a className="text-link" href="https://www.gov.br/inep/pt-br/areas-de-atuacao/avaliacao-e-exames-educacionais/enem/provas-e-gabaritos" target="_blank" rel="noopener noreferrer">Provas e gabaritos oficiais ↗</a></section></>}{tab==='videos'&&<><div className="filters"><Input aria-label="Buscar videoaula" placeholder="Buscar videoaula…" value={search} onChange={e=>{clearVideo();setSearch(e.target.value);}}/><select aria-label="Área das videoaulas" value={subject} onChange={e=>{clearVideo();setSubject(e.target.value);}}><option value="">Todas as áreas</option>{[...new Set(enem.videos.map(v=>v.subject))].map(s=><option key={s}>{s}</option>)}</select></div>{!videos.length&&<p role="status" className="muted">{emptySearch}</p>}<div className="video-grid">{videos.map((v,i)=><article key={v.url}><div className="video-cover"><span>{String(i+1).padStart(2,'0')}</span><Button variant="outline" aria-expanded={video===v.url} onClick={e=>changeVideo(v.url,e.currentTarget)}>{video===v.url?'Fechar vídeo':'▶ Assistir'}</Button></div><p className="eyebrow">{subjectName(v.subject)}</p><h2>{v.title}</h2><p className="muted small">{v.author}</p>{video===v.url&&<div className="video-player" role="region" aria-label={`Reprodutor: ${v.title}`} style={{scrollMarginTop:80}}><p><strong>{v.title}</strong><br/><span className="muted">{v.author}</span></p><iframe src={`https://www.youtube-nocookie.com/embed/${new URL(v.url).searchParams.get('v')}`} title={`${v.title} — ${v.author}`} allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen referrerPolicy="strict-origin-when-cross-origin"/></div>}<a href={v.url} target="_blank" rel="noopener noreferrer">Abrir no YouTube ↗</a></article>)}</div><p className="source">Links preservados do Mapa de Progresso Competitivo. O conteúdo pertence aos respectivos autores.</p></>}{tab==='simulado'&&<Simulado progress={progress} update={update}/>}{tab==='questoes'&&<><p className="muted">Seleção conferida do caderno de 1.000 questões. A correção explica o caminho da resposta.</p><Training progress={progress} update={update} bank={bank}/></>}</>;}
