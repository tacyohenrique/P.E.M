'use client';
import {useEffect,useRef,useState} from 'react';
import {Button} from '@/components/ui/button';
/** Pergunta da saída: num computador de todo mundo, a pessoa decide se deixa ou apaga o que estudou ali. */
export function Sair({all,conta,baixar,sair,fechar}:{all?:()=>Promise<void>;conta:boolean;baixar:()=>Promise<void>;sair:(apagar:boolean)=>Promise<void>;fechar:()=>void}){
 const dialog=useRef<HTMLDialogElement>(null);const [busy,setBusy]=useState(false),[erro,setErro]=useState(''),[baixou,setBaixou]=useState(false);
 useEffect(()=>{dialog.current?.showModal();},[]);
 const go=(apagar:boolean)=>{setBusy(true);setErro('');sair(apagar).catch(()=>{setBusy(false);setErro('Não foi possível sair agora. Confira a internet e tente de novo; nada foi apagado.');});};
 return <dialog ref={dialog} className="sair" aria-labelledby="sair-titulo" onClose={fechar}><h2 id="sair-titulo">Apagar seus dados deste navegador?</h2>
  <p>{conta?'O que já foi sincronizado continua na sua conta. Em computador que outras pessoas usam, é melhor apagar a cópia daqui.':'Seu progresso, suas anotações e suas redações só existem neste navegador. Em computador que outras pessoas usam, baixe o arquivo e apague: sem ele, não dá para recuperar.'}</p>
  <Button variant="outline" disabled={busy} onClick={async()=>{
   setBusy(true);setErro('');
   try{await baixar();setBaixou(true);}
   catch{setErro('Não foi possível baixar todos os dados. Tente novamente.');}
   finally{setBusy(false);}
  }}>{baixou?'Baixar de novo':'Baixar meus dados antes'}</Button>
  {all&&<Button disabled={busy} onClick={()=>{setBusy(true);all().catch(()=>{setBusy(false);setErro('Não foi possível encerrar as sessões.');});}}>Sair de todos os aparelhos</Button>}
  <div className="controls"><Button disabled={busy} onClick={()=>go(true)}>Apagar e sair</Button><Button variant="outline" disabled={busy} onClick={()=>go(false)}>Sair sem apagar</Button><Button variant="ghost" disabled={busy} onClick={()=>dialog.current?.close()}>Cancelar</Button></div><p role="alert" className="status">{erro}</p></dialog>;
}
