import {
 closeSync, constants, fchmodSync, fstatSync, fsyncSync, lstatSync, openSync,
 readFileSync, realpathSync, renameSync, unlinkSync, writeFileSync,
} from 'node:fs';
import {dirname,basename,join,relative,resolve,isAbsolute,sep} from 'node:path';
import {randomUUID} from 'node:crypto';

const dentro=(root:string,file:string)=>{
 const rel=relative(root,file);
 return rel!== '..'&&!rel.startsWith('..'+sep)&&!isAbsolute(rel);
};
/** A localização efetiva, não apenas o nome digitado, define a fronteira privada. */
export function manifestoPrivado(input:string,checkout=process.cwd()){
 const root=realpathSync(checkout),lexical=resolve(checkout,input);
 if(dentro(root,lexical))throw Error('Mantenha os conteúdos privados fora do repositório.');
 const file=realpathSync(lexical);
 if(dentro(root,file))throw Error('Mantenha os conteúdos privados fora do repositório.');
 if(!lstatSync(file).isFile())throw Error('Esperado um manifesto regular.');
 return file;
}
export function fonteDoAcervo(root:string,input:string){
 const canonicalRoot=realpathSync(root),lexical=resolve(canonicalRoot,input);
 if(!dentro(canonicalRoot,lexical))throw Error('Fonte fora do acervo local.');
 const source=realpathSync(lexical);
 if(!dentro(canonicalRoot,source))throw Error('Fonte fora do acervo local.');
 if(!lstatSync(source).isFile())throw Error('Esperado um arquivo de origem regular.');
 return source;
}
export function readReviewedFile(file:string){
 // O consumidor passa um nome já canônico. Não abra um link substituído no destino.
 if(realpathSync(file)!==file)throw Error('Arquivo mudou durante a leitura.');
 const fd=openSync(file,constants.O_RDONLY|constants.O_NOFOLLOW|constants.O_NONBLOCK);
 try{
  const stat=fstatSync(fd);
  if(!stat.isFile()||stat.nlink!==1)throw Error('Esperado um arquivo regular sem outros links.');
  return readFileSync(fd);
 }finally{closeSync(fd);}
}
type Cache=Record<string,number[]>;
const erroAusente=(e:unknown)=>typeof e==='object'&&e!==null&&'code'in e&&e.code==='ENOENT';
function pastaCanonica(file:string){
 const parent=dirname(file);
 if(realpathSync(parent)!==parent)throw Error('Pasta de checkpoint foi alterada.');
 return parent;
}
function conferirCache(file:string){
 pastaCanonica(file);
 try{
  const s=lstatSync(file);
  if(!s.isFile()||s.nlink!==1||(process.getuid&&s.uid!==process.getuid()))throw Error('Checkpoint precisa ser arquivo privado regular.');
 }catch(e){if(!erroAusente(e))throw e;}
}
export function lerCheckpoint(file:string):Cache{
 conferirCache(file);
 let fd:number;
 try{fd=openSync(file,constants.O_RDONLY|constants.O_NOFOLLOW|constants.O_NONBLOCK);}
 catch(e){if(erroAusente(e))return Object.create(null);throw e;}
 try{
  const s=fstatSync(fd);
  if(!s.isFile()||s.nlink!==1||(process.getuid&&s.uid!==process.getuid()))throw Error('Checkpoint inválido.');
  // Corrige o modo dos checkpoints legados, sem seguir symlinks ou tocar outros inodes.
  if((s.mode&0o777)!==0o600)fchmodSync(fd,0o600);
  const data:unknown=JSON.parse(readFileSync(fd,'utf8'));
  if(!data||typeof data!=='object'||Array.isArray(data))throw Error('Checkpoint inválido.');
  return Object.assign(Object.create(null),data);
 }finally{closeSync(fd);}
}
export function gravarCheckpoint(file:string,cache:Cache){
 conferirCache(file);
 const parent=pastaCanonica(file);
 const temp=join(parent,'.'+basename(file)+'.'+randomUUID()+'.tmp');
 const fd=openSync(temp,constants.O_WRONLY|constants.O_CREAT|constants.O_EXCL|constants.O_NOFOLLOW,0o600);
 let renamed=false;
 try{
  try{fchmodSync(fd,0o600);writeFileSync(fd,JSON.stringify(cache));fsyncSync(fd);}
  finally{closeSync(fd);}
  // Não sobrescreva um destino inseguro, mesmo se ele apareceu durante a geração.
  conferirCache(file);
  renameSync(temp,file);renamed=true;
  const dir=openSync(parent,constants.O_RDONLY|constants.O_DIRECTORY);
  try{fsyncSync(dir);}finally{closeSync(dir);}
 }finally{if(!renamed){try{unlinkSync(temp);}catch(e){if(!erroAusente(e))throw e;}}}
}
