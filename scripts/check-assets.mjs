import assert from 'node:assert/strict';
import {existsSync,readdirSync,readFileSync,statSync} from 'node:fs';
/** Todo caminho de imagem, PDF ou vídeo do próprio site que aparece no código ou no conteúdo. */
export function citados(){
 const paths=new Set();
 for(const dir of ['src','content'])for(const file of readdirSync(dir,{recursive:true})){
  const full=`${dir}/${file}`;if(!statSync(full).isFile()||!/\.(json|tsx?|css|md)$/.test(full))continue;
  for(const [,path] of readFileSync(full,'utf8').replace(/^\s*\/\/.*$/gm,'').matchAll(/["'(](\/[\w./-]+\.(?:pdf|jpe?g|png|webp|svg|mp4))["')]/g))paths.add(path);
 }
 return [...paths].sort();
}
const faltando=(paths)=>paths.filter(path=>{
 const file=`public${path}`;
 return !existsSync(file)||!statSync(file).isFile()||statSync(file).size===0;
});
export function checkAssets(){
 const paths=citados();
 assert.ok(paths.includes('/monarcas.webp'));
 assert.deepEqual(faltando(paths),[],'Arquivos locais citados e ausentes');
}
