import {checkAssets} from './check-assets.mjs';
import {checkEditorial} from './check-editorial.mjs';
checkAssets();
console.log('Acervo editorial:',checkEditorial());
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {optionOrder} from '../src/lib/answer-order.mjs';
import assert from 'node:assert/strict';
const data=JSON.parse(fs.readFileSync('content/catalog.json','utf8')),base=JSON.parse(fs.readFileSync('content/baseline.json','utf8'));
for(const key of ['lessons','quiz','cards','materials'])assert.ok(data[key].length>=base[key],`${key}: conteúdo perdido`);
assert.equal(data.enemLearning.units.length,base.enemUnits);assert.ok(data.enemLearning.videos.length>=base.videos);assert.ok(data.enemLearning.questions.length>=base.enemQuestions);
const linkHash=url=>createHash('sha256').update(url).digest('hex');
assert.deepEqual(data.materials.map(item=>linkHash(item.url)),base.materialLinkHashes,'Links da Biblioteca alterados ou fora de ordem');
 // The five original URLs were retired for privacy. Verify that their approved
 // replacements remain in both Biblioteca and baseline, and no raw identifier
 // remains in active text sources (the hashes cannot be used as Drive IDs).
const aliases=JSON.parse(fs.readFileSync('content/material-aliases.json','utf8'));
const editorial=JSON.parse(fs.readFileSync('content/editorial-manifest.json','utf8'));
const migrated=['mutacoes','mutacoes-causas','revolucao-russa','direct-speech','reported-speech'];
assert.equal(data.materials.length,25);
assert.equal(base.materialLinkHashes.length,25);
assert.equal(new Set(data.materials.map(item=>item.id)).size,25);
assert.equal(new Set(base.materialLinkHashes).size,25);
assert.equal(Object.keys(aliases).length,5);
assert.ok(Object.keys(aliases).every(digest=>/^[a-f0-9]{64}$/.test(digest)));
assert.deepEqual(Object.values(aliases).sort(),migrated.map(id=>'biblioteca-'+id).sort());
const migratedPositions=[4,5,15,23,24];
for(const [index,resourceId] of migrated.entries()){
 const approved=editorial.resources.find(item=>item.id===resourceId);
 const entry=data.materials[migratedPositions[index]];
 assert.equal(approved?.permissions.link.approved,true,'Material substituto precisa de licença para link');
 assert.equal(entry.id,'biblioteca-'+resourceId);
 assert.equal(entry.type,'PDF');
 assert.equal(entry.title,approved.title.split(' – ').at(-1));
 assert.equal(entry.url,approved.href);
 assert.equal(linkHash(entry.url),base.materialLinkHashes[migratedPositions[index]]);
}
for(const dir of ['src','content','public','scripts','tests','docs'])for(const file of fs.readdirSync(dir,{recursive:true})){
 const full=`${dir}/${file}`;
 if(!fs.statSync(full).isFile()||! /\.(json|tsx?|mjs|js|css|md|ya?ml|html|txt)$/.test(full))continue;
 const text=fs.readFileSync(full,'utf8');
 for(const match of text.matchAll(/(?<![A-Za-z0-9_-])[A-Za-z0-9_-]{33}(?![A-Za-z0-9_-])/g)){
   const digest=createHash('sha256').update('pem:library:private:v1:'+match[0]).digest('hex');
   assert.ok(!Object.hasOwn(aliases,digest),`Identificador de material retirado presente em ${full}`);
 }
}

for(const q of data.lessons){assert.ok(q.options[q.answer]);assert.equal(q.text.length>=2,true);}
const ids=new Set();
const enunciados=new Set();
const novas=data.enemLearning.questions.slice(base.enemQuestions);
for(const q of data.enemLearning.questions){
 const id=q.subject+'-'+q.number;
 assert.ok(!ids.has(id), 'Questão repetida: '+id);
 ids.add(id);
 const enunciado=q.question.trim().replace(/\s+/g,' ').toLowerCase();
 assert.ok(enunciado&&!enunciados.has(enunciado), 'Enunciado vazio ou repetido: '+id);
 enunciados.add(enunciado);
 assert.equal(q.options.length,5);
 assert.equal(new Set(q.options.map(o=>o.trim())).size,5);
 assert.ok(q.options.every(o=>o.trim()),id);
 assert.ok(Number.isInteger(q.answer)&&q.options[q.answer],id);
 assert.ok(q.feedback.trim()&&q.exam.trim()&&Number.isInteger(q.page)&&q.page>0,id);
}
for(const subject of ['MATEMÁTICA','BIOLOGIA','QUÍMICA','FÍSICA']){
 assert.ok(novas.filter(q=>q.subject===subject).length>=10, 'Faltam questões de '+subject);
}
function checkDistribution(name, questions) {
 const counts=[0,0,0];
 questions.forEach(({options,answer},index)=>{
  assert.equal(options.length,3);
  assert.ok(Number.isInteger(answer)&&answer>=0&&answer<3);
  const order=optionOrder(index,answer);
  assert.deepEqual([...order].sort(),[0,1,2]);
  counts[order.indexOf(answer)]++;
 });
 const summary=`${name}: A=${counts[0]}, B=${counts[1]}, C=${counts[2]}`;
 console.log(summary);
 assert.ok(Math.max(...counts)-Math.min(...counts)<=1,`Gabarito desequilibrado: ${summary}`);
}
checkDistribution('Questões autorais',data.quiz.map(row=>({options:row[2],answer:row[3]})));
checkDistribution('Aulas',data.lessons);
const aulas=new Set();
for(const q of data.lessons){
 assert.ok(q.options[q.answer]);
 assert.ok(q.text.length>=2&&q.text.every(p=>p.trim()),q.id);
 assert.ok([q.title,q.example,q.trap,q.question,q.feedback].every(t=>t.trim()),q.id);
 assert.ok(!aulas.has(q.id),q.id);
 aulas.add(q.id);
}
for(const subject of Object.keys(data.context.syllabus)){
 assert.ok(data.lessons.slice(base.lessons).some(q=>q.subject===subject),subject);
}

const forbidden=[/CASA MONARCAS/i,/oráculo gil/i,/ete gamificada/i,/C:\\Users\\/i];
for(const dir of ['src','content','public'])for(const file of fs.readdirSync(dir,{recursive:true})){const full=`${dir}/${file}`;if(!fs.statSync(full).isFile()||! /\.(json|tsx?|css|md)$/.test(full))continue;const text=fs.readFileSync(full,'utf8');for(const pattern of forbidden)assert.ok(!pattern.test(text),`Referência proibida em ${full}`);}
console.log('PASS: baseline integral, 25 links, alternativas, origem ENEM e identidade MONARCAS.');
