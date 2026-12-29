const area=document.querySelector('#study');
const node=(tag,text)=>{const el=document.createElement(tag);el.textContent=text;return el;};
const button=(text,action)=>{const el=node('button',text);el.onclick=action;return el;};
async function start(){
 const data=await (await fetch('/offline/catalog')).json();
 const key='pem-offline-practice';
 const record=(kind,id,value)=>{
  try{
   const saved=JSON.parse(localStorage.getItem(key)||'{}');
   saved[kind]={...saved[kind],[id]:value};
   localStorage.setItem(key,JSON.stringify(saved));
  }catch{area.append(node('p','Não foi possível guardar a prática neste aparelho.'));}
 };
 const lists=[data.lessons,data.questions,data.cards];
 function show(mode,index=0){
  const list=lists[mode],item=list[index];
  const selector=node('select','');
  selector.setAttribute('aria-label','Escolher item');
  list.forEach((entry,i)=>selector.add(new Option(entry.title||entry.question||entry[1],String(i))));
  selector.value=String(index);
  selector.onchange=()=>show(mode,Number(selector.value));
  area.replaceChildren(selector,node('h2',item.title||item.question||item[1]));
  if(mode===0){
   for(const text of item.text)area.append(node('p',text));
   area.append(button('Marcar como lida',()=>record('read',item.id,true)));
  }
  if(mode===1){
   const answer=node('p','');
   item.options.forEach((option,i)=>area.append(button(option,()=>{record('answers',item.id,i);answer.textContent=(i===item.answer?'Acertou. ':'Revise. ')+item.feedback;})));
   area.append(answer);
  }
  if(mode===2)area.append(button('Revelar resposta',()=>area.append(node('p',item[2]))));
  area.append(button('Próximo',()=>show(mode,(index+1)%list.length)));
 }
 document.querySelectorAll('nav button').forEach((el,i)=>{el.onclick=()=>show(i);});
 show(0);
}
start().catch(()=>{area.textContent='Conecte-se para baixar o conteúdo de estudo.';});
