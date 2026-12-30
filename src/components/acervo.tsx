'use client';
import {useEffect,useRef,useState} from 'react';
import Link from 'next/link';
import {FileText,Image as ImageIcon,Sparkles,ArrowUpRight} from 'lucide-react';
import {MessageResponse} from '@/components/ai-elements/message';
import acervo from '../../content/acervo.json';
import {DRIVE_FOLDERS,ORDER} from '@/lib/content';
const guiaProfessor='https://drive.google.com/file/d/18tlStdHZ4N-s8awoIT1GspRSZpE-ygVu/view';
function ButtonPrint(){
 return <button className="text-link plan-help" onClick={()=>window.print()}>Imprimir ou salvar em PDF</button>;
}
const pastas=[
 {id:'saepe',n:'01',title:'Estudos SAEPE',desc:'Português e Matemática: cronograma, materiais dos monitores e treino.',files:[['Matemática – revisão (monitoria)','pdf'],['Clarice Lispector e a mágica do teatro','pdf'],['Texto didático: Futebol 2026','pdf']]},
 {id:'caed',n:'02',title:'Estudos CAED',desc:'Base técnica de Desenvolvimento de Sistemas do 1º ao 3º ano: conteúdo programático com pesos e plano de estudo.',files:[]},
 {id:'enem',n:'03',title:'P.E.M · ENEM 2027 e Concursos',desc:'Para quem vai fazer o ENEM em 2027 (de novo ou pela primeira vez) e para quem quer concurso.',files:[['P.E.M – Guia para o Professor','pdf']]},
 {id:'acervo',n:'04',title:'Acervo da turma',desc:'Resumos visuais feitos pelos monitores.',files:[['História – Revolução Russa','img'],['Inglês – Reported speech','img'],['Inglês – Direct speech','img'],['Biologia – Mutações','img'],['Biologia – Mutações: causas','img']]},
] as const;
export function Acervo({base,initial}:{base:string;initial?:string}){
 const [open,setOpen]=useState<string>(initial&&pastas.some(p=>p.id===initial)?initial:'saepe');
 const schedule=useRef<HTMLElement>(null);
 useEffect(()=>{
  const container=schedule.current;
  if(!container)return;
  const prepare=()=>{
   for(const table of container.querySelectorAll('table')){
    const wrapper=table.parentElement;
    if(wrapper){
     wrapper.tabIndex=0;
     wrapper.setAttribute('role','region');
     wrapper.setAttribute('aria-label','Cronograma com rolagem horizontal');
    }
   }
  };
  prepare();
  const observer=new MutationObserver(prepare);
  observer.observe(container,{childList:true,subtree:true});
  return()=>observer.disconnect();
 },[open]);
 const pasta=pastas.find(p=>p.id===open)!;const plan=(acervo.plans as Record<string,string>)[open];
 return <><header className="page-heading"><p className="eyebrow">ORDEM DA FÊNIX 2026.3</p><h1>Acervo organizado.</h1><p>Tudo o que a Casa preparou, separado por objetivo. Cada pasta tem o cronograma gerado pela IA Monarcas e os materiais da turma.</p></header>
 <div className="folders">{pastas.map(p=><button key={p.id} className={`folder ${open===p.id?'on':''}`} onClick={()=>setOpen(p.id)}><span>{p.n}</span><b>{p.title}</b><small>{p.desc}</small></button>)}</div>
 <p style={{margin:"14px 0 0"}}><a className="text-link" href={ORDER} target="_blank" rel="noopener noreferrer">Abrir o Drive completo da Ordem da Fênix 2026.3 <ArrowUpRight size={16}/></a></p>
 <section className="folder-body"><h2>{pasta.n} · {pasta.title}</h2>
 <a className="text-link" href={DRIVE_FOLDERS[pasta.id]} target="_blank" rel="noopener noreferrer" style={{marginBottom:14}}>Abrir esta pasta no Drive <ArrowUpRight size={16}/></a>
 {pasta.files.length>0&&<div className="resource-list">{pasta.files.map(([t,k])=>{
  const titulo=<span><small>{k==='pdf'?'PDF':'Resumo visual'} · {pasta.id==='enem'?'Abrir no Drive':'Aguardando confirmação dos monitores'}</small>
   <h2>{k==='pdf'?<FileText size={18}/>:<ImageIcon size={18}/>} {t}</h2></span>;
  return pasta.id==='enem'
   ? <a key={t} href={guiaProfessor} target="_blank" rel="noopener noreferrer">{titulo}<ArrowUpRight size={20}/></a>
   : <div key={t}>{titulo}</div>;
 })}</div>}
 {plan&&<article ref={schedule} className="chat-message assistant plan-print" style={{marginTop:20}}><p className="eyebrow"><Sparkles size={14}/> Cronograma gerado pela IA Monarcas</p><p className="plan-help">Para ver todas as colunas, deslize para os lados ou use as setas com a tabela em foco.</p>
 <ButtonPrint/><MessageResponse>{plan}</MessageResponse></article>}
 <Link className="primary-link" href={`${base}/tutor`} style={{marginTop:20}}>Gerar um cronograma do seu jeito <ArrowUpRight size={18}/></Link></section></>;
}
