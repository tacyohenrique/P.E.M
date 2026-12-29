import {test} from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readdirSync,readFileSync,statSync} from 'node:fs';
/** Todo caminho de imagem, PDF ou vídeo do próprio site que aparece no código ou no conteúdo. */
function citados(){
 const paths=new Set<string>();
 for(const dir of ['src','content'])for(const file of readdirSync(dir,{recursive:true}) as string[]){
  const full=`${dir}/${file}`;if(!statSync(full).isFile()||!/\.(json|tsx?|css|md)$/.test(full))continue;
  for(const [,path] of readFileSync(full,'utf8').replace(/^\s*\/\/.*$/gm,'').matchAll(/["'(](\/[\w./-]+\.(?:pdf|jpe?g|png|webp|svg|mp4))["')]/g))paths.add(path);
 }
 return [...paths].sort();
}
const faltando=(paths:string[])=>paths.filter(path=>!existsSync(`public${path}`));
test('toda imagem citada na tela existe',()=>{
 const paths=citados();assert.ok(paths.includes('/monarcas.webp'));
 assert.deepEqual(faltando(paths.filter(path=>!path.startsWith('/acervo/'))),[]);
});
// Os monitores ainda vão dizer quais arquivos do Acervo podem ficar públicos. Quando subirem, tirar o "todo".
test('todo arquivo do Acervo existe',{todo:'faltam os arquivos do Acervo'},()=>{assert.deepEqual(faltando(citados().filter(path=>path.startsWith('/acervo/'))),[]);});
