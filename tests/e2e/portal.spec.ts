import {test,expect} from '@playwright/test';
import {readFileSync} from 'node:fs';
import {optionOrder} from '../../src/lib/answer-order.mjs';
const catalog=JSON.parse(readFileSync('content/catalog.json','utf8'));
test('demo: study, notes, questions, flashcards, ENEM and writing stay functional',async({page})=>{
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('/');await expect(page.getByRole('heading',{name:'Bom ter você aqui.'})).toBeVisible();await expect(page.locator('.login-form-wrap>.seal')).toHaveText('P');await expect(page.locator('.login-form-wrap>.seal svg')).toHaveCount(0);
 await page.getByRole('link',{name:'Explorar demonstração'}).click();await expect(page.locator('.home-hero')).toBeVisible();
 await page.getByRole('link',{name:'Matérias',exact:true}).click();await expect(page.locator('.subject-tile')).toHaveCount(12);
 await page.getByRole('button',{name:/MATEMÁTICA|Matemática/}).click();await expect(page.locator('.lesson-list button')).toHaveCount(catalog.lessons.filter((item:{subject:string})=>item.subject==='MATEMÁTICA').length);
 await page.locator('.lesson-list button').filter({hasText:'Funções circulares: seno e cosseno'}).click();await page.getByLabel('Suas anotações').fill('Revisar radianos no próximo estudo.');await page.getByLabel('Consigo explicar este assunto').check();
 await page.getByRole('button',{name:'Voltar aos assuntos'}).click();await page.locator('.lesson-list button').filter({hasText:'Funções circulares: seno e cosseno'}).click();await expect(page.getByLabel('Suas anotações')).toHaveValue('Revisar radianos no próximo estudo.');
 await page.getByRole('link',{name:'Questões',exact:true}).click();await page.getByLabel('Matéria das questões').selectOption('FÍSICA');await page.locator('.options button').first().click();await expect(page.locator('.answer-feedback')).toBeVisible();page.once('dialog',dialog=>dialog.accept());await page.getByRole('button',{name:'Refazer seleção'}).click();await expect(page.locator('.answer-feedback')).toHaveCount(0);
 await page.getByRole('link',{name:'Flashcards',exact:true}).click();await page.getByRole('button',{name:'Revelar resposta',exact:true}).click();await expect(page.locator('.flashcard>span')).toHaveText('RESPOSTA');
 await page.getByRole('link',{name:'Biblioteca',exact:true}).click();await expect(page.locator('.resource-list>div')).toHaveCount(25);
 await page.getByRole('link',{name:'ENEM',exact:true}).click();await expect(page.locator('.roadmap>article')).toHaveCount(9);await page.getByRole('button',{name:'Videoaulas',exact:true}).click();await expect(page.locator('.video-grid article')).toHaveCount(29);await page.getByRole('button',{name:'Questões ENEM',exact:true}).click();await page.locator('.options button').first().click();await expect(page.locator('.answer-feedback')).toBeVisible();
 await page.getByRole('link',{name:'Redação',exact:true}).click();await expect(page.locator('.writing-lessons details')).toHaveCount(8);await page.getByRole('button',{name:'Escrever e revisar'}).click();await page.getByLabel('Tema da redação').fill('Acesso à leitura');await page.getByLabel('Seu texto',{exact:true}).fill('Uma versão de teste para conferir o salvamento do rascunho.');await page.getByRole('button',{name:'Salvar versão',exact:true}).click();await expect(page.getByText('Versão salva neste navegador.',{exact:true})).toBeVisible();await page.getByRole('button',{name:'Minhas versões'}).click();await expect(page.getByRole('heading',{name:'Acesso à leitura',exact:true})).toBeVisible();
 expect(errors).toEqual([]);
});
test('public preview never authorizes private APIs or AI',async({request})=>{for(const path of ['/api/progress','/api/essays','/api/admin']){const r=await request.get(path);expect([401,403]).toContain(r.status());}const r=await request.post('/api/login',{data:{matricula:'00000',senha:'invalid'},headers:{origin:'https://foreign.test'}});expect(r.ok()).toBeFalsy();});
test('mobile pages have no horizontal overflow',async({page})=>{await page.setViewportSize({width:390,height:844});for(const path of ['/','/demonstracao','/demonstracao/materias','/demonstracao/enem','/demonstracao/redacao']){await page.goto(path);await expect(page.locator('main')).toBeVisible();expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();}});

test('demo cannot call AI endpoints even with a same-origin request',async({request,baseURL})=>{const origin=new URL(baseURL!).origin;for(const path of ['/api/chat','/api/essays/review']){const response=await request.post(path,{headers:{origin},data:{message:'teste'}});expect(response.status()).toBe(401);}});

test('caderno preserva seis erros ao refazer e remove apenas dois acertos',async({page})=>{
 const questions: number[]=catalog.quiz.slice(0,6).map((row:unknown[])=>Number(row[3]));
 const button=(name:string)=>page.getByRole('button',{name,exact:true});
 const options=page.locator('.options button');
 await page.goto('/demonstracao/questoes');
 await expect(options.first()).toBeVisible();
 for(const [index,answer] of questions.entries()){
  await options.nth(optionOrder(index,answer).indexOf(answer===0?1:0)).click();
  await expect(page.locator('.answer-feedback')).toBeVisible();
  if(index<5)await button('Próxima questão').click();
 }
 await button('Caderno de erros').click();
 await expect(page.getByText(/Questão 1 de 6/)).toBeVisible();
 await expect(options.first()).toBeEnabled();
 page.once('dialog',async dialog=>{expect(dialog.message()).toContain('6 respostas');await dialog.dismiss();});
 await button('Refazer seleção').click();
 await expect(page.locator('.answer-feedback')).toBeVisible();
 page.once('dialog',dialog=>dialog.accept());
 await button('Refazer seleção').click();
 await expect(page.locator('.answer-feedback')).toHaveCount(0);
 await page.reload();
 await expect(button("Caderno de erros")).toHaveAttribute("aria-pressed","true");
 await expect(page.getByText(/Questão 1 de 6/)).toBeVisible();
 for(const [index,answer] of questions.slice(0,2).entries()){
  await options.nth(optionOrder(index,answer).indexOf(answer)).click();
  await expect(page.getByText(new RegExp('Questão 1 de '+(5-index)))).toBeVisible();
 }
 await button('Caderno de erros').click();
 page.once('dialog',async dialog=>{expect(dialog.message()).toContain('2 respostas');await dialog.dismiss();});
 await button('Refazer seleção').click();
 await expect(page.locator('.answer-feedback')).toBeVisible();
});

test('progresso anterior preserva a alternativa original e a correção',async({page})=>{
 const lesson=catalog.lessons.find((item:{id:string})=>item.id==='aula-15');
 const original=catalog.quiz[0];
 await page.addInitScript(({id,answer})=>{
  localStorage.setItem('pem-v2-progress-demo',JSON.stringify({answers:{'trimestre-0':answer,['lesson-'+id]:0}}));
 },{id:lesson.id,answer:original[3]});
 await page.goto('/demonstracao/questoes');
 await expect(page.locator('.options .correct')).toContainText(original[2][original[3]]);
 await expect(page.locator('.answer-feedback')).toContainText('Acertou');
 await page.goto('/demonstracao/materias');
 await page.getByRole('button',{name:/MATEMÁTICA|Matemática/}).click();
 await page.locator('.lesson-list button').filter({hasText:'Funções circulares: seno e cosseno'}).click();
 await expect(page.locator('.options .wrong')).toContainText(lesson.options[0]);
 await expect(page.locator('.options .correct')).toContainText(lesson.options[lesson.answer]);
});
