import {PGlite} from '@electric-sql/pglite';

// Pedaço do banco da ETE Conectada que o login usa, só com gente inventada.
export const NASCIMENTO='01/02/2009';
export async function bancoFalso(){
 const db=await PGlite.create();
 await db.exec(`
  create table students(id uuid primary key default gen_random_uuid(),school_registration text unique,full_name text,birth_date date,login_blocked boolean not null default false,cpf text);
  create table enrollments(id serial primary key,student_id uuid not null references students(id),class_name text not null,status text default 'ACTIVE',valid_from date,valid_until date);
  create table student_details(student_id uuid primary key references students(id),social_name varchar(180));
 `);
 const add=async(matricula:string,nome:string|null,nascimento:string|null,{turma='TDS3IN-A',bloqueada=false,social=null as string|null}={})=>{
  const {rows}=await db.query<{id:string}>('insert into students(school_registration,full_name,birth_date,login_blocked,cpf) values($1,$2,$3,$4,$5) returning id',[matricula,nome,nascimento,bloqueada,'fictício']);
  await db.query('insert into enrollments(student_id,class_name) values($1,$2)',[rows[0].id,turma]);
  if(social)await db.query('insert into student_details values($1,$2)',[rows[0].id,social]);
 };
 await add('9900001','ANA TESTE DA SILVA','2009-02-01');
 await add('9900002','BRUNO TESTE','2009-02-01',{social:'Bia Teste'});
 await add('9900003','CADASTRO SEM DATA',null);
 await add('9900004',null,'2009-02-01');
 await add('9900005','CONTA BLOQUEADA','2009-02-01',{bloqueada:true});
 await add('9900006','DE OUTRA TURMA','2009-02-01',{turma:'TDS2IN-B'});
 for(let i=1;i<=40;i++)await add(String(9901000+i),`ALUNO TESTE ${i}`,'2009-02-01');
 return db;
}
