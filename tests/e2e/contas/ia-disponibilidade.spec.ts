import {test,expect} from '@playwright/test';

// O servidor de contas do CI já usa exclusivamente serviços/chaves fictícios.
const visitanteHabilitado=process.env.PEM_VISITOR_IA_TESTS==='1';
test('PEM-019/048: IA habilitada respeita opt-in separado de visitante',async({page})=>{
 const chamadas:string[]=[];
 page.on('request',req=>{if(/\/api\/(?:ia|chat)(?:[/?]|$)/.test(req.url()))chamadas.push(req.url());});
 const estado=visitanteHabilitado?'Neste ambiente, a IA também está habilitada para visitantes.':'Neste ambiente, a IA está habilitada somente para alunos.';
 await page.goto('/demonstracao/professor');
 await expect(page.getByText(estado,{exact:false})).toBeVisible();
 if(visitanteHabilitado)await expect(page.getByText(estado,{exact:false})).toContainText('A busca usa apenas aulas públicas');
 else await expect(page.getByText('Visitantes não chamam o provedor.',{exact:false})).toBeVisible();
 await expect(page.getByText('está liberada',{exact:false})).toHaveCount(0);
 await page.getByRole('link',{name:/IA Monarcas/}).click();
 await expect(page.getByText(estado,{exact:false})).toBeVisible();
 if(visitanteHabilitado){
  await expect(page.getByRole('button',{name:'Enviar pergunta'})).toBeDisabled();
  await expect(page.getByText('perfil do navegador',{exact:false})).toBeVisible();
 }else await expect(page.getByRole('button',{name:'Enviar pergunta'})).toHaveCount(0);
 // Navegação e leitura jamais enviam uma pergunta, mesmo com o opt-in habilitado.
 expect(chamadas).toEqual([]);
});
