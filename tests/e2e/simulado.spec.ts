import {test,expect} from '@playwright/test';
import {readFileSync} from 'node:fs';
import {optionOrder} from '../../src/lib/answer-order.mjs';
const {quiz}=JSON.parse(readFileSync('content/catalog.json','utf8'));
const questoes=quiz.map(([materia,,,answer]:[string,string,string[],number],i:number)=>({
  dia:['MATEMÁTICA','FÍSICA','QUÍMICA','BIOLOGIA'].includes(materia)?1:0,
  answer,order:optionOrder(i,answer),
}));
const provas=[0,1].map(dia=>questoes.filter((q:{dia:number})=>q.dia===dia));

test.use({viewport:{width:390,height:844}});
test('PEM-029: dois dias, recarga, cartão-resposta e correção',async({page})=>{
  test.setTimeout(90000);
  await page.clock.install({time:new Date('2026-12-30T12:00:00Z')});
  const abrir=async()=>{
    await page.getByRole('button',{name:'Simulado',exact:true}).click();
    await expect(page.locator('#main')).toHaveAttribute('aria-busy','false');
  };
  await page.goto('/demonstracao/enem');
  await abrir();
  for(const [dia,banco] of provas.entries()){
    await page.getByRole('button',{name:'Dia '+(dia+1),exact:true}).click();
    await page.getByRole('button',{name:'Iniciar dia '+(dia+1)}).click();
    for(const [i,q] of banco.entries()){
      const resposta=i===0?(q.answer+1)%q.order.length:q.answer;
      await page.getByRole('radio').nth(q.order!.indexOf(resposta)).check();
      if(dia===0&&i===0){
        await page.getByLabel(/Redação ·/).fill('Texto de teste');
        await page.clock.fastForward(120000);
        await page.reload();
        await abrir();
        await expect(page.getByLabel(/Redação ·/)).toHaveValue('Texto de teste');
        await expect(page.getByRole('radio',{checked:true})).toHaveCount(1);
        const tempo=await page.getByRole('timer').innerText();
        const [h,m,seg]=tempo.slice(-8).split(':').map(Number);
        expect(h*3600+m*60+seg).toBeLessThanOrEqual(328*60);
        expect(h*3600+m*60+seg).toBeGreaterThan(327*60);
      }
      if(i+1<banco.length)await page.getByRole('button',{name:'Próxima'}).click();
    }
    await expect(page.getByText('Cartão-resposta · '+banco.length+' de '+banco.length)).toBeVisible();
    await page.getByRole('button',{name:'Entregar prova'}).click();
    await page.getByRole('button',{name:'Confirmar entrega'}).click();
    await expect(page.getByText((banco.length-1)+' de '+banco.length+' acertos')).toBeVisible();
    await expect(page.getByText(/^Estude .* em Matérias/)).toBeVisible();
    await expect(page.getByRole('radio')).toHaveCount(0);
  }
});

test('PEM-029: o prazo encerra a prova mesmo sem entrega manual',async({page})=>{
  await page.clock.install();
  await page.goto('/demonstracao/enem');
  await page.getByRole('button',{name:'Simulado',exact:true}).click();
  await expect(page.locator('#main')).toHaveAttribute('aria-busy','false');
  await page.getByRole('button',{name:'Iniciar dia 1'}).click();
  await page.clock.fastForward(331*60000);
  await expect(page.getByText(/Tempo esgotado/)).toBeVisible();
  await expect(page.getByRole('radio')).toHaveCount(0);
});
