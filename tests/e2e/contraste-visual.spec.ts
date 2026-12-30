import {test,expect} from '@playwright/test';
import {abrir} from './acessibilidade-matriz';
import {capturaContraste,contrastePixels,medirLogin} from './contraste-pixels';

for(const width of [360,1280])test(`PEM-065 fundos reais: login, placeholders e videoaulas ${width}px`,async({page},info)=>{
 test.setTimeout(120000);
 await page.setViewportSize({width,height:844});
 await abrir(page,'/');await medirLogin(page,width,'publico',info);
 await abrir(page,'/?area=admin');await medirLogin(page,width,'admin',info);
 await abrir(page,'/demonstracao/aulas');
 const placeholders=page.locator('.call-card .call-ph');
 expect(await placeholders.count()).toBeGreaterThan(0);
 await capturaContraste(page.locator('.call-card').first(),'aula',info);
 for(let i=0;i<await placeholders.count();i++)await contrastePixels(placeholders.nth(i),`.call-ph[${i}]`,info);
 await abrir(page,'/demonstracao/enem');
 await page.getByRole('button',{name:'Videoaulas',exact:true}).click();
 const videos=page.locator('.video-cover > span');
 expect(await videos.count()).toBeGreaterThan(0);
 await capturaContraste(page.locator('.video-cover').first(),'video',info);
 for(let i=0;i<await videos.count();i++)await contrastePixels(videos.nth(i),`.video-cover[${i}]`,info);
});
