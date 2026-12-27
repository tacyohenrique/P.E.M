import {test,expect} from '@playwright/test';
test('a página de privacidade abre pelo login, pelo menu e pela IA',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 const titulo=page.getByRole('heading',{level:1,name:'O que fica guardado sobre você.'});
 await page.goto('/');await page.getByRole('link',{name:'O que o P.E.M guarda sobre você'}).click();await expect(titulo).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await page.goto('/demonstracao');await page.getByRole('button',{name:'Abrir menu'}).click();await page.getByRole('link',{name:'Privacidade',exact:true}).click();await expect(titulo).toBeVisible();
 await page.goto('/demonstracao/tutor');await expect(page.getByText('Não escreva nome, telefone nem outro dado pessoal.',{exact:false})).toBeVisible();await page.getByRole('link',{name:'Ler sobre privacidade'}).click();await expect(titulo).toBeVisible();
});
