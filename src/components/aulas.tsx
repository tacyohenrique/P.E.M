'use client';
import {emptySearch,matchesSearch} from '@/lib/search';
import {useState} from 'react';
import {Input} from '@/components/ui/input';
import Link from 'next/link';
import {Sparkles,ArrowRight} from 'lucide-react';
import {aulas} from '@/lib/aulas';
export function Aulas({base,locked=false}:{base:string;locked?:boolean}){
 const [current,setCurrent]=useState(aulas[0].id),[filter,setFilter]=useState(''),[search,setSearch]=useState('');
 const aula=aulas.find(a=>a.id===current)||aulas[0];
 const others=aulas.filter(a=>a.id!==aula.id).slice(0,3);
 const list=aulas.filter(a=>(!filter||a.exam===filter)&&matchesSearch(search,a.title,a.subject,a.monitor,a.exam));
 return <><header className="page-heading"><p className="eyebrow">MONITORES DA CASA</p><h1>Aulas dos monitores.</h1><p>Escolha uma aula para consultar o resumo e tirar dúvidas sobre o tema.</p></header>
 <section className="call">
  <div className="call-top"><span>{aula.date}</span><small>{aula.subject} · {aula.exam} · {aula.duration}</small></div>
  <div className="call-info"><div>
   <h2>{aula.title}</h2>
   <p>{aula.monitor} · {aula.role}</p>
   <p>{aula.summary}</p>
   {aula.video ? (locked ? <Link href="/">Entrar para acessar a gravação ou chamada</Link> :
    <a href={aula.video} target="_blank" rel="noopener noreferrer">Abrir vídeo ou chamada ↗</a>) :
    <p className="muted">Este registro contém o resumo da aula.</p>}
   <Link className="primary-link" href={`${base}/tutor?assunto=${encodeURIComponent(aula.title)}`}>
    <Sparkles size={17}/> Tirar dúvida sobre esta aula com o Tutor IA
   </Link>
  </div></div>
 </section>
 <div className="filters" style={{marginTop:28}}>{['',...new Set(aulas.map(a=>a.exam))].map(f=><button key={f||'todas'} className={`chip ${filter===f?'on':''}`} onClick={()=>setFilter(f)}>{f||'Todas'}</button>)}</div>
 <Input aria-label="Buscar videoaula" placeholder="Buscar aula, matéria ou monitor…" value={search} onChange={e=>setSearch(e.target.value)}/>
 {!list.length&&<p role="status" className="muted">{emptySearch}</p>}
 <div className="call-list">{list.map(a=><button key={a.id} className={`call-card ${a.id===aula.id?'on':''}`} onClick={()=>{setCurrent(a.id);window.scrollTo({top:0,behavior:'smooth'});}}>{a.image?<img src={a.image} alt=""/>:<div className="call-ph">{a.monitor.split(' ').map(w=>w[0]).join('').slice(0,2)}</div>}<div><small>{a.exam} · {a.subject}</small><h3>{a.title}</h3><p>{a.monitor}</p></div><ArrowRight size={20} aria-hidden/></button>)}</div></>;
}
