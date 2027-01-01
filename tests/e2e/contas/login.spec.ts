import {test,expect,type Page} from '@playwright/test';
import {SERVICOS,SENHA_ADMIN,SENHA_ALUNO} from '../ambiente';
const NASCIMENTO='01/02/2009';
test.beforeEach(async({request})=>{await request.post(`${SERVICOS}/controle`,{data:{}});});
async function entrar(page:Page,matricula:string,senha:string,botao='Entrar para estudar'){
 await page.getByLabel('Matrícula',{exact:true}).fill(matricula);await page.getByLabel('Senha',{exact:true}).fill(senha);await page.getByRole('button',{name:botao}).click();
}
/** Chamada direta, para simular muita gente em redes diferentes. */
const tentar=(page:Page,matricula:string,senha:string,ip:string,area='student')=>page.request.post('/api/login',{headers:{origin:new URL(page.url()).origin,'x-forwarded-for':ip},data:{matricula,senha,area}});

test('data de nascimento abre a conta da turma, e a página inicial leva direto ao portal',async({page})=>{
 await page.goto('/');await entrar(page,'9900001',NASCIMENTO);
 await expect(page).toHaveURL(/\/estudar$/);await expect(page.locator('.topbar')).toContainText('Olá, Ana · 3º A DS');
 await page.goto('/');await expect(page).toHaveURL(/\/estudar$/);
});
test('senha pessoal de quem já ativou a conta continua abrindo o progresso dela',async({page})=>{
 await page.goto('/');await entrar(page,'9900001',SENHA_ALUNO);
 await expect(page).toHaveURL(/\/estudar$/);await expect(page.locator('.topbar')).toContainText('Sincronizado com sua conta');
 await page.goto('/estudar/materias?aula=aula-1');await expect(page.getByLabel('Suas anotações')).toHaveValue('Anotação da conta pessoal.');
});
test('cadastro incompleto, conta bloqueada, outra turma e senha errada recebem a mesma resposta',async({page})=>{
 await page.goto('/');
 const respostas=new Set<string>();let ip=0;
 for(const matricula of ['9900003','9900004','9900005','9900006','9999999'])for(const senha of [NASCIMENTO,'00/00/0000','Qualquer-Senha-1']){const r=await tentar(page,matricula,senha,`10.1.0.${++ip}`);respostas.add(`${r.status()} ${await r.text()}`);}
 for(const senha of ['02/02/2009','Senha-Errada-123']){const r=await tentar(page,'9900001',senha,`10.1.0.${++ip}`);respostas.add(`${r.status()} ${await r.text()}`);}
 expect([...respostas]).toEqual(['401 {"error":"Confira a matrícula e a senha."}']);
 await entrar(page,'9900003','00/00/0000');await expect(page.getByText('Confira a matrícula e a senha.')).toBeVisible();
});
test('quem recebeu um código cria a senha pessoal e entra com ela',async({page,browser})=>{
 const admin=await (await browser.newContext()).newPage();
 await admin.goto('/?area=admin');await entrar(admin,'9900001',SENHA_ADMIN,'Entrar na administração');await expect(admin).toHaveURL(/\/admin$/);
 await admin.locator('.resource-list>div',{hasText:'Bruno Teste'}).getByRole('button').click();
 const codigo=await admin.getByRole('region',{name:'Código individual gerado'}).locator('code').innerText();await admin.context().close();
 await page.goto('/');await page.getByRole('button',{name:'Tenho um código para criar minha senha pessoal'}).click();
 await page.getByLabel('Matrícula',{exact:true}).fill('9900002');await page.getByLabel('Código de ativação ou recuperação').fill(codigo);await page.getByLabel('Crie uma senha pessoal').fill('Nova-Senha-de-Teste-2');
 await page.getByRole('button',{name:'Definir senha'}).click();await expect(page.getByText('Senha definida.',{exact:false})).toBeVisible();
 const again=await page.request.post('/api/activate',{headers:{origin:new URL(page.url()).origin},data:{matricula:'9900002',code:codigo,senha:'Outra-Senha-de-Teste-3'}});
 expect(again.status()).toBe(400); // A consumed activation code cannot change the password twice.
 await entrar(page,'9900002','Nova-Senha-de-Teste-2');await expect(page).toHaveURL(/\/estudar$/);
});
test('de aluno para administração sem sair antes, e de volta',async({page})=>{
 await page.goto('/');await entrar(page,'9900001',NASCIMENTO);await expect(page).toHaveURL(/\/estudar$/);
 await page.goto('/admin');await expect(page).toHaveURL(/\/\?area=admin$/);
 await entrar(page,'9900001',SENHA_ADMIN,'Entrar na administração');await expect(page).toHaveURL(/\/admin$/);
 await expect(page.getByRole('heading',{name:'Acompanhar os acessos.'})).toBeVisible();
 await page.goto('/');await expect(page).toHaveURL(/\/admin$/);
 await page.getByRole('button',{name:'Sair da administração'}).click();await expect(page).toHaveURL(/\/$/);
 await entrar(page,'9900001',NASCIMENTO);await expect(page).toHaveURL(/\/estudar$/);
 expect((await page.request.get('/api/admin')).status()).toBe(403);
});
test('a turma inteira entra pela mesma rede, e entrar várias vezes não bloqueia ninguém',async({page})=>{
 await page.goto('/');
 for(let i=1;i<=40;i++)expect((await tentar(page,String(9901000+i),NASCIMENTO,'10.2.0.1')).status(),`aluno ${i}`).toBe(200);
 for(let i=0;i<12;i++)expect((await tentar(page,'9900001',SENHA_ADMIN,'10.2.0.1','admin')).status(),`entrada ${i+1} do painel`).toBe(200);
});
test('tentativas erradas param na conta e na rede, e o aviso manda esperar',async({page})=>{
 await page.goto('/');
 for(let i=0;i<8;i++)expect((await tentar(page,'9901001','03/03/2009',`10.3.0.${i}`)).status()).toBe(401);
 const conta=await tentar(page,'9901001',NASCIMENTO,'10.3.1.1');expect(conta.status()).toBe(429);expect((await conta.json()).error).toMatch(/Espere 15 minutos/);
 expect((await tentar(page,'9901002',NASCIMENTO,'10.3.1.1')).status()).toBe(200);
 for(let i=0;i<60;i++)expect((await tentar(page,String(9902000+i),NASCIMENTO,'10.3.2.2')).status()).toBe(401);
 expect((await tentar(page,'9901003',NASCIMENTO,'10.3.2.2')).status()).toBe(429);
 expect((await tentar(page,'9901003',NASCIMENTO,'10.3.2.3')).status()).toBe(200);
 // o painel não revela quais matrículas são de administrador
 for(let i=0;i<8;i++)expect((await tentar(page,'9909999','Errada-123456',`10.3.3.${i}`,'admin')).status()).toBe(401);
 expect((await tentar(page,'9909999','Errada-123456','10.3.4.1','admin')).status()).toBe(429);
});

test('ativação mantém os mesmos limites e respostas para matrículas sintéticas presentes e ausentes',async({request,baseURL})=>{
 const headers={origin:baseURL!};
 for(const area of ['student','admin']){
  for(let i=0;i<6;i++){
   const submit=(matricula:string)=>request.post('/api/activate',{headers,data:{area,matricula,code:'codigo-ficticio-invalido',senha:'Apenas-Homologacao-2026!'}});
   const [a,b]=await Promise.all([submit('9900001'),submit('9999999')]);
   expect([a.status(),await a.json()]).toEqual([b.status(),await b.json()]);
   expect(a.status()).toBe(i<5?400:429);
  }
 }
});

test('não confirma ativação sem concluir o cadastro ou o pedido fictício',async({request,baseURL})=>{
 const headers={origin:baseURL!}; const matricula='9900007';
 expect((await request.post('/api/login',{headers,data:{area:'admin',matricula:'9900001',senha:SENHA_ADMIN}})).ok()).toBe(true);
 const {roster}=await (await request.get('/api/admin')).json();
 const {identifier}=roster.find((r:{matricula:string})=>r.matricula===matricula);
 for(const falhaFechamento of ['cadastro','pedido']){
  const issued=await request.post('/api/admin',{headers,data:{identifier}});
  expect(issued.status()).toBe(200);
  const {code}=await issued.json();
  await request.post(SERVICOS+'/controle',{data:{falhaFechamento}});
  const r=await request.post('/api/activate',{headers,data:{matricula,code,senha:SENHA_ALUNO}});
  expect(r.status()).toBe(503);expect(await r.json()).not.toHaveProperty('ok');
 }
 await request.post(SERVICOS+'/controle',{data:{}});
});
