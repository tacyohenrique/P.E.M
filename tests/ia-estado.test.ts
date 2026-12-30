import {test} from 'node:test';
import assert from 'node:assert/strict';
import {EstadoTutor} from '../src/components/ia-estado';
import {groqConfigured} from '../src/lib/groq';
import {iaVisitanteDisponivel} from '../src/lib/server/ia-visitante';

test('PEM-019/048: estado da UI respeita ambos opt-ins e falha fechada, sem chamar provedor',t=>{
 const names=['AI_TUTOR_ENABLED','GROQ_API_KEY','AI_VISITOR_ENABLED','AI_VISITOR_TRUST_INGRESS','SUPABASE_URL','SUPABASE_SERVICE_ROLE_KEY','IDENTITY_HMAC_KEY'] as const;
 const original=Object.fromEntries(names.map(name=>[name,process.env[name]]));
 const originalFetch=globalThis.fetch;
 t.after(()=>{
  for(const name of names){if(original[name]===undefined)delete process.env[name];else process.env[name]=original[name];}
  globalThis.fetch=originalFetch;
 });
 let requests=0;
 globalThis.fetch=async()=>{requests++;throw Error('Fixture não pode acessar a rede.');};
 Object.assign(process.env,{GROQ_API_KEY:'chave-sintetica',SUPABASE_URL:'http://127.0.0.1:9',SUPABASE_SERVICE_ROLE_KEY:'servico-sintetico',IDENTITY_HMAC_KEY:'segredo-sintetico-com-mais-de-32-caracteres'});
 const text=()=>String(EstadoTutor({iaDisponivel:groqConfigured(),visitanteIa:iaVisitanteDisponivel()}).props.children);
 Object.assign(process.env,{AI_TUTOR_ENABLED:'false',AI_VISITOR_ENABLED:'true',AI_VISITOR_TRUST_INGRESS:'true'});
 assert.match(text(),/aguarda a validação de qualidade/);
 Object.assign(process.env,{AI_TUTOR_ENABLED:'true',AI_VISITOR_ENABLED:'false'});
 assert.match(text(),/habilitada somente para alunos/);
 Object.assign(process.env,{AI_VISITOR_ENABLED:'true',AI_VISITOR_TRUST_INGRESS:'false'});
 assert.match(text(),/habilitada somente para alunos/);
 process.env.AI_VISITOR_TRUST_INGRESS='true';
 assert.match(text(),/habilitada para visitantes.*aulas públicas/);
 delete process.env.SUPABASE_SERVICE_ROLE_KEY;
 assert.match(text(),/habilitada somente para alunos/);
 delete process.env.GROQ_API_KEY;
 assert.match(text(),/aguarda a validação de qualidade/);
 assert.match(String(EstadoTutor({iaDisponivel:false,visitanteIa:true}).props.children),/aguarda a validação de qualidade/);
 assert.equal(requests,0);
});
