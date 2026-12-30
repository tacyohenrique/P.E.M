import PDFDocument from 'pdfkit/js/pdfkit.standalone.js';
import {subjectName} from './content';
import {provas,letra,type Prova} from './simulado';

export async function relatorioSimulado(dia:number,prova:Prova){
  const banco=provas[dia];
  const titulo='P.E.M. | Simulado reduzido — Dia '+(dia+1);
  const pdf=new PDFDocument({
    tagged:true,lang:'pt-BR',pdfVersion:'1.7',displayTitle:true,
    info:{Title:titulo},size:[360,560],margin:24,
  });
  const chunks:BlobPart[]=[];
  const arquivo=new Promise<Blob>((resolve,reject)=>{
    pdf.on('data',(chunk:Uint8Array)=>chunks.push(new Uint8Array(chunk)));
    pdf.on('error',reject);
    pdf.on('end',()=>resolve(new Blob(chunks,{type:'application/pdf'})));
  });
  const raiz=pdf.struct('Document');
  pdf.addStructure(raiz);
  function texto(tipo:'H1'|'H2'|'P',conteudo:string){
    const titulo=tipo!=='P';
    raiz.add(pdf.struct(tipo,{},()=>{
      pdf.font(titulo?'Helvetica-Bold':'Helvetica').fontSize(tipo==='H1'?20:titulo?16:14)
        .fillColor(titulo?'#17385a':'#212934').text(conteudo,{lineGap:3,paragraphGap:8});
    }));
  }
  texto('H1',titulo);
  const acertos=banco.filter(q=>prova.respostas[q.id]===q.answer).length;
  const brancas=banco.filter(q=>prova.respostas[q.id]===undefined).length;
  const erros=banco.length-acertos-brancas;
  texto('P',`${acertos} ${acertos===1?'acerto':'acertos'} · ${erros} ${erros===1?'erro':'erros'} · ${brancas} em branco`);
  texto('P','Revise as matérias das questões erradas ou em branco. O resultado não corresponde a uma nota TRI.');
  for(const [i,q] of banco.entries()){
    const resposta=prova.respostas[q.id];
    const certo=resposta===q.answer;
    if(pdf.y>380)pdf.addPage();
    texto('H2',`${i+1}. ${subjectName(q.subject)} · ${certo?'Acerto':resposta===undefined?'Em branco':'Erro'}`);
    texto('P',q.question);
    texto('P',resposta===undefined?'Sem resposta':`Sua resposta: ${letra(q.order,resposta)}. ${q.options[resposta]}`);
    texto('P',`Correta: ${letra(q.order,q.answer)}. ${q.options[q.answer]}`);
    texto('P','Resolução: '+q.feedback);
    if(!certo)texto('P','Próximo estudo: '+subjectName(q.subject)+' em Matérias.');
  }
  raiz.end();
  pdf.end();
  return arquivo;
}
