import test,{type TestContext} from 'node:test';
import assert from 'node:assert/strict';
import {chmodSync,linkSync,mkdirSync,mkdtempSync,readFileSync,readdirSync,realpathSync,rmSync,statSync,symlinkSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {manifestoPrivado,fonteDoAcervo,readReviewedFile,lerCheckpoint,gravarCheckpoint} from '../scripts/index-reviewed-files';

function fixture(t:TestContext){
 const home=realpathSync(mkdtempSync(join(tmpdir(),'pem-fixture-')));
 t.after(()=>rmSync(home,{recursive:true,force:true}));
 const root=join(home,'acervo'),checkout=join(root,'repo'),priv=join(root,'privado');
 for(const p of [root,checkout,priv])mkdirSync(p,{mode:0o700});
 return {home,root,checkout,priv};
}
test('manifesto privado usa a fronteira real, inclusive links de arquivos e diretórios',t=>{
 const {root,checkout,priv}=fixture(t);
 const legit=join(priv,'manifesto.json'),publico=join(checkout,'manifesto.json'),nomePontuado=join(checkout,'..manifesto.json');
 for(const p of [legit,publico,nomePontuado])writeFileSync(p,'{}',{mode:0o600});
 symlinkSync(publico,join(priv,'entrada.json'));
 symlinkSync(checkout,join(priv,'atalho'));
 symlinkSync(legit,join(checkout,'atalho-privado'));
 assert.equal(manifestoPrivado(legit,checkout),legit);
 assert.deepEqual(readReviewedFile(manifestoPrivado(legit,checkout)),Buffer.from('{}'));
 for(const p of [publico,nomePontuado,join(priv,'entrada.json'),join(priv,'atalho','manifesto.json'),join(checkout,'atalho-privado')]){
  assert.throws(()=>manifestoPrivado(p,checkout),/fora do repositório/);
 }
 assert.throws(()=>manifestoPrivado(root,checkout),/regular/);
});
test('originais ficam no acervo real e não seguem links para fora, mesmo em diretório intermediário',t=>{
 const {home,root,priv}=fixture(t);
 const valido=join(priv,'origem.pdf'),externo=join(home,'fora.pdf');writeFileSync(valido,'origem fictícia');writeFileSync(externo,'fora');
 symlinkSync(externo,join(priv,'atalho.pdf'));symlinkSync(home,join(priv,'atalho-dir'));
 assert.equal(fonteDoAcervo(root,'privado/origem.pdf'),valido);
 assert.equal(readReviewedFile(valido).toString(),'origem fictícia');
 for(const source of [externo,'../fora.pdf','privado/atalho.pdf','privado/atalho-dir/fora.pdf'])assert.throws(()=>fonteDoAcervo(root,source),/Fora do acervo|fora do acervo/);
 linkSync(externo,join(priv,'hard.pdf'));
 assert.throws(()=>readReviewedFile(fonteDoAcervo(root,'privado/hard.pdf')),/sem outros links/);
});
test('checkpoint antigo tem modo reduzido e a escrita atômica nova usa 0600 com qualquer umask',t=>{
 const {priv}=fixture(t),file=join(priv,'manifesto.embeddings.json');
 assert.deepEqual(Object.keys(lerCheckpoint(file)),[]);
 writeFileSync(file,'{"anterior":[1]}');chmodSync(file,0o644);
 assert.deepEqual(lerCheckpoint(file).anterior,[1]);assert.equal(statSync(file).mode&0o777,0o600);
 const old=statSync(file).ino,mask=process.umask(0);
 try{gravarCheckpoint(file,{novo:[2]});}finally{process.umask(mask);}
 assert.notEqual(statSync(file).ino,old);assert.equal(statSync(file).mode&0o777,0o600);
 assert.deepEqual(lerCheckpoint(file).novo,[2]);assert.deepEqual(readdirSync(priv),['manifesto.embeddings.json']);
});
test('checkpoint nunca segue link, toca arquivo alheio nem deixa parcial em erro de serialização',t=>{
 const {home,priv}=fixture(t),target=join(home,'externo'),file=join(priv,'checkpoint.json');
 writeFileSync(target,'{"alheio":[7]}',{mode:0o640});const modeBefore=statSync(target).mode&0o777;symlinkSync(target,file);
 assert.throws(()=>lerCheckpoint(file),/privado regular/);assert.throws(()=>gravarCheckpoint(file,{a:[1]}),/privado regular/);
 assert.equal(statSync(target).mode&0o777,modeBefore);assert.equal(readFileSync(target,'utf8'),'{"alheio":[7]}');
 const hard=join(priv,'hard.json');linkSync(target,hard);
 assert.throws(()=>lerCheckpoint(hard),/privado regular/);assert.throws(()=>gravarCheckpoint(hard,{a:[1]}),/privado regular/);
 const safe=join(priv,'safe.json');gravarCheckpoint(safe,{anterior:[5]});
 const before=statSync(safe).ino,invalid:Record<string,number[]>={};
 Object.defineProperty(invalid,'quebra',{enumerable:true,get(){throw Error('fixture de falha');}});
 assert.throws(()=>gravarCheckpoint(safe,invalid),/fixture de falha/);assert.equal(statSync(safe).ino,before);
 assert.deepEqual(lerCheckpoint(safe).anterior,[5]);assert.equal(readdirSync(priv).some(p=>p.endsWith('.tmp')),false);
 symlinkSync(priv,join(home,'dir-link'));
 assert.throws(()=>gravarCheckpoint(join(home,'dir-link','out.json'),{}),/Pasta de checkpoint/);
});
