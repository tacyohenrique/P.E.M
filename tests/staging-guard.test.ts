import test from 'node:test';
import assert from 'node:assert/strict';
import {assertStagingTarget} from './e2e/staging-guard';
test('os testes com serviços reais recusam o projeto conhecido de produção, um app remoto e referências divergentes',()=>{
 const ref='x'.repeat(20), db='https://'+ref+'.supabase.co', local='http://127.0.0.1:4180';
 assert.doesNotThrow(()=>assertStagingTarget(local,db,ref));
 for(const [app,database,allowed] of [['https://site.invalid',db,ref],[local,db,undefined],[local,db,'jfvfckkulpcqvhkjwgvy'],[local,'https://other.invalid',ref],[local,'https://jfvfckkulpcqvhkjwgvy.supabase.co',ref]]){
  assert.throws(()=>assertStagingTarget(app,database,allowed));
 }
});
