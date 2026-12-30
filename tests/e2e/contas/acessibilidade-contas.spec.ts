import {test,expect} from '@playwright/test';
import {abrir,areas,auditoria,conferir,concluir} from '../acessibilidade-matriz';
import {SERVICOS,SENHA_ALUNO,SENHA_ADMIN} from '../ambiente';

// Credentials and test service addresses come exclusively from the existing synthetic fixture.
for(const width of [360,1280]){
 for(const role of ['turma','aluno','admin'] as const)test(`PEM-065 conta fictícia ${role}: ${width}px`,async({page,request,baseURL})=>{
  test.setTimeout(240000);
  expect(new URL(baseURL!).hostname).toMatch(/^(localhost|127\.0\.0\.1)$/);
  expect((await request.post(`${SERVICOS}/controle`,{data:{}})).ok()).toBe(true);
  await page.setViewportSize({width,height:844});
  const a=auditoria();
  const senha=role==='turma'?'01/02/2009':role==='aluno'?SENHA_ALUNO:SENHA_ADMIN;
  const login=await page.request.post('/api/login',{headers:{origin:baseURL!},data:{matricula:'9900001',senha,area:role==='admin'?'admin':'student'}});
  expect(login.status()).toBe(200);
  if(role==='admin'){
   expect((await request.post(`${SERVICOS}/controle/admin`,{data:{matriculas:['9900007']}})).ok()).toBe(true);
   expect((await request.post('/api/recovery',{headers:{origin:baseURL!},data:{matricula:'9900007'}})).ok()).toBe(true);
   await abrir(page,'/admin');await expect(page.getByRole('heading',{name:'Acompanhar os acessos.'})).toBeVisible();await expect(page.locator('.resource-list>div').first()).toBeVisible();await conferir(page,a,'painel admin');
   await page.getByLabel('Mostrar').selectOption('recuperar');await page.getByLabel('Buscar aluno').fill('9900007');await expect(page.locator('.resource-list>div')).toHaveCount(1);await expect(page.locator('.resource-list>div').first()).not.toContainText('Código válido');await conferir(page,a,'admin recuperação');
   await page.locator('.resource-list>div').first().getByRole('button').click();await expect(page.getByRole('region',{name:'Código individual gerado'})).toBeVisible();await conferir(page,a,'admin código fictício');
  }else{
   for(const route of ['/estudar',...areas.filter(area=>area!=='professor').map(area=>'/estudar/'+area)]){
    await abrir(page,route);expect(new URL(page.url()).pathname).toBe(route);await conferir(page,a,role+' '+route);
   }
   await abrir(page,'/estudar/redacao');await page.getByRole('button',{name:'Escrever e revisar',exact:true}).click();await conferir(page,a,role+' edição redação');
   await abrir(page,'/estudar/tutor');await expect(page.getByRole('tab',{name:'Cronograma com IA'})).toBeVisible();await page.getByRole('tab',{name:'Cronograma com IA'}).click();await conferir(page,a,role+' cronograma');
  }
  concluir(a);
 });
 test(`PEM-065 login fictício: erro e modos ${width}px`,async({page,request,baseURL})=>{
  test.setTimeout(120000);
  expect(new URL(baseURL!).hostname).toMatch(/^(localhost|127\.0\.0\.1)$/);
  expect((await request.post(`${SERVICOS}/controle`,{data:{}})).ok()).toBe(true);
  await page.setViewportSize({width,height:844});const a=auditoria();
  await abrir(page,'/');await page.getByLabel('Matrícula',{exact:true}).fill('9900001');await page.getByLabel('Senha',{exact:true}).fill('00/00/0000');await page.getByRole('button',{name:'Entrar para estudar'}).click();await expect(page.getByText('Confira a matrícula e a senha.')).toBeVisible();await conferir(page,a,'login erro');
  await abrir(page,'/');await page.getByRole('button',{name:'Tenho um código para criar minha senha pessoal'}).click();await conferir(page,a,'ativação');
  await abrir(page,'/');await page.getByRole('button',{name:'Solicitar um código de recuperação'}).click();await conferir(page,a,'recuperação');
  concluir(a);
 });
}
