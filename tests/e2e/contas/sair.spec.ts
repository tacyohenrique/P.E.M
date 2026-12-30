import {test,expect,type Page} from '@playwright/test';
import {readFile} from 'node:fs/promises';
import {SERVICOS} from '../ambiente';
test.beforeEach(async({page,request})=>{
 await request.post(`${SERVICOS}/controle`,{data:{}});
 await page.goto('/');await page.getByLabel('Matrícula',{exact:true}).fill('9900001');await page.getByLabel('Senha',{exact:true}).fill('01/02/2009');await page.getByRole('button',{name:'Entrar para estudar'}).click();await expect(page).toHaveURL(/\/estudar$/);
 await page.goto('/estudar/materias?aula=aula-1');await expect(page.locator('#main')).toHaveAttribute('aria-busy','false');await page.getByLabel('Suas anotações').fill('Anotação que não pode ficar no laboratório.');
 if(process.env.PEM_TURMA_STORAGE==='true'){
  await expect.poll(async()=> (await (await page.request.get('/api/progress')).json()).progress?.notes?.['aula-1']??'').toContain('laboratório');
 }
 await page.goto('/estudar/redacao');await page.getByRole('button',{name:'Escrever e revisar'}).click();await page.getByLabel('Tema da redação').fill('Tema fictício');await page.getByLabel('Seu texto',{exact:true}).fill('Texto fictício.');await page.getByRole('button',{name:'Salvar versão'}).click();await expect(page.getByText(process.env.PEM_TURMA_STORAGE === 'true' ? 'Versão salva na sua conta.' : 'Versão salva neste navegador.', {exact:true})).toBeVisible();
 await page.goto('/estudar/tutor');await page.getByLabel('Sua dúvida').fill('Pergunta particular');await page.getByRole('button',{name:'Enviar pergunta'}).click();await expect(page.locator('.chat-message.assistant')).toBeVisible();
});
const guardado=(page:Page)=>page.evaluate(()=>JSON.stringify([{...localStorage},{...sessionStorage}]));

test('baixa o arquivo, apaga tudo e sai',async({page})=>{
 await page.getByRole('button',{name:'Sair',exact:true}).click();
 const espera=page.waitForEvent('download');await page.getByRole('button',{name:'Baixar meus dados antes'}).click();const caminho=await (await espera).path();
 const dados=JSON.parse(await readFile(caminho,'utf8'));expect(dados.progress.notes['aula-1']).toContain('laboratório');expect(dados.redacoes[0].theme).toBe('Tema fictício');
 await page.getByRole('button',{name:'Apagar e sair'}).click();await expect(page.getByRole('heading',{name:'Bom ter você aqui.'})).toBeVisible();
 const resto=await guardado(page);for(const texto of ['laboratório','Tema fictício','Pergunta particular'])expect(resto).not.toContain(texto);
 await page.goto('/estudar');await expect(page).toHaveURL(/\/$/);
});
test('cancelar não sai; sair sem apagar mantém os estudos, mas não a conversa com a IA',async({page})=>{
 await page.getByRole('button',{name:'Sair',exact:true}).click();await page.getByRole('button',{name:'Cancelar'}).click();await expect(page.getByRole('dialog')).toHaveCount(0);expect(page.url()).toContain('/estudar/tutor');
 await page.route('**/api/logout',rota=>rota.abort());await page.getByRole('button',{name:'Sair',exact:true}).click();await page.getByRole('button',{name:'Apagar e sair'}).click();await expect(page.getByRole('alert').filter({hasText:'nada foi apagado'})).toBeVisible();expect(await guardado(page)).toContain('laboratório');
 await page.unroute('**/api/logout');await page.getByRole('button',{name:'Sair sem apagar'}).click();await expect(page.getByRole('heading',{name:'Bom ter você aqui.'})).toBeVisible();
 const resto=await guardado(page);expect(resto).toContain('laboratório');expect(resto).toContain('Tema fictício');expect(resto).not.toContain('Pergunta particular');
});
