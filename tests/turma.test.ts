import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHmac} from 'node:crypto';
import {birthDigits,matchStudent,poolConfig,readSession,sessionToken} from '../src/lib/server/turma';

// Só dados inventados.
const ana={id:'ficticio-1',full_name:'ANA TESTE DA SILVA',social_name:null,birth:'01022009'};

test('entra só com nome e data completos no cadastro',()=>{
 assert.deepEqual(matchStudent(ana,'01/02/2009'),{id:'ficticio-1',name:'Ana'});
 assert.equal(matchStudent({...ana,social_name:'Bia Teste'},'01022009')?.name,'Bia');
 assert.equal(matchStudent(ana,'02/02/2009'),null);
 assert.equal(matchStudent(undefined,'01/02/2009'),null);
 for(const birth of [null,'','0102200'])for(const senha of ['00/00/0000','00000000','','0102200','01/02/2009'])assert.equal(matchStudent({...ana,birth},senha),null,`${birth} com ${senha}`);
 for(const full_name of [null,'','   '])assert.equal(matchStudent({...ana,full_name},'01/02/2009'),null);
});
test('data de nascimento aceita os formatos comuns e não confunde senha pessoal',()=>{
 for(const value of ['01/02/2009','01-02-2009','01.02.2009','01022009',' 01022009 '])assert.equal(birthDigits(value),'01022009');
 for(const value of ['Senha#01022009','1/2/2009','2009','01/02-2009',''])assert.equal(birthDigits(value),null);
});
test('sessão da turma: só vale assinada, inteira e no prazo',()=>{
 process.env.PEM_SESSION_SECRET='segredo-ficticio-de-teste-com-mais-de-32-letras';
 const token=sessionToken({id:'ficticio-1',name:'Ana'}),[payload,mac]=token.split('.');
 assert.deepEqual(readSession(token),{id:'turma-ficticio-1',kind:'turma',label:'Ana'});
 const other=Buffer.from(JSON.stringify({id:'outra',name:'Bia',exp:Date.now()})).toString('base64url');
 const old=Buffer.from(JSON.stringify({id:'ficticio-1',name:'Ana',exp:1})).toString('base64url');
 const signed=(data:string)=>`${data}.${createHmac('sha256',process.env.PEM_SESSION_SECRET!).update(data).digest('base64url')}`;
 for(const bad of [undefined,'',payload,`${other}.${mac}`,`${payload}.${mac.slice(1)}`,signed(old),signed('nada')])assert.equal(readSession(bad),null);
 process.env.PEM_SESSION_SECRET='outro-segredo-ficticio-com-mais-de-32-letras';
 assert.equal(readSession(token),null);
});
test('conexão com o banco da escola sempre confere o certificado',()=>{
 for(const mode of ['','?sslmode=require','?sslmode=no-verify','?sslmode=disable&channel_binding=require']){
  const config=poolConfig(`postgresql://leitor:x@banco.exemplo.test/base${mode}`);
  assert.equal(config.ssl,true);assert.doesNotMatch(config.connectionString,/sslmode/);
 }
 assert.equal(poolConfig('postgresql://leitor:x@localhost:4191/base').ssl,false);
});
