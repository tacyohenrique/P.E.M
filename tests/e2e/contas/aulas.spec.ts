import {test,expect,type Page} from '@playwright/test';
import {aulas} from '../../../src/lib/aulas';
import {SERVICOS} from '../ambiente';

test.beforeEach(async({page,request,baseURL})=>{
 // Matrícula, nascimento, banco e provedor são fixtures da infraestrutura de teste.
 await request.post(`${SERVICOS}/controle`,{data:{}});
 const login=await page.request.post('/api/login',{headers:{origin:baseURL!},data:{matricula:'9900001',senha:'01/02/2009'}});
 expect(login.ok()).toBe(true);
 await page.setViewportSize({width:390,height:844});
});

test('PEM-041 e PEM-015: lista, filtros e assunto das cinco aulas no tutor do aluno',async({page})=>{
 let perguntas=0;
 page.on('request',request=>{if(request.url().endsWith('/api/ia')&&request.method()==='POST')perguntas++;});
 await page.goto('/estudar/aulas');
 await expect(page.locator('.call-list button')).toHaveCount(aulas.length);
 for(const exam of [...new Set(aulas.map(a=>a.exam))]){
  await page.getByRole('button',{name:exam,exact:true}).click();
  await expect(page.locator('.call-list button')).toHaveCount(aulas.filter(a=>a.exam===exam).length);
 }
 await page.getByRole('button',{name:'Todas',exact:true}).click();
 await expect(page.getByRole('button',{name:'CAED',exact:true})).toHaveCount(0);
 await expect(page.getByRole('button',{name:'Concurso',exact:true})).toHaveCount(0);
 for(const aula of aulas){
  await page.goto('/estudar/aulas');
  await page.locator('.call-list button').filter({hasText:aula.title}).click();
  const detail=page.getByRole('region',{name:'Aula escolhida'});
  await expect(detail.getByRole('heading',{name:aula.title,exact:true})).toBeVisible();
  await expect(detail.getByText(aula.summary,{exact:true})).toBeVisible();
  await expect(detail.getByText(aula.date,{exact:true})).toBeVisible();
  await detail.getByRole('link',{name:'Tirar dúvida sobre esta aula com o Tutor IA'}).click();
  await expect(page).toHaveURL(/\/estudar\/tutor\?assunto=/);
  await expect(page.getByLabel('Sua dúvida')).toHaveValue(`Quero entender melhor: ${aula.title}. `);
  await expect(page.getByRole('tab',{name:'Tutor de dúvidas'})).toHaveAttribute('aria-selected','true');
 }
 expect(perguntas).toBe(0);
});

async function larguraDaPagina(page:Page){
 await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
}

async function testarTabelas(page:Page){
 const tables=page.getByRole('table');
 for(const table of await tables.all()){
  await expect(table).toBeVisible();
  const resultado=await table.evaluate(el=>{
   const wrapper=el.parentElement!;
   const box=wrapper.getBoundingClientRect(),css=getComputedStyle(wrapper);
   const overflow=wrapper.scrollWidth>wrapper.clientWidth+1;
   if(overflow) wrapper.scrollLeft=wrapper.scrollWidth;
   return {within:box.left>=-1&&box.right<=window.innerWidth+1,overflow,scrollable:css.overflowX==='auto'||css.overflowX==='scroll',scrolled:wrapper.scrollLeft>0};
  });
  expect(resultado.within).toBe(true);
  if(resultado.overflow){expect(resultado.scrollable).toBe(true);expect(resultado.scrolled).toBe(true);}
 }
 return tables.count();
}

test('PEM-018: acervo, aulas e tabela de cronograma da IA cabem no celular',async({page,request})=>{
 await page.goto('/estudar/acervo');
 const folders=page.locator('.folders .folder');
 let verificadas=0;
 for(const folder of await folders.all()){
  await folder.click();
  await larguraDaPagina(page);
  verificadas+=await testarTabelas(page);
 }
 expect(verificadas).toBeGreaterThan(0);
 await page.goto('/estudar/aulas');
 await larguraDaPagina(page);
 await page.locator('.call-list button').last().click();
 await expect(page.getByRole('region',{name:'Aula escolhida'})).toBeVisible();
 await larguraDaPagina(page);
 await page.getByRole('link',{name:'Tirar dúvida sobre esta aula com o Tutor IA'}).click();
 await expect(page.getByLabel('Sua dúvida')).not.toHaveValue('');
 await larguraDaPagina(page);
 await request.post(`${SERVICOS}/controle`,{data:{texto:'| Semana | Objetivo | Matemática | Linguagens | Ciências | Humanidades | Revisão | Exercícios |\n| --- | --- | --- | --- | --- | --- | --- | --- |\n| 1 | Revisão | Geometria | Interpretação | Ecologia | História | Resumos | Questões |'}});
 await page.getByRole('tab',{name:'Cronograma com IA'}).click();
 await page.getByRole('button',{name:'Gerar meu cronograma'}).click();
 await expect(page.getByRole('log',{name:'Cronograma'}).getByRole('table')).toBeVisible();
 await larguraDaPagina(page);
 expect(await testarTabelas(page)).toBeGreaterThan(0);
});
