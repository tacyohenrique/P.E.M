'use client';
import {useEffect,useState,useRef,useCallback} from 'react';
import {emptyProgress,parseProgressComMateriais,type Progress} from '@/lib/progress';
import {reconcile,type NoteConflict} from '@/lib/reconcile';
import type {Identity} from '@/lib/identity';
export function useProgress(user:Identity){
 const sync=user.kind==='student'||user.storage===true;
 const key=`pem-v2-progress-${user.id}`;
 const [progress,setProgress]=useState<Progress>(emptyProgress),[ready,setReady]=useState(false),[saved,setSaved]=useState('Carregando seu espaço…');
 const [conflict,setConflict]=useState<{notes:NoteConflict[],merged:Progress,remote:Progress,revision:number}|null>(null);
 const baseline=useRef<Progress|undefined>(undefined);
 const [failure,setFailure]=useState<'session'|'offline'|null>(null);
 const [attempt,retry]=useState(0);
 const readyRef=useRef(false);
 const revision=useRef(0),changed=useRef(false),blocked=useRef(false),sending=useRef(false),latest=useRef(progress),generation=useRef(0);
 useEffect(()=>{let alive=true;readyRef.current=false;setReady(false);setFailure(null);setConflict(null);baseline.current=undefined;blocked.current=false;changed.current=false;revision.current=0;
  async function load(){let local=emptyProgress;let pending=false;let localRevision=0;let localBase:Progress|undefined;try{const raw=JSON.parse(localStorage.getItem(key)||'null');local=await parseProgressComMateriais(raw?.progress||raw);pending=!!raw?.pending;localRevision=raw?.revision||0;localBase=raw?.base?await parseProgressComMateriais(raw.base):undefined;}catch{}
   if(!alive)return;baseline.current=localBase;setProgress(local);latest.current=local;revision.current=localRevision;changed.current=pending;
   if(sync)try{const r=await fetch('/api/progress');if(!r.ok){if(alive)setFailure(r.status===401?'session':'offline');throw Error();}const remote=await r.json();if(!alive)return;const server=await parseProgressComMateriais(remote.progress);if(!alive)return;
    if(user.kind==='turma'&&localRevision===0&&!baseline.current&&localStorage.getItem(key))pending=true;
    if(pending&&remote.revision!==localRevision){
     const {merged,conflicts}=reconcile(local,server,baseline.current);
     if(conflicts.length){
      blocked.current=true;
      setConflict({notes:conflicts,merged,remote:server,revision:remote.revision});
      setSaved('Conflito entre cópias. Escolha as notas que deseja manter.');
      readyRef.current=true;setReady(true);
      return;
     }
     local=merged;
    }else if(!pending&&remote.progress)local=server;
    changed.current=pending;baseline.current=server;
    revision.current=remote.revision;
    setProgress(local);latest.current=local;
    localStorage.setItem(key,JSON.stringify({progress:local,revision:remote.revision,pending,base:server}));
    setSaved(pending?'Sincronização pendente':'Sincronizado com sua conta');
   }
   catch{if(alive){blocked.current=true;setFailure(current=>current??'offline');setSaved('Sem sincronização · cópia neste navegador');}}
   else setSaved(user.kind==='demo'?'Demonstração · dados deste navegador':'Salvo neste navegador');
   if(alive){readyRef.current=true;setReady(true);}
  }void load();return()=>{alive=false;};
 },[key,user.kind,sync,attempt]);
 const update=useCallback((p:Progress)=>{try{localStorage.setItem(key,JSON.stringify({progress:p,revision:revision.current,pending:sync,base:baseline.current}));latest.current=p;generation.current++;setProgress(p);changed.current=true;setSaved('Salvo neste navegador');return true;}catch{setSaved('Falha ao salvar. Exporte suas anotações.');return false;}},[key,user.kind,sync]);
 useEffect(()=>{if(!ready||!sync)return;const timer=setInterval(async()=>{if(!changed.current||blocked.current||sending.current)return;sending.current=true;const sentGeneration=generation.current;const sent=latest.current;try{const r=await fetch('/api/progress',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({progress:latest.current,revision:revision.current})});const result=await r.json();if(!r.ok){blocked.current=true;if(r.status===409){retry(n=>n+1);return;}setFailure(r.status===401?'session':'offline');setSaved(result.error||'Sem sincronização · cópia local mantida');return;}baseline.current=sent;revision.current=result.revision;changed.current=sentGeneration!==generation.current;localStorage.setItem(key,JSON.stringify({progress:latest.current,revision:revision.current,pending:changed.current,base:sent}));setSaved(changed.current?'Salvo localmente; sincronização pendente':'Sincronizado com sua conta');}catch{blocked.current=true;setFailure('offline');setSaved('Sem sincronização · cópia local mantida');}finally{sending.current=false;}},1500);return()=>clearInterval(timer);},[ready,sync,key]);
 useEffect(()=>{
  const reconnect=()=>{if(failure==='offline')retry(n=>n+1);};
  window.addEventListener('online',reconnect);
  return()=>window.removeEventListener('online',reconnect);
 },[failure]);
 function choose(local:boolean){
  if(!conflict)return;
  const [note,...remaining]=conflict.notes;
  const merged={...conflict.merged,notes:{...conflict.merged.notes,[note.id]:local?note.local:note.remote}};
  if(remaining.length){setConflict({...conflict,notes:remaining,merged});return;}
  baseline.current=conflict.remote;
  revision.current=conflict.revision;
  if(update(merged)){blocked.current=false;setConflict(null);}
 }
 return {conflict:conflict?.notes[0],choose,progress,getCurrentProgress:()=>latest.current,canUpdateCurrent:()=>readyRef.current&&!blocked.current,update,ready,saved,setSaved,syncBlocked:blocked.current,failure,retry:()=>retry(n=>n+1)};
}
