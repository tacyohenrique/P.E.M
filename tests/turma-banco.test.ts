import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {PGLiteSocketServer} from '@electric-sql/pglite-socket';
import type {PGlite} from '@electric-sql/pglite';
import {bancoFalso,NASCIMENTO} from './banco-falso';
import {findStudent} from '../src/lib/server/turma';

let db:PGlite,server:PGLiteSocketServer;
before(async()=>{
 db=await bancoFalso();server=new PGLiteSocketServer({db,port:4197,host:'127.0.0.1',maxConnections:10});await server.start();
 process.env.ETE_DATABASE_URL='postgresql://postgres:x@127.0.0.1:4197/postgres?sslmode=require';
});
after(async()=>{await server.stop();await db.close();});

test('consulta de verdade: entra a conta completa da turma e ninguém mais',async()=>{
 assert.equal((await findStudent('9900001',NASCIMENTO))?.name,'Ana');
 assert.equal((await findStudent('9900002',NASCIMENTO))?.name,'Bia');
 for(const [matricula,caso] of [['9900003','sem data'],['9900004','sem nome'],['9900005','bloqueada'],['9900006','outra turma'],['9999999','não existe']])
  for(const senha of [NASCIMENTO,'00/00/0000','00000000',''])assert.equal(await findStudent(matricula,senha),null,`${caso} com "${senha}"`);
 assert.equal(await findStudent("9900001' or '1'='1",NASCIMENTO),null);
});
test('o usuário de leitura faz o login e não vê nem grava mais nada',async()=>{
 await db.exec(readFileSync('docs/acesso-leitura-ete.sql','utf8'));
 await db.exec('set role pem_leitura');
 try{
  assert.equal((await findStudent('9900001',NASCIMENTO))?.name,'Ana');
  for(const sql of ['select cpf from students','select * from students','update students set login_blocked=false','delete from enrollments','insert into student_details(student_id) select id from students'])
   await assert.rejects(db.query(sql),/permission denied/,sql);
 }finally{await db.exec('reset role');}
});
