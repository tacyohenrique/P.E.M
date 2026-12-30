/** A UI recebe somente a disponibilidade calculada no servidor, nunca a chave. */
export function EstadoTutor({iaDisponivel,visitanteIa=false}:{iaDisponivel:boolean;visitanteIa?:boolean}){
 if(!iaDisponivel)return <p>A IA aguarda a validação de qualidade. O tutor, os cronogramas e a geração de questões ficam em preparação até a liberação.</p>;
 if(visitanteIa)return <p>Neste ambiente, a IA também está habilitada para visitantes. A busca usa apenas aulas públicas; cronogramas e questões não usam material privado.</p>;
 return <p>Neste ambiente, a IA está habilitada somente para alunos. O acesso ao tutor, aos cronogramas e à geração de questões exige conta de aluno.</p>;
}
