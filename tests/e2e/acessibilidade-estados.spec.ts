import {test,expect} from '@playwright/test';
import {abrir,areas,auditoria,conferir,concluir} from './acessibilidade-matriz';

for(const width of [360,1280])test(`PEM-065 público: rotas, estados e teclado ${width}px`,async({page})=>{
 test.setTimeout(240000);
 await page.setViewportSize({width,height:844});
 const a=auditoria();
 for(const path of ['/','/?area=admin','/privacidade','/offline','/rota-inexistente','/demonstracao',...areas.map(area=>'/demonstracao/'+area)]){
  await abrir(page,path);await conferir(page,a,path);
 }
 await abrir(page,'/demonstracao/materias?aula=aula-26');await conferir(page,a,'leitura de assunto');
 await abrir(page,'/demonstracao/questoes');await page.locator('.options button').first().click();await expect(page.locator('.answer-feedback')).toBeVisible();await conferir(page,a,'questão respondida');
 await abrir(page,'/demonstracao/flashcards');await page.getByRole('button',{name:'Revelar resposta',exact:true}).click();await conferir(page,a,'flashcard revelado');
 await abrir(page,'/demonstracao/enem');
 for(const label of ['Videoaulas','Questões ENEM','Simulado']){await page.getByRole('button',{name:label,exact:true}).click();await conferir(page,a,'ENEM '+label);}
 await abrir(page,'/demonstracao/redacao');
 for(const label of ['Escrever e revisar','Minhas versões']){await page.getByRole('button',{name:label,exact:true}).click();await conferir(page,a,'redação '+label);}
 if(width<760){await abrir(page,'/demonstracao');await page.getByRole('button',{name:'Abrir menu'}).click();await expect(page.locator('.sidebar')).toHaveClass(/open/);await conferir(page,a,'menu aberto');}
 concluir(a);
});
