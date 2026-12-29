import test from 'node:test';
import assert from 'node:assert/strict';
import {body} from '../src/lib/ia-input';

test('PEM-047 aceita pergunta após resposta longa e limita o histórico',()=>{
 const input=body.parse({mode:'tutor',question:'E depois?',history:[{role:'assistant',content:'a'.repeat(5000)}]});
 assert.equal(input.mode,'tutor');
 assert.equal(input.history?.[0].content.length,4000);
});

test('PEM-047 identifica horas vazias e rejeita datas passadas ou inexistentes',()=>{
 const plan={mode:'plano',goal:'ENEM',hours:'10',date:''};
 assert.ok(body.safeParse(plan).success);
 for(const change of [{hours:''},{date:'2020-01-01'},{date:'2099-02-30'}]){
  const result=body.safeParse({...plan,...change});
  assert.equal(result.success,false);
  assert.equal(result.error.issues[0].path[0],Object.keys(change)[0]);
 }
});
