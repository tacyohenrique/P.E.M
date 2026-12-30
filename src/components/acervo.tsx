'use client';
import {useEffect,useRef,useState} from 'react';
import Link from 'next/link';
import {FileText,Image as ImageIcon,Sparkles,ArrowUpRight} from 'lucide-react';
import {MessageResponse} from '@/components/ai-elements/message';
import acervo from '../../content/acervo.json';
import {DRIVE_FOLDERS,ORDER} from '@/lib/content';
import editorial from '../../content/editorial-manifest.json';
import {publicEditorialResources} from '@/lib/editorial-policy.mjs';
const recursos=publicEditorialResources(editorial.resources);
function ButtonPrint(){
 return <button className="text-link plan-help" onClick={()=>window.print()}>Imprimir ou salvar em PDF</button>;
}
const pastas=[
 {id:'saepe',n:'01',title:'Estudos SAEPE',desc:'Português e Matemática: cronograma, materiais dos monitores e treino.'},
 {id:'caed',n:'02',title:'Estudos CAED',desc:'Base técnica de Desenvolvimento de Sistemas do 1º ao 3º ano: conteúdo programático com pesos e plano de estudo.'},
 {id:'enem',n:'03',title:'P.E.M · ENEM 2027 e Concursos',desc:'Para quem vai fazer o ENEM em 2027 (de novo ou pela primeira vez) e para quem quer concurso.'},
 {id:'acervo',n:'04',title:'Acervo da turma',desc:'Resumos didáticos preparados a partir dos materiais dos monitores.'},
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
 const arquivos=recursos.filter(item=>item.folder===pasta.id);
 return <><header className="page-heading"><p className="eyebrow">ORDEM DA FÊNIX 2026.3</p><h1>Acervo organizado.</h1><p>Tudo o que a Casa preparou, separado por objetivo. Cada pasta tem o cronograma gerado pela IA Monarcas e os materiais da turma.</p></header>
 <div className="folders">{pastas.map(p=><button key={p.id} className={`folder ${open===p.id?'on':''}`} onClick={()=>setOpen(p.id)}><span>{p.n}</span><b>{p.title}</b><small>{p.desc}</small></button>)}</div>
 <p style={{margin:"14px 0 0"}}><a className="text-link" href={ORDER} target="_blank" rel="noopener noreferrer">Abrir o Drive completo da Ordem da Fênix 2026.3 <ArrowUpRight size={16}/></a></p>
 <section className="folder-body"><h2>{pasta.n} · {pasta.title}</h2>
 <a className="text-link" href={DRIVE_FOLDERS[pasta.id]} target="_blank" rel="noopener noreferrer" style={{marginBottom:14}}>Abrir esta pasta no Drive <ArrowUpRight size={16}/></a>
 <p className="plan-help">O Drive é externo e o acesso depende das permissões dos arquivos e da pasta. Aprovar um link individual não autoriza a reprodução pelo P.E.M. nem o uso pelo tutor.</p>
 {arquivos.length>0&&<div className="resource-list">{arquivos.map(item=>{
  const titulo=<span><small>{item.kind==='pdf'?'PDF':'Resumo visual'} · {item.href?'Abrir no Drive':'Aguardando confirmação dos monitores'}</small>
   <h2>{item.kind==='pdf'?<FileText size={18}/>:<ImageIcon size={18}/>} {item.title}</h2></span>;
  return item.href
   ? <a key={item.id} href={item.href} target="_blank" rel="noopener noreferrer">{titulo}<ArrowUpRight size={20}/></a>
   : <div key={item.id}>{titulo}</div>;
 })}</div>}
 {plan&&<article ref={schedule} className="chat-message assistant plan-print" style={{marginTop:20}}><p className="eyebrow"><Sparkles size={14}/> Cronograma gerado pela IA Monarcas</p><p className="plan-help">Para ver todas as colunas, deslize para os lados ou use as setas com a tabela em foco.</p>
 <ButtonPrint/><MessageResponse>{plan}</MessageResponse></article>}
 <Link className="primary-link" href={`${base}/tutor`} style={{marginTop:20}}>Gerar um cronograma do seu jeito <ArrowUpRight size={18}/></Link></section></>;
}
