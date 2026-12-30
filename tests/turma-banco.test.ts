import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {PGLiteSocketServer} from '@electric-sql/pglite-socket';
import type {PGlite} from '@electric-sql/pglite';
import {Client} from 'pg';
import {bancoFalso,NASCIMENTO} from './banco-falso';
import {activeRegistration,findStudent,poolConfig} from '../src/lib/server/turma';

type Check={verificacao:string;ok:boolean};
let db:PGlite,server:PGLiteSocketServer,legit:Check[],leak:Check[];
before(async()=>{
 db=await bancoFalso();
 await db.exec(`
  alter table enrollments add column anotacao_privada text;
  alter table student_details add column endereco_privado text;
  create table documentos_privados(conteudo text);
  update enrollments set status='INACTIVE' where student_id=(select id from students where school_registration='9901001');
  update enrollments set valid_from=current_date+1 where student_id=(select id from students where school_registration='9901002');
  update enrollments set valid_until=current_date-1 where student_id=(select id from students where school_registration='9901003');
  update enrollments set valid_from=current_date,valid_until=current_date where student_id=(select id from students where school_registration='9901004');
 `);
 await db.exec(readFileSync('docs/acesso-leitura-ete.sql','utf8'));
 const auditoria=readFileSync('docs/verificar-acesso-leitura-ete.sql','utf8');
 legit=(await db.query<Check>(auditoria)).rows;
 // Simula um grant herdado por PUBLIC, que NOINHERIT sozinho não bloqueia.
 await db.exec('grant select(cpf) on students to public');
 leak=(await db.query<Check>(auditoria)).rows;
 await db.exec('revoke select(cpf) on students from public');
 // O socket PGlite não autentica o papel do startup PostgreSQL. Fixamos a
 // autorização da sessão ANTES do socket, e verificamos que não é postgres.
 await db.exec('set session authorization pem_leitura');
 server=new PGLiteSocketServer({db,port:0,host:'127.0.0.1',maxConnections:10});await server.start();
 process.env.ETE_DATABASE_URL=`postgresql://pem_leitura:x@${server.getServerConn()}/postgres?sslmode=require`;
 process.env.PEM_SESSION_SECRET='segredo-ficticio-exclusivo-deste-teste';
});

after(async()=>{await server?.stop();await db?.close();});

test('consulta por socket sob papel de leitura: só matrícula completa, vigente e da turma entra',async()=>{
 assert.equal((await findStudent('9900001',NASCIMENTO))?.name,'Ana');
 assert.equal((await findStudent('9900002',NASCIMENTO))?.name,'Bia');
 for(const [matricula,caso] of [['9900003','sem data'],['9900004','sem nome'],['9900005','bloqueada'],['9900006','outra turma'],['9999999','não existe'],['9901001','inativa'],['9901002','vigência futura'],['9901003','vigência vencida']])
  for(const senha of [NASCIMENTO,'00/00/0000','00000000',''])assert.equal(await findStudent(matricula,senha),null,`${caso} com "${senha}"`);
 assert.ok(await findStudent('9901004',NASCIMENTO),'vigência inclusiva no dia atual');
 assert.equal(await findStudent("9900001' or '1'='1",NASCIMENTO),null);
});
test('renovação só encontra a matrícula de uma inscrição ativa e vigente',async()=>{
 const ok=await findStudent('9900001',NASCIMENTO);
 assert.ok(ok);
 assert.equal(await activeRegistration('turma-'+ok.id),'9900001');
 assert.equal(await activeRegistration('turma-x'),null);
 // Consulta as identidades fictícias pelo conjunto de colunas permitido.
 const {rows}=await db.query<{id:string}>("select id from students where school_registration in('9900005','9900006','9901001','9901002','9901003')");
 assert.equal(rows.length,5);
 for(const row of rows)assert.equal(await activeRegistration('turma-'+row.id),null);
});
test('script de auditoria aceita role mínima e detecta excesso via PUBLIC',()=>{
 assert.equal(legit.length,6);
 assert.deepEqual(legit.filter(row=>!row.ok),[]);
 assert.equal(leak.find(row=>row.verificacao==='nenhuma_coluna_extra_legivel')?.ok,false);
});
test('role mínima efetiva no socket não eleva privilégios, não lê outro conteúdo e não grava',async()=>{
 const conn=new Client(poolConfig(process.env.ETE_DATABASE_URL!));
 await conn.connect();
 try{
  assert.deepEqual((await conn.query('select current_user, session_user')).rows,[{current_user:'pem_leitura',session_user:'pem_leitura'}]);
  assert.equal((await findStudent('9900001',NASCIMENTO))?.name,'Ana');
  for(const sql of [
   'select cpf from students','select * from students','select anotacao_privada from enrollments','select endereco_privado from student_details','select * from documentos_privados',
   'update students set login_blocked=false','delete from enrollments','insert into student_details(student_id) select id from students','truncate students',
   'create table public.intruso(id int)','set role postgres'
  ])await assert.rejects(conn.query(sql),/permission denied|must be owner/,sql);
 }finally{await conn.end();}
});
