// Serviços de mentira para os testes de tela: banco da ETE Conectada, Supabase e Groq. Só gente inventada, nada sai da máquina.
import {createServer,type IncomingMessage} from 'node:http';
import {createHmac,randomUUID} from 'node:crypto';
import {PGLiteSocketServer} from '@electric-sql/pglite-socket';
import {bancoFalso} from '../banco-falso';
import {PORTAS,CHAVES,SENHA_ALUNO,SENHA_ADMIN} from './ambiente';

const hash=(value:string)=>createHmac('sha256',CHAVES.IDENTITY_HMAC_KEY).update(value).digest('hex');
type Row=Record<string,unknown>;
type User={id:string;email:string;password:string};
const users:User[]=[];
const tables:Record<string,Row[]>={turma_progress:[],turma_essays:[],turma_sessions:[],profiles:[],roster:[],admin_access:[],reset_requests:[],progress:[],essays:[],essay_shares:[],rate_limits:[]};
let falhaCota=false;let falhaFechamento='';
const keys:Record<string,string>={reset_requests:'identifier',progress:'user_id',turma_progress:'user_id',turma_essays:'id',turma_sessions:'user_id',essays:'id'};
function account(matricula:string,nome:string,area:'aluno'|'admin',activated:boolean){
 const id=randomUUID(),admin=area==='admin',identifier=hash(admin?`admin:${matricula}`:matricula);
 users.push({id,email:`${identifier}@${admin?'admin':'alunos'}.pem.invalid`,password:admin?SENHA_ADMIN:SENHA_ALUNO});
 tables.profiles.push({id,display_name:nome,role:admin?'admin':'student',active:true,avatar:'owl'});
 tables[admin?'admin_access':'roster'].push({identifier,matricula,nome,turma:'3A DS',user_id:id,activated_at:activated?new Date().toISOString():null,code_hash:null,code_expires_at:null,code_consumed_at:null});
 return id;
}
const ana=account('9900001','Ana Teste da Silva','aluno',true);
tables.progress.push({user_id:ana,data:{read:{},notes:{'aula-1':'Anotação da conta pessoal.'},answers:{},materials:{}},revision:1});
account('9900002','Bruno Teste','aluno',false);
account('9900007','Élida Conceição Teste','aluno',true);
account('9900001','Ana Teste da Silva','admin',true);

const token=(user:User)=>{const part=(v:unknown)=>Buffer.from(JSON.stringify(v)).toString('base64url');const body=`${part({alg:'HS256',typ:'JWT'})}.${part({sub:user.id,role:'authenticated',aud:'authenticated',exp:Math.floor(Date.now()/1000)+3600})}`;return `${body}.${createHmac('sha256','ficticio').update(body).digest('base64url')}`;};
const publicUser=(user:User)=>({id:user.id,email:user.email,aud:'authenticated',role:'authenticated',app_metadata:{},user_metadata:{},created_at:new Date().toISOString()});
const owner=(req:IncomingMessage)=>{try{const {sub}=JSON.parse(Buffer.from((req.headers.authorization||'').split('.')[1],'base64url').toString());return users.find(user=>user.id===sub);}catch{return undefined;}};

/** Filtros do PostgREST que o projeto usa: eq, gt, is.null e not.is.null. */
function match(row:Row,query:URLSearchParams){
 for(const [column,filter] of query){
  if(['select','order','limit','on_conflict','columns'].includes(column))continue;
  const value=row[column]??null,text=String(value);
  if(filter.startsWith('in.')?!filter.slice(4,-1).split(',').includes(text):filter==='is.null'?value!==null:filter==='not.is.null'?value===null:filter.startsWith('eq.')?text!==filter.slice(3):filter.startsWith('gt.')?!(text>filter.slice(3)):(()=>{throw Error(`Filtro não previsto: ${column}=${filter}`);})())return false;
 }
 return true;
}
function rest(req:IncomingMessage,name:string,query:URLSearchParams,body:unknown):[number,unknown]{
 if(name==='rpc/take_rate_limit'){
  if(falhaCota)return [503,{code:'FIXTURE',message:'Contador indisponível'}];
  const {bucket,max_count,seconds}=body as {bucket:string;max_count:number;seconds:number},now=new Date().toISOString();
  tables.rate_limits=tables.rate_limits.filter(row=>String(row.expires_at)>now);
  let row=tables.rate_limits.find(item=>item.key===bucket);
  if(!row){row={key:bucket,count:0,expires_at:new Date(Date.now()+seconds*1000).toISOString()};tables.rate_limits.push(row);}
  row.count=Number(row.count)+1;return [200,Number(row.count)<=max_count];
 }
 if(req.method==='PATCH'&&body&&typeof body==='object'&&((falhaFechamento==='cadastro'&&'activated_at' in body)||(falhaFechamento==='pedido'&&name==='reset_requests'&&'resolved_at' in body)))return [503,{code:'FIXTURE',message:'Fechamento indisponível'}];
 const table=tables[name];if(!table)throw Error(`Tabela não prevista: ${name}`);
 let rows:Row[];
 if(req.method==='POST'){
  rows=[body].flat() as Row[];const key=keys[name];
  for(const row of rows){if(name==='essays'||name==='turma_essays'){row.id??=randomUUID();row.created_at??=new Date().toISOString();}const old=key?table.find(item=>item[key]===row[key]):undefined;if(old){if(!String(req.headers.prefer).includes('resolution=ignore-duplicates'))Object.assign(old,row);}else table.push(row);}
 }else{
  rows=table.filter(row=>match(row,query));
  const user=owner(req);
  if(name==='essays'&&user)rows=rows.filter(row=>row.user_id===user.id||tables.essay_shares.some(s=>s.essay_id===row.id&&s.recipient===user.id));
  if(req.method==='PATCH')rows.forEach(row=>{Object.assign(row,body);});
  if(req.method==='DELETE')tables[name]=table.filter(row=>!rows.includes(row));
 }
 if(req.headers.accept?.includes('vnd.pgrst.object'))return rows.length===1?[200,rows[0]]:[406,{code:'PGRST116',message:'not single',details:`The result contains ${rows.length} rows`}];
 return [req.method==='POST'?201:200,rows];
}

// Groq: o teste escolhe como ele se comporta e vê o que recebeu.
let groq:{modo:'normal'|'travado'|'fora';texto:string;atraso:number}={modo:'normal',texto:'Resposta de teste.',atraso:0};
let pedidos:unknown[]=[];
const banco=new PGLiteSocketServer({db:await bancoFalso(),port:PORTAS.banco,host:'127.0.0.1',maxConnections:10});
await banco.start();
createServer(async(req,res)=>{
 const url=new URL(req.url!,'http://localhost'),path=url.pathname;
 const send=(status:number,data?:unknown)=>{res.writeHead(status,{'Content-Type':'application/json'});res.end(data===undefined?'':JSON.stringify(data));};
 try{
  let raw='';for await(const chunk of req)raw+=chunk;const body=raw?JSON.parse(raw):undefined;
  if(path==='/controle'){if(req.method==='POST'){groq={modo:'normal',texto:'Resposta de teste.',atraso:0,...body};pedidos=[];tables.rate_limits=[];falhaCota=body?.falhaCota===true;falhaFechamento=body?.falhaFechamento??'';}return send(200,{pedidos});}
  if(path==='/controle/admin'&&req.method==='POST'){
   // Cada cenário de administração começa sem código/pedido emitido por outro teste.
   // Apenas os dois cadastros fictícios usados pelos testes de recuperação.
   const matriculas=body?.matriculas;
   if(!Array.isArray(matriculas)||!matriculas.length||matriculas.some(value=>!['9900001','9900007'].includes(value)))return send(400,{ok:false});
   const alvos=new Set(matriculas.map(value=>hash(value)));
   for(const row of tables.roster)if(alvos.has(String(row.identifier)))Object.assign(row,{code_hash:null,code_expires_at:null,code_consumed_at:null});
   tables.reset_requests=tables.reset_requests.filter(row=>!alvos.has(String(row.identifier)));
   return send(200,{ok:true});
  }
  if(path==='/controle/turma'&&req.method==='POST'){
   // Somente a matrícula sintética de sessão. Nunca recebe dados reais.
   if(body?.matricula!=='9900002'||typeof body.bloqueada!=='boolean')return send(400,{ok:false});
   const {rows}=await banco.db.query('update students set login_blocked=$1 where school_registration=$2 returning id',[body.bloqueada,body.matricula]);
   return send(200,{ok:rows.length===1});
  }
  if(path==='/groq'){
   pedidos.push(body);if(groq.modo==='travado')return;if(groq.modo==='fora')return send(503,{error:'fora do ar'});
   if(groq.atraso)await new Promise(done=>setTimeout(done,groq.atraso));
   return send(200,{choices:[{message:{content:groq.texto}}]});
  }
  if(path==='/auth/v1/token'){
   const user=users.find(item=>item.email===body.email&&item.password===body.password);if(!user)return send(400,{error_code:'invalid_credentials',msg:'Invalid login credentials'});
   return send(200,{access_token:token(user),token_type:'bearer',expires_in:3600,expires_at:Math.floor(Date.now()/1000)+3600,refresh_token:randomUUID(),user:publicUser(user)});
  }
  if(path==='/auth/v1/user'){const user=owner(req);return user?send(200,publicUser(user)):send(401,{msg:'sem sessão'});}
  if(path==='/auth/v1/logout')return send(204);
  if(path.startsWith('/auth/v1/admin/users/')){const user=users.find(item=>item.id===path.split('/').at(-1));if(!user)return send(404,{msg:'não existe'});if(body?.password)user.password=body.password;return send(200,publicUser(user));}
  if(path.startsWith('/rest/v1/'))return send(...rest(req,path.slice(9),url.searchParams,body));
  return send(404,{msg:path});
 }catch(error){console.error(req.method,req.url,error);return send(500,{msg:String(error)});}
}).listen(PORTAS.servicos,'127.0.0.1');
