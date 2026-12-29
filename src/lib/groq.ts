// Server only. Cliente Groq (API compatível com OpenAI). A chave fica em GROQ_API_KEY.
const URL=process.env.GROQ_URL||'https://api.groq.com/openai/v1/chat/completions';
const MODELS=()=>[process.env.GROQ_MODEL,'llama-3.3-70b-versatile','openai/gpt-oss-120b','llama-3.1-8b-instant'].filter(Boolean) as string[];
export const groqConfigured=()=>process.env.AI_TUTOR_ENABLED==='true'&&Boolean(process.env.GROQ_API_KEY);
export type ChatMessage={role:'system'|'user'|'assistant';content:string};
export class DemorouDemais extends Error{}
// Espera total, somando todos os modelos: quem pergunta não fica mais do que isso olhando para a tela.
const ESPERA=()=>Number(process.env.GROQ_WAIT_MS)||40000;
/** `signal`: se a pessoa cancelar ou fechar a página, o pedido ao Groq para junto. */
export async function groqChat(messages:ChatMessage[],{maxTokens=900,temperature=0.4,json=false,signal}:{maxTokens?:number;temperature?:number;json?:boolean;signal?:AbortSignal}={}):Promise<string>{
 if(!groqConfigured())throw Error('IA não configurada.');
 const total=ESPERA(),prazo=AbortSignal.timeout(total),parar=signal?AbortSignal.any([signal,prazo]):prazo;
 let last:unknown;
 for(const model of MODELS()){
  if(parar.aborted)break;
  try{
   const r=await fetch(URL,{method:'POST',headers:{Authorization:`Bearer ${process.env.GROQ_API_KEY}`,'Content-Type':'application/json'},body:JSON.stringify({model,messages,max_tokens:maxTokens,temperature,...(json?{response_format:{type:'json_object'}}:{})}),signal:AbortSignal.any([parar,AbortSignal.timeout(total*0.6)])});
   if(!r.ok){last=Error(`Groq ${r.status}`);continue;}
   const data=await r.json();const text=data?.choices?.[0]?.message?.content;
   if(typeof text==='string'&&text.trim())return text.replace(/<think>[\s\S]*?<\/think>/gi,'').trim();
  }catch(e){last=e;}
 }
 if(prazo.aborted)throw new DemorouDemais('A IA passou do tempo.');
 throw last instanceof Error?last:Error('IA indisponível.');
}
