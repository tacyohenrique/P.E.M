import 'server-only';
import {createHmac,timingSafeEqual} from 'node:crypto';
import {Pool} from 'pg';
import type {Identity} from '../identity';

// Login dos alunos do 3º A DS a partir do banco (Neon) do ETE Conectada.
// Somente leitura: matrícula + data de nascimento. Nada é gravado no banco da ETE Conectada.
export const TURMA='TDS3IN-A';
export const TURMA_COOKIE='pem_turma';
const MAX_AGE=60*30;

export const turmaConfigured=()=>Boolean(process.env.ETE_DATABASE_URL&&process.env.PEM_SESSION_SECRET);

let pool:Pool|null=null;
/** Sempre confere o certificado remoto. A URL não pode sobrescrever o TLS nem redirecionar a exceção de loopback. */
export function poolConfig(address:string){
 const url=new URL(address);
 // pg reprocessa connectionString depois das opções do Pool. Retire os
 // parâmetros que poderiam trocar host/porta ou as opções de certificado.
 for(const key of ['ssl','sslmode','sslnegotiation','uselibpqcompat','sslcert','sslkey','sslrootcert','host','port'])url.searchParams.delete(key);
 return {connectionString:url.href,ssl:['localhost','127.0.0.1'].includes(url.hostname)?false:{rejectUnauthorized:true},max:3,idleTimeoutMillis:10000,connectionTimeoutMillis:8000,query_timeout:8000};
}
function db(){
 if(!pool){
  pool=new Pool(poolConfig(process.env.ETE_DATABASE_URL!));
  // O Neon desliga quando fica parado e derruba as conexões abertas. Sem isto, o erro derrubaria o servidor junto.
  pool.on('error',error=>console.warn('Conexão com o banco da turma encerrada:',error.message));
 }
 return pool;
}

/** Aceita DD/MM/AAAA, DD-MM-AAAA, DD.MM.AAAA ou DDMMAAAA. */
export function birthDigits(value:string){const d=value.trim();return /^\d{8}$|^\d{2}([/.-])\d{2}\1\d{4}$/.test(d)?d.replace(/\D/g,''):null;}

type Row={id:string;full_name:string|null;social_name:string|null;birth:string|null};
/** Só entra quem tem nome e data de nascimento no cadastro da escola e digitou essa data. */
export function matchStudent(row:Row|undefined,senha:string):{id:string;name:string}|null{
 const birth=birthDigits(senha),complete=Boolean(row?.birth&&/^\d{8}$/.test(row.birth)&&(row.full_name||row.social_name)?.trim());
 // Compara mesmo quando a matrícula não existe, para o tempo de resposta não revelar quais matrículas são válidas.
 const same=timingSafeEqual(Buffer.from(complete?row!.birth!:'00000000'),Buffer.from(birth||'xxxxxxxx'));
 if(!row||!complete||!birth||!same)return null;
 const first=(row.social_name?.trim()||row.full_name!.trim()).split(/\s+/)[0];
 return {id:row.id,name:first.charAt(0).toLocaleUpperCase('pt-BR')+first.slice(1).toLocaleLowerCase('pt-BR')};
}

export async function findStudent(matricula:string,senha:string){
 const {rows}=await db().query<Row>(
  `select s.id, s.full_name, d.social_name, to_char(s.birth_date,'DDMMYYYY') as birth
     from public.students s
     join public.enrollments e on e.student_id=s.id and e.class_name=$2
     left join public.student_details d on d.student_id=s.id
    where s.school_registration=$1 and not s.login_blocked
      and e.status='ACTIVE'
      and (e.valid_from is null or e.valid_from<=current_date)
      and (e.valid_until is null or e.valid_until>=current_date)
    limit 1`,[matricula,TURMA]);
 return matchStudent(rows[0],senha);
}

const sign=(data:string)=>createHmac('sha256',process.env.PEM_SESSION_SECRET!).update(data).digest('base64url');

export async function activeRegistration(id:string){
 if(!turmaConfigured()||!/^turma-[0-9a-f-]{36}$/i.test(id))return null;
 const {rows}=await db().query<{school_registration:string}>(`
  select s.school_registration from public.students s
  join public.enrollments e on e.student_id=s.id and e.class_name=$2
  where s.id=$1 and not s.login_blocked and e.status='ACTIVE'
   and (e.valid_from is null or e.valid_from<=current_date)
   and (e.valid_until is null or e.valid_until>=current_date)
  limit 1`,[id.slice(6),TURMA]);
 return rows[0]?.school_registration??null;
}

export function sessionToken(student:{id:string;name:string;epoch?:string}){
 const payload=Buffer.from(JSON.stringify({id:student.id,name:student.name,epoch:student.epoch,exp:Math.floor(Date.now()/1000)+MAX_AGE})).toString('base64url');
 return `${payload}.${sign(payload)}`;
}

export function readSession(token:string|undefined):(Identity&{epoch?:string})|null{
 if(!token||!process.env.PEM_SESSION_SECRET)return null;
 const [payload,mac]=token.split('.');
 if(!payload||!mac)return null;
 const a=Buffer.from(mac),b=Buffer.from(sign(payload));
 if(a.length!==b.length||!timingSafeEqual(a,b))return null;
 try{
  const data=JSON.parse(Buffer.from(payload,'base64url').toString());
  if(typeof data.id!=='string'||typeof data.name!=='string'||typeof data.exp!=='number'||data.exp<Date.now()/1000)return null;
  return {id:`turma-${data.id}`,kind:'turma',label:data.name,...(data.epoch?{epoch:data.epoch}:{})};
 }catch{return null;}
}

export const cookieOptions={httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'lax' as const,path:'/',maxAge:MAX_AGE};
