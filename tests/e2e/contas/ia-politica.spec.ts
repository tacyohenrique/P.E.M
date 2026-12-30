import {test,expect} from '@playwright/test';
import {SERVICOS,SENHA_ALUNO} from '../ambiente';

test('PEM-048: visitante não usa IA nem consome cota',async({request,baseURL})=>{
 await request.post(`${SERVICOS}/controle`,{data:{}});
 const response=await request.post('/api/ia',{headers:{origin:baseURL!},data:{mode:'questao',topic:'porcentagem'}});
 expect(response.status()).toBe(401);
 expect((await (await request.get(`${SERVICOS}/controle`)).json()).pedidos).toHaveLength(0);
 expect(await (await request.get(`${SERVICOS}/rest/v1/rate_limits`)).json()).toEqual([]);
});
test('PEM-016: a data futura chega ao provedor simulado com prazo calculado',async({request,baseURL})=>{
 await request.post(`${SERVICOS}/controle`,{data:{texto:'| Semana | Foco |\n|---|---|\n| 1 | Base |'}});
 const login=await request.post('/api/login',{headers:{origin:baseURL!},data:{matricula:'9900007',senha:SENHA_ALUNO}});
 expect(login.ok()).toBe(true);
 const hoje=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date()),data=new Date(Date.parse(hoje)+17*86400000).toISOString().slice(0,10);
 const resposta=await request.post('/api/ia',{headers:{origin:baseURL!},data:{mode:'plano',goal:'ENEM',date:data,hours:8,weak:'geometria'}});
 expect(resposta.ok()).toBe(true);
 expect((await resposta.json()).text).toContain('Base');
 const {pedidos}=await (await request.get(`${SERVICOS}/controle`)).json();
 expect(pedidos).toHaveLength(1);
 const contexto=pedidos[0].messages[1].content;
 expect(contexto).toContain(`Data da prova: ${data}`);
 expect(contexto).toContain('17 dia(s)');
 expect(contexto).toContain('3 semana(s)');
 expect(contexto).toContain('Não inclua tarefas posteriores');
 expect(contexto).toContain('Horas por semana: 8');
 expect(contexto).toContain('Pontos fracos: geometria');
});
