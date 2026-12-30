'use client';
import {emptySearch} from '@/lib/search';
import {useRef,useState} from 'react';
import {Input} from '@/components/ui/input';
import Link from 'next/link';
import {Sparkles,ArrowRight,LockKeyhole} from 'lucide-react';
import {aulas,filtrosAulas,filtrarAulas} from '@/lib/aulas';

export function Aulas({base,locked=false}:{base:string;locked?:boolean}){
 const [current,setCurrent]=useState(aulas[0].id),[filter,setFilter]=useState(''),[search,setSearch]=useState('');
 const detail=useRef<HTMLElement>(null);
 const list=filtrarAulas(filter,search);
 const aula=list.find(a=>a.id===current)||list[0];
 function select(id:string){
  setCurrent(id);
  requestAnimationFrame(()=>{
   detail.current?.focus({preventScroll:true});
   detail.current?.scrollIntoView({block:'start',behavior:'instant'});
  });
 }
 return <><header className="page-heading"><p className="eyebrow">MONITORES DA CASA</p><h1>Aulas dos monitores.</h1><p>{locked?'Veja a agenda das aulas e entre com sua conta de aluno para acessar os resumos.':'Escolha uma aula para consultar o resumo e tirar dúvidas sobre o tema.'}</p></header>
 {locked?<section className="paper"><h2><LockKeyhole size={20} aria-hidden/> Aulas para alunos</h2><p>A agenda está disponível para conhecer as aulas. Entre com sua conta de aluno para abrir uma aula.</p><Link className="primary-link" href="/">Entrar para acessar as aulas</Link></section>:aula&&<section ref={detail} tabIndex={-1} aria-label="Aula escolhida" className="call" style={{scrollMarginTop:80}}>
  <div className="call-top"><span>{aula.date}</span><small>{aula.subject} · {aula.exam} · {aula.duration}</small></div>
  <div className="call-info"><div>
   <h2>{aula.title}</h2>
   <p>{aula.monitor} · {aula.role}</p>
   <p>{aula.summary}</p>
   {aula.video?<a href={aula.video} target="_blank" rel="noopener noreferrer">Abrir vídeo ou chamada ↗</a>:<p className="muted">Este registro contém o resumo da aula.</p>}
   <Link className="primary-link" href={`${base}/tutor?assunto=${encodeURIComponent(aula.title)}`}>
    <Sparkles size={17}/> Tirar dúvida sobre esta aula com o Tutor IA
   </Link>
  </div></div>
 </section>}
 <div className="filters" style={{marginTop:28}}>{filtrosAulas.map(f=><button key={f||'todas'} className={`chip ${filter===f?'on':''}`} aria-pressed={filter===f} onClick={()=>setFilter(f)}>{f||'Todas'}</button>)}</div>
 <Input aria-label="Buscar videoaula" placeholder="Buscar aula, matéria ou monitor…" value={search} onChange={e=>setSearch(e.target.value)}/>
 {!list.length&&<p role="status" className="muted">{emptySearch}</p>}
 <div className="call-list">{list.map(a=>{
  const card=<>{a.image&&a.imageAuthorized===true?<img src={a.image} alt=""/>:<div className="call-ph" aria-hidden>{a.monitor.split(' ').map(w=>w[0]).join('').slice(0,2)}</div>}<div><small>{a.exam} · {a.subject} · {a.date}</small><h3>{a.title}</h3><p>{a.monitor}{locked?' · Entrar para abrir':''}</p></div><ArrowRight size={20} aria-hidden/></>;
  return locked
   ?<Link key={a.id} className="call-card" href="/" aria-label={`Entrar para abrir ${a.title}`}>{card}</Link>
   :<button key={a.id} className={`call-card ${a.id===aula?.id?'on':''}`} aria-pressed={a.id===aula?.id} onClick={()=>select(a.id)}>{card}</button>;
 })}</div></>;
}
