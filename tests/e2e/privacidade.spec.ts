import {test,expect} from '@playwright/test';
test('a página de privacidade abre pelo login, pelo menu e pela IA',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 const titulo=page.getByRole('heading',{level:1,name:'O que fica guardado sobre você.'});
 await page.goto('/');await page.getByRole('link',{name:'O que o P.E.M guarda sobre você'}).click();await expect(titulo).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await page.goto('/demonstracao');await page.getByRole('button',{name:'Abrir menu'}).click();await page.getByRole('link',{name:'Privacidade',exact:true}).click();await expect(titulo).toBeVisible();
 await page.goto('/demonstracao/tutor');await expect(page.getByText('Não escreva nome, telefone nem outro dado pessoal.',{exact:false})).toBeVisible();await page.getByRole('link',{name:'Ler sobre privacidade'}).click();await expect(titulo).toBeVisible();
});

test('PEM-055: distingue estudos locais, armazenamento opcional, fornecedores e pedido de exclusão',async({page})=>{
 await page.goto('/privacidade');
 await expect(page).toHaveTitle('Privacidade · P.E.M');
 await expect(page.getByText(/o Supabase é o serviço de autenticação/)).toBeVisible();
 await expect(page.getByText(/o identificador técnico da conta, o primeiro nome/)).toBeVisible();
 await expect(page.getByText(/Esse cookie não contém matrícula, data de nascimento nem senha/)).toBeVisible();
 await expect(page.getByText(/Não há prazo automático de exclusão divulgado para a conta, o perfil e os registros de recuperação/)).toBeVisible();
 await expect(page.getByText(/Na demonstração, sair não apaga os estudos do navegador/)).toBeVisible();
 await expect(page.getByText(/Essa opção não apaga o que já foi sincronizado nem as cópias em outros aparelhos/)).toBeVisible();
 await expect(page.getByText(/somente quando a sincronização estiver habilitada/)).toBeVisible();
 await expect(page.getByText(/A prática sem internet fica separada neste aparelho/)).toBeVisible();
 await expect(page.getByRole('link',{name:'política de dados da Groq'})).toBeVisible();
 await expect(page.getByRole('link',{name:'política de privacidade da Cloudflare'})).toBeVisible();
 await expect(page.getByText(/o banco pode manter a resposta ou o feedback/)).toBeVisible();
 await expect(page.getByText(/o vencimento não garante que a linha antiga seja apagada automaticamente/)).toBeVisible();
 await expect(page.getByText(/Não há botão de exclusão da conta pelo aluno/)).toBeVisible();
});
