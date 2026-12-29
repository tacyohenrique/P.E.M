import {test} from 'node:test';
import assert from 'node:assert/strict';
import {reconcile} from '../src/lib/reconcile';
import {emptyProgress} from '../src/lib/progress';

test('PEM-061 combina mudanças independentes e preserva duas versões de uma nota',()=>{
 const base={...emptyProgress,notes:{a:'Original',b:'Antes'}};
 const local={...base,notes:{a:'Local',b:'Antes',c:'Nova'},read:{a:true},answers:{q:2}};
 const remote={...base,notes:{a:'Remota',b:'Depois'},read:{b:true},answers:{p:1}};
 const {merged,conflicts}=reconcile(local,remote,base);
 assert.deepEqual(merged.read,{a:true,b:true});
 assert.deepEqual(merged.answers,{q:2,p:1});
 assert.deepEqual(merged.notes,{a:'Remota',b:'Depois',c:'Nova'});
 assert.deepEqual(conflicts,[{id:'a',local:'Local',remote:'Remota'}]);
});
