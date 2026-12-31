'use client';
import {emptySearch,matchesSearch} from '@/lib/search';
import Image from 'next/image';
import Link from 'next/link';
import {useEffect,useState,useRef} from 'react';
import dynamic from 'next/dynamic';
import {useProgress} from '@/hooks/use-progress';
import {ShieldCheck,BookOpen,Compass,Feather,Library,Sparkles,Home,Video,ArrowUpRight,LogOut,Menu,Layers,GraduationCap,ScrollText} from 'lucide-react';
import {Button} from '@/components/ui/button';
import {Input} from '@/components/ui/input';
import {cardKey,reviewDay} from '@/lib/flashcards';
import {cards,questions,lessons,materials,subjects,subjectName,monitors} from '@/lib/content';
import {parseProgress,emptyProgress,type Progress} from '@/lib/progress';
import {normalizarChavesMateriais} from '@/lib/material-aliases';
import type {Avatar,Identity} from '@/lib/identity';
const Study=dynamic(()=>import('./study').then(m=>m.Study));
const Training=dynamic(()=>import('./training').then(m=>m.Training));
const Flashcards=dynamic(()=>import('./training').then(m=>m.Flashcards));
const Enem=dynamic(()=>import('./enem').then(m=>m.Enem));
const Aulas=dynamic(()=>import('./aulas').then(m=>m.Aulas));
import {Sair} from './sair';
import {apagarConversa,apagarCopiaLocal,baixarJson} from '@/lib/copia-local';
import {parseDrafts,type Draft} from '@/lib/writing';
const Acervo=dynamic(()=>import('./acervo').then(m=>m.Acervo));
const Writing=dynamic(()=>import('./writing').then(m=>m.Writing));
const Tutor=dynamic(()=>import('./tutor').then(m=>m.Tutor));
import {Countdown} from './countdown';
import {EstadoTutor} from './ia-estado';
const Profile=dynamic(()=>import('./profile').then(m=>m.Profile));
const nav=[['inicio','Início',Home],['materias','Matérias',BookOpen],['aulas','Aulas',Video],['questoes','Questões',Layers],['enem','ENEM',Compass],['redacao','Redação',Feather],['biblioteca','Biblioteca',Library],['acervo','Acervo 2026.3',ScrollText],['tutor','IA Monarcas',Sparkles]] as const;
const avatarViews:Record<Avatar,{symbol:string;label:string}>={dragon:{symbol:'🐉',label:'Dragão'},phoenix:{symbol:'🔥',label:'Fênix'},owl:{symbol:'🦉',label:'Coruja'},book:{symbol:'📚',label:'Livro'}};
export function Portal({section,user:initialUser,initialLesson,iaDisponivel,visitanteIa=false}:{section:string;user:Identity;initialLesson?:string;iaDisponivel:boolean;visitanteIa?:boolean}){
 const [verifiedKey,setVerifiedKey]=useState<string|null>(null);
 const [profileAvatar,setProfileAvatar]=useState<Avatar>(initialUser.avatar||'dragon');
 const user:Identity=verifiedKey?{...initialUser,legacyKey:verifiedKey}:initialUser;
 const avatarView=avatarViews[profileAvatar]||avatarViews.dragon;
 const base=user.kind==='demo'?'/demonstracao':'/estudar';
 const {progress,getCurrentProgress,canUpdateCurrent,update,ready,saved,setSaved,syncBlocked,failure,retry,conflict,choose}=useProgress(user);
 const trigger=useRef<HTMLButtonElement>(null);
 const sidebar=useRef<HTMLElement>(null);
 const [menu,setMenu]=useState(false),[leaving,setLeaving]=useState(false),[search,setSearch]=useState(''),[format,setFormat]=useState('');
 const results=materials.filter(m=>(!format||m.type===format)&&matchesSearch(search,m.title,m.subject));
 const imported=useRef(false);
 const importingLegacy=useRef(false);
 const [legacyBusy,setLegacyBusy]=useState(false);
 const activeLegacy=useRef({user,ready,syncBlocked,getCurrentProgress,canUpdateCurrent,update});
 activeLegacy.current={user,ready,syncBlocked,getCurrentProgress,canUpdateCurrent,update};
 const mountedLegacy=useRef(true);
 useEffect(()=>{mountedLegacy.current=true;return()=>{mountedLegacy.current=false;};},[]);
 const [practice,setPractice]=useState<Progress|null>(null);
 useEffect(()=>{
  const load=()=>{
   try{
    const raw=localStorage.getItem('pem-offline-practice');
    setPractice(raw?parseProgress(JSON.parse(raw)):null);
   }catch{setPractice(null);}
  };
  load();
  window.addEventListener('online',load);
  return()=>window.removeEventListener('online',load);
 },[]);
 function importPractice(){
  if(!practice||!ready||syncBlocked)return;
  const read={...progress.read},answers={...progress.answers};
  for(const lesson of lessons)if(practice.read[lesson.id])read[lesson.id]=true;
  for(const q of questions){
   const choice=practice.answers[q.id];
   if(answers[q.id]===undefined&&Number.isInteger(choice)&&choice>=0&&choice<q.options.length)answers[q.id]=choice;
  }
  if(update({...progress,read,answers})){
   localStorage.removeItem('pem-offline-practice');
   setPractice(null);
  }
 }
 useEffect(()=>{
  if(user.kind!=='turma')return;
  let last=Date.now();
  const active=()=>{last=Date.now();};
  const id=setInterval(async()=>{
   if(document.hidden||Date.now()-last>10*60_000)return;
   try{
    const result=await fetch('/api/turma-session',{method:'POST'});
    if(result.status===401)location.href='/';
   }catch{setSaved('Sem conexão. Seus dados locais foram preservados.');}
  },5*60_000);
  window.addEventListener('pointerdown',active);
  window.addEventListener('keydown',active);
  return()=>{clearInterval(id);window.removeEventListener('pointerdown',active);window.removeEventListener('keydown',active);};
 },[user.kind,setSaved]);
 const wasOpen=useRef(false);
 useEffect(()=>{
  if(!menu&&wasOpen.current)trigger.current?.focus();
  wasOpen.current=menu;
  if(!menu)return;
  sidebar.current?.querySelector<HTMLAnchorElement>('nav a')?.focus();
  const close=()=>setMenu(false);
  const onEscape=(event:KeyboardEvent)=>{if(event.key==='Escape')close();};
  const desktop=window.matchMedia('(min-width:761px)');
  const reset=()=>setMenu(false);
  desktop.addEventListener('change',reset);
  document.addEventListener('keydown',onEscape);
  return()=>{
   desktop.removeEventListener('change',reset);
   document.removeEventListener('keydown',onEscape);
  };
 },[menu]);
 useEffect(()=>{const onProfileUpdate=(event:Event)=>{const value=(event as CustomEvent<{avatar:Avatar}>).detail?.avatar;if(value&&value in avatarViews)setProfileAvatar(value);};window.addEventListener('pem:profile-updated',onProfileUpdate);return()=>window.removeEventListener('pem:profile-updated',onProfileUpdate);},[]);
 useEffect(()=>{if(initialUser.kind!=='student'&&initialUser.kind!=='turma')return;const controller=new AbortController();void(async()=>{try{
  const candidates=new Set<string>();for(let index=0;index<localStorage.length;index++){const key=localStorage.key(index);if(key?.startsWith('pem-progress-'))candidates.add(key.slice('pem-progress-'.length));}
  for(const lesson of lessons)for(let index=0;index<localStorage.length;index++){const key=localStorage.key(index),suffix=`-${lesson.id}`;if(key?.startsWith('pem-note-')&&key.endsWith(suffix))candidates.add(key.slice('pem-note-'.length,-suffix.length));}
  if(!candidates.size)return;const response=await fetch('/api/legacy-key',{signal:controller.signal});if(!response.ok)return;const data=await response.json();
  if(!controller.signal.aborted&&typeof data.legacyKey==='string'&&candidates.has(data.legacyKey)&&localStorage.getItem(`pem-legacy-imported-${initialUser.id}-${data.legacyKey}`)!=='1')setVerifiedKey(data.legacyKey);
 }catch{} })();return()=>controller.abort();},[initialUser.id,initialUser.kind]);
 async function importLegacy(){const legacyKey=user.legacyKey;if(!legacyKey||!ready||syncBlocked||importingLegacy.current)return;
 importingLegacy.current=true;setLegacyBusy(true);
 try{
  const done=JSON.parse(localStorage.getItem(`pem-progress-${legacyKey}`)||'{}');
  const storedMarks=Object.fromEntries(Object.entries(done).map(([id,value])=>[id,Boolean(value)]));
  const savedMaterials=await normalizarChavesMateriais(storedMarks);
  if(!mountedLegacy.current)return;
  const current=activeLegacy.current;
  if(current.user.id!==user.id||current.user.legacyKey!==legacyKey||!current.ready||current.syncBlocked||!current.canUpdateCurrent())return;
  if(savedMaterials===storedMarks&&Object.keys(storedMarks).some(id=>/^[A-Za-z0-9_-]{33}$/.test(id))){
   setSaved('Não foi possível confirmar as chaves antigas. Os dados foram preservados; tente novamente.');
   return;
  }
  const latest=current.getCurrentProgress();
  const next={...latest,read:{...latest.read},notes:{...latest.notes},materials:{...latest.materials}};
  lessons.forEach(l=>{if(done['read-'+l.id])next.read[l.id]=true;const note=localStorage.getItem(`pem-note-${legacyKey}-${l.id}`);if(note&&!next.notes[l.id])next.notes[l.id]=note;});
  materials.forEach(m=>{if(savedMaterials[m.id]&&!Object.hasOwn(next.materials,m.id))next.materials[m.id]=true;});
  if(new TextEncoder().encode(JSON.stringify(next)).length>200000){setSaved('Os dados antigos são grandes demais para importar automaticamente. Os originais foram preservados.');return;}
  if(!current.update(next)){setSaved('Não foi possível salvar a importação; os originais foram mantidos.');return;}
  localStorage.setItem(`pem-legacy-imported-${user.id}-${legacyKey}`,'1');imported.current=true;setVerifiedKey(null);setSaved(user.kind==='turma'?'Dados antigos salvos neste navegador. Baixe uma cópia antes de sair.':'Dados antigos salvos neste navegador; sincronização pendente.');
 }catch{if(mountedLegacy.current)setSaved('Não foi possível importar os dados antigos.');}
 finally{importingLegacy.current=false;if(mountedLegacy.current)setLegacyBusy(false);}}
 function exportProgress(){baixarJson('meus-estudos-pem.json',{format:'pem-progress-v1',exportedAt:new Date().toISOString(),progress});}
 async function exportAll(){
  const local=parseDrafts(JSON.parse(localStorage.getItem(`pem-v2-writing-${user.id}`)||'[]'));
  const account=user.kind==='student'||user.storage
   ? (await (await import('./writing')).loadAccountEssays(user.kind==='turma'?user.id.slice(6):user.id)).filter(draft=>!draft.shared)
   : [];
  const redacoes=parseDrafts([...account,...local]);
  baixarJson('meus-estudos-pem.json',{format:'pem-progress-v1',exportedAt:new Date().toISOString(),progress,...(redacoes.length?{redacoes}:{})});}
 async function logout(apagar:boolean,all=false){if(user.kind!=='demo'&&!(await fetch(all?'/api/logout?all':'/api/logout',{method:'POST'})).ok)throw Error('Saída recusada.');apagarConversa(user);if(apagar)apagarCopiaLocal(user);location.href='/';}
 return <div className="app-shell"><aside id="portal-menu" ref={sidebar} className={`sidebar ${menu?'open':''}`}><Link className="brand" href={base}><Image src="/monarcas.webp" alt="MONARCAS" width={48} height={48}/><span>P.E.M<small>MONARCAS</small></span></Link><p className="nav-caption">SEU CAMINHO</p><nav aria-label="Navegação principal">{nav.map(([id,label,Icon])=><Link key={id} className={section===id?'active':''} aria-current={section===id?"page":undefined} href={`${base}/${id}`} onClick={()=>{setMenu(false);}}><Icon size={19}/>{label}{id==='tutor'&&<span className="soon">IA</span>}</Link>)}</nav><div className="sidebar-bottom">{user.kind==='student'&&<Link href="/estudar/perfil">Meu perfil</Link>}{user.role==='admin'&&<Link href="/admin"><GraduationCap size={17}/> Administração</Link>}<Link href={`${base}/flashcards`}><Layers size={17}/> Flashcards</Link><Link href={`${base}/ordem`}><ScrollText size={17}/> Ordem da Fênix</Link>{user.kind==='demo'&&<Link href={`${base}/professor`}><GraduationCap size={17}/> Visão do professor</Link>}<Link href="/privacidade"><ShieldCheck size={17}/> Privacidade</Link><button onClick={()=>{if(user.kind==='demo')void logout(false);else setLeaving(true);}}><LogOut size={17}/> {user.kind==='demo'?'Sair da demonstração':'Sair'}</button><small>3º A DS · Preparação para o ENEM 2027<br/>Estudantes ensinando estudantes.</small></div></aside>{leaving&&<Sair all={user.storage?()=>logout(false,true):undefined} conta={user.kind==='student'||!!user.storage} baixar={exportAll} sair={logout} fechar={()=>setLeaving(false)}/>}{menu&&<div className="menu-backdrop" aria-hidden="true" onClick={()=>{setMenu(false);}}/>}<div className="workspace" inert={menu}><header className="topbar"><Button ref={trigger} aria-expanded={menu} aria-controls="portal-menu" className="mobile-menu" variant="ghost" aria-label="Abrir menu" onClick={()=>setMenu(!menu)}><Menu/></Button><span>{user.kind==='demo'?'Você está explorando a demonstração':user.kind==='turma'?`Olá, ${user.label} · 3º A DS`:'Seu espaço de estudo'}</span><small role="status">{saved}</small><span className="avatar" title={user.kind==='student'?avatarView.label:undefined} aria-label={user.kind==='student'?`Avatar: ${avatarView.label}`:undefined}>{user.kind==='demo'?'V':user.kind==='student'?avatarView.symbol:user.kind==='turma'?user.label.charAt(0):'M'}</span></header> {practice&&ready&&!syncBlocked&&<section className="paper">
 <p>Há atividades offline neste aparelho. Importe apenas se forem suas. Respostas já registradas serão mantidas.</p>
 <Button onClick={importPractice}>Importar prática offline</Button>
 <Button variant="ghost" onClick={()=>{localStorage.removeItem('pem-offline-practice');setPractice(null);}}>Descartar prática</Button>
 </section>}{conflict&&<section role="alert" className="paper">
 <h2>Escolha a nota de {lessons.find(l=>l.id===conflict.id)?.title||conflict.id}</h2>
 <p>Neste aparelho</p><pre>{conflict.local||'Nota vazia'}</pre><Button onClick={()=>choose(true)}>Manter deste aparelho</Button>
 <p>Na conta</p><pre>{conflict.remote||'Nota vazia'}</pre><Button onClick={()=>choose(false)}>Manter da conta</Button>
 </section>}{failure&&<section role="alert" className="paper">
 <p>{failure==='session'?'Sua sessão expirou. Entre novamente.':'Não foi possível acessar o banco agora.'} Sua cópia local continua disponível.</p>
 <Button onClick={retry}>Tentar de novo</Button> <Link href="/">Entrar</Link> · <Link href="/demonstracao">Abrir demonstração</Link>
 </section>}<main inert={!!conflict} id="main" className="main-content" aria-busy={!ready}>{user.kind==='turma'&&!user.storage&&<p className="paper">Seu progresso e suas redações ficam só neste navegador. Baixe uma cópia antes de trocar de aparelho.</p>}
 {section==='inicio'&&<><button className="text-link" onClick={exportProgress} disabled={!ready}>Baixar minhas anotações e progresso</button><section className="home-hero"><div><p className="eyebrow">BEM-VINDO AO P.E.M</p><h1>Todo grande caminho<br/>começa com <em>uma dúvida.</em></h1><p>Aqui a turma compartilha o que sabe. Você encontra explicações, treina e descobre o que precisa retomar.</p><Link className="primary-link" href={`${base}/materias`}>Escolher uma matéria <ArrowUpRight size={18}/></Link></div><Image src="/monarcas.webp" alt="Dragões MONARCAS" width={370} height={370} sizes="(max-width: 760px) 180px, 30vw" priority/></section><div className="home-stats"><span><b>{lessons.length}</b> assuntos explicados</span><span><b>{subjects.length}</b> matérias para revisar</span><span><b>{materials.length}</b> materiais da turma</span><span><b>{lessons.filter(l=>progress.read[l.id]).length} de {lessons.length}</b> etapas revisadas por você</span></div><div className="home-columns"><section><h2>Por onde você quer começar?</h2><div className="path-list">{[['materias','01','Entender a matéria','Explicações, exemplos e uma pergunta para conferir.'],['enem','02','Encontrar minha rota no ENEM','Uma base organizada para sair do estudo sem direção.'],['redacao','03','Tirar a redação do rascunho','Da leitura do tema à revisão do seu argumento.']].map(([id,n,title,desc])=><Link key={id} href={`${base}/${id}`}><span>{n}</span><div><h3>{title}</h3><p>{desc}</p></div><ArrowUpRight/></Link>)}</div></section><aside className="daily-plan"><p className="eyebrow">UM COMBINADO COM VOCÊ</p><h2>Hoje, avance<br/>um assunto.</h2><p>Leia a explicação. Resolva uma questão sem olhar. Anote a dúvida que sobrou.</p>{progress.lastLesson&&<Link className="text-link" href={`${base}/materias?aula=${encodeURIComponent(progress.lastLesson)}`}>Continuar: {lessons.find(l=>l.id===progress.lastLesson)?.title||'seu estudo'} →</Link>}<Link href={`${base}/questoes`} className="text-link">Caderno de questões · {questions.filter(q=>progress.answers[q.id]===undefined?progress.pendingErrors?.[q.id]:progress.answers[q.id]!==q.answer).length} erros →</Link><Link href={`${base}/flashcards`} onClick={()=>update({...progress,positions:{...progress.positions,cards:{subject:"",topic:"",index:0,errorsOnly:false}}})} className="text-link">Flashcards para revisar hoje · {cards.filter(c=>(progress.reviews?.[cardKey(c)]?.due??Infinity)<=reviewDay()).length} →</Link></aside></div><Countdown/>{user.legacyKey&&!imported.current&&<Button variant="outline" onClick={importLegacy} disabled={legacyBusy}>Importar dados locais deste acesso antigo</Button>}</>}{section==='materias'&&<Study key={initialLesson||"study"} progress={progress} update={update} initialLesson={initialLesson}/>}{section==='questoes'&&<><header className="page-heading"><p className="eyebrow">PRÁTICA COM PROPÓSITO</p><h1>O erro mostra<br/>o próximo passo.</h1><p>Escolha matéria e assunto. Depois de responder, confira a explicação.</p></header><Training progress={progress} update={update}/></>}{section==='flashcards'&&<><header className="page-heading"><h1>Puxe pela memória.</h1><p>Responda antes de revelar. Aprender também é tentar lembrar.</p></header><Flashcards progress={progress} update={update}/></>}{section==='enem'&&<Enem progress={progress} update={update}/ >}{section==='redacao'&&<Writing user={user}/ >}{section==='perfil'&&user.kind==='student'&&<Profile/>}{section==='tutor'&&<Tutor user={user} iaDisponivel={iaDisponivel} visitanteIa={visitanteIa}/>}{section==='aulas'&&<Aulas base={base} locked={user.kind==='demo'}/>}{section==='acervo'&&<Acervo base={base} initial={initialLesson}/>}{section==='biblioteca'&&<><header className="page-heading"><p className="eyebrow">VOZES DA NOSSA TURMA</p><h1>Quem aprende<br/>também ensina.</h1><p>{materials.filter(m=>progress.materials[m.id]).length} de {materials.length} materiais estudados. Escolha o material e estude no seu ritmo.</p></header><div className="filters"><Input aria-label="Buscar material" placeholder="Buscar matéria ou assunto…" value={search} onChange={e=>setSearch(e.target.value)}/><select aria-label="Tipo de material" value={format} onChange={e=>setFormat(e.target.value)}><option value="">Todos os formatos</option>{[...new Set(materials.map(m=>m.type))].map(t=><option key={t}>{t}</option>)}</select></div>{!results.length&&<p role="status" className="muted">{emptySearch}</p>}<div className="resource-list">{results.map(m=><div key={m.id}><label className="checkline"><input aria-label={`Marcar ${m.title} como estudado`} type="checkbox" checked={!!progress.materials[m.id]} onChange={e=>update({...progress,materials:{...progress.materials,[m.id]:e.target.checked}})}/></label><a href={m.url} target="_blank" rel="noopener noreferrer"><span><small>{subjectName(m.subject)} · {m.type}</small><h2>{m.title}</h2><p>{monitors[m.subject]?`Monitoria: ${monitors[m.subject]}`:'Material de revisão da turma'}</p></span><ArrowUpRight size={20}/></a></div>)}</div><p className="source">Os arquivos abrem no Drive e seguem as permissões da turma.</p></>}{section==='ordem'&&<><header className="page-heading"><p className="eyebrow">NOSSA HISTÓRIA</p><h1>Ordem da Fênix</h1><p>Estudantes ensinando estudantes.</p></header><article className="reading-body"><p>A Ordem da Fênix registra o esforço coletivo da turma: monitorias, revisões, resumos, aulas e formas de compartilhar o conhecimento. O P.E.M nasceu para que esse trabalho continuasse útil depois da entrega.</p><p>Os mesmos materiais seguem aqui, agora acompanhados de explicações e atividades. O objetivo é ajudar a transformar uma dúvida em um caminho de estudo.</p><Link className="primary-link" href={`${base}/acervo`}>Ver materiais autorizados <ArrowUpRight/></Link></article></>}{section==='professor'&&user.kind==='demo'&&<><header className="page-heading"><p className="eyebrow">PARA QUEM VEIO CONHECER</p><h1>Professor, sinta-se<br/>parte da turma.</h1><p>Esta é uma visita guiada. Você não está vendo o desempenho nem as anotações de nenhum aluno.</p></header><article className="reading-body"><h2>Por que criamos o P.E.M?</h2><p>O projeto começou na Ordem da Fênix, com a turma se ajudando a estudar. A ideia cresceu: fazer o material continuar disponível e oferecer um ponto de partida a quem está perdido com tanta coisa para revisar.</p><h2>O que vale experimentar</h2><ol><li>Abra uma matéria, leia o exemplo e responda à pergunta.</li><li>Escolha uma disciplina nas questões e confira a resolução.</li><li>Visite o ENEM para conhecer o roteiro e as videoaulas.</li><li>Na redação, leia uma orientação e teste salvar um rascunho.</li><li>Na biblioteca, ouça uma monitoria e veja o trabalho da turma.</li><li>Conheça as funções do Tutor IA: dúvidas, cronogramas e geração de questões.</li></ol><p>As atividades da demonstração ficam apenas neste navegador. Não há acesso a contas reais nem redações privadas. {iaDisponivel&&visitanteIa?'No tutor para visitantes, as perguntas enviadas vão à Groq e a busca usa apenas aulas públicas.':'Visitantes não chamam o provedor.'}</p><EstadoTutor iaDisponivel={iaDisponivel} visitanteIa={visitanteIa}/><Link className="primary-link" href={`${base}/acervo`}>Ver materiais autorizados <ArrowUpRight/></Link></article></>}{!['inicio','materias','aulas','acervo','questoes','enem','redacao','biblioteca','tutor','flashcards','ordem','professor',...(user.kind==='student'?['perfil']:[])].includes(section)&&<div className="empty"><h1>Esse caminho não foi encontrado.</h1><Link href={base}>Voltar ao início</Link></div>}</main><footer className="app-footer">P.E.M · MONARCAS <span>Entender. Praticar. Compartilhar.</span></footer></div></div>;
}
