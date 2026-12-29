'use client';
import {useEffect,useState} from 'react';

export function OfflineSetup(){
 const [offline,setOffline]=useState(false);
 useEffect(()=>{
  const update=()=>setOffline(!navigator.onLine);
  update();
  window.addEventListener('offline',update);
  window.addEventListener('online',update);
  if('serviceWorker' in navigator&&process.env.NODE_ENV==='production')
   void navigator.serviceWorker.register('/sw.js').catch(()=>{});
  return()=>{
   window.removeEventListener('offline',update);
   window.removeEventListener('online',update);
  };
 },[]);
 return offline?<p role="status">Sem internet. A IA e a sincronização precisam de conexão. <a href="/offline">Estudar offline</a></p>:null;
}
