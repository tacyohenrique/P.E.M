import {createHash} from 'node:crypto';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {normalizarChavesMateriais} from '../src/lib/material-aliases';
import {parseProgressComMateriais} from '../src/lib/progress';

const oldFixture='0'+'X'.repeat(32);
const unrelated='0'+'Y'.repeat(32);
const alias='biblioteca-material-fixture';
const fakeAliases={
 [createHash('sha256').update('pem:library:private:v1:'+oldFixture).digest('hex')]:alias,
};

test('preserves studied flags on retired material and leaves other progress unchanged',async()=>{
 assert.deepEqual(await normalizarChavesMateriais({[oldFixture]:true,[unrelated]:false},fakeAliases),{[alias]:true,[unrelated]:false});
 assert.deepEqual(await normalizarChavesMateriais({[oldFixture]:false,[unrelated]:true},fakeAliases),{[alias]:false,[unrelated]:true});
});

test('an explicit new checkbox value wins over the legacy value',async()=>{
 const input={[oldFixture]:true,[alias]:false};
 assert.deepEqual(await normalizarChavesMateriais(input,fakeAliases),{[alias]:false});
 assert.deepEqual(input,{[oldFixture]:true,[alias]:false});
});

test('normal progress parsing preserves current library keys and unrelated data',async()=>{
 const progress=await parseProgressComMateriais({read:{a:true},notes:{a:'nota'},answers:{b:1},materials:{[unrelated]:true,[alias]:false}});
 assert.deepEqual(progress.materials,{[unrelated]:true,[alias]:false});
 assert.deepEqual(progress.read,{a:true});
 assert.deepEqual(progress.notes,{a:'nota'});
 assert.deepEqual(progress.answers,{b:1});
});

test('a digest failure preserves the entire original material state, not a partial conversion',async(t)=>{
 const digest=crypto.subtle.digest.bind(crypto.subtle);
 let calls=0;
 t.mock.method(crypto.subtle,'digest',async(...args:Parameters<SubtleCrypto['digest']>)=>{
  if(++calls===2)throw new Error('unavailable');
  return digest(...args);
 });
 const input={[oldFixture]:true,[unrelated]:false,[alias]:false};
 assert.equal(await normalizarChavesMateriais(input,fakeAliases),input);
 assert.deepEqual(input,{[oldFixture]:true,[unrelated]:false,[alias]:false});
});
