import {test,expect} from '@playwright/test';

const sections=[
 ['', 'Início'],['materias','Matérias'],['aulas','Aulas'],
 ['questoes','Questões'],['enem','ENEM'],['redacao','Redação'],
 ['biblioteca','Biblioteca'],['acervo','Acervo 2026.3'],['tutor','IA Monarcas'],
 ['flashcards','Flashcards'],['perfil','Perfil'],['ordem','Ordem da Fênix'],
 ['professor','Professor'],
] as const;

test('PEM-059: cada seção pública tem título próprio',async({page})=>{
 test.setTimeout(90_000);
 for(const [id,title] of sections){
  const response=await page.goto('/demonstracao'+(id?'/'+id:''),{waitUntil:'domcontentloaded'});
  expect(response?.status()).toBe(200);
  await expect(page).toHaveTitle(`${title} — Demonstração · P.E.M`);
 }
});

test('PEM-059: prévia para crawler tem imagem PNG e resumo, e 404 está em português',async({page,request})=>{
 const headers={'user-agent':'WhatsApp/2.26.1'};
 const response=await request.get('/demonstracao/enem',{headers});
 expect(response.status()).toBe(200);
 const head=(await response.text()).split('</head>')[0];
 const tag=(property:string)=>head.match(/<meta\b[^>]*>/g)?.find(x=>x.includes(`property="${property}"`))??'';
 expect(tag('og:title')).toContain('P.E.M · MONARCAS');
 expect(tag('og:description')).toContain('Estude para o ENEM');
 expect(tag('og:image')).toContain('https://pem-monarcas.vercel.app/pem-512.png');
 expect(tag('og:image:type')).toContain('image/png');
 const image=await request.get('/pem-512.png');
 expect(image.ok()).toBeTruthy();
 expect(image.headers()['content-type']).toContain('image/png');
 expect((await image.body()).subarray(0,8).toString('hex')).toBe('89504e470d0a1a0a');
 for(const id of ['/nao-existe-pem','/demonstracao/nao-existe-pem']){
  expect((await request.get(id,{headers})).status()).toBe(404);
  await page.goto(id);
  await expect(page.getByRole('heading',{name:'Página não encontrada'})).toBeVisible();
  await expect(page.getByRole('link',{name:'Voltar ao início'})).toHaveAttribute('href','/');
 }
 await page.getByRole('link',{name:'Voltar ao início'}).click();
 await expect(page).toHaveURL(/\/$/);
});

test('PEM-017: contagem para o resultado em Brasília sem inventar a data das provas de 2027',async({page})=>{
 await page.clock.setFixedTime(new Date('2026-12-30T15:00:00Z'));
 await page.goto('/demonstracao/enem');
 const countdown=page.locator('.countdown');
 await expect(countdown.getByRole('status')).toContainText(/19\s*dias para o resultado/);
 await expect(countdown).toContainText('ENEM 2026');
 await expect(countdown).toContainText('Data ainda não divulgada pelo Inep');
 await expect(countdown.getByRole('link',{name:/Cronograma oficial/})).toHaveAttribute('href','https://www.gov.br/inep/pt-br/areas-de-atuacao/avaliacao-e-exames-educacionais/enem/orientacoes/cronograma');
});


test('PEM-035: Ordem e professor encaminham apenas ao acervo autorizado',async({page})=>{
 for(const section of ['ordem','professor']){
  await page.goto(`/demonstracao/${section}`);
  await expect(page.locator('a[href*="/drive/folders/"]')).toHaveCount(0);
  const link=page.getByRole('link',{name:'Ver materiais autorizados'});
  await expect(link).toHaveAttribute('href','/demonstracao/acervo');
  await link.click();
  await expect(page).toHaveURL(/\/demonstracao\/acervo$/);
 }
});
