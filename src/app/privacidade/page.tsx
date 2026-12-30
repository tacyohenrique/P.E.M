import type {Metadata} from 'next';
import Link from 'next/link';
export const metadata:Metadata={title:'Privacidade · P.E.M',description:'O que o P.E.M guarda, onde, por quanto tempo e como pedir para apagar.'};
// Mudou o que o portal guarda ou para onde manda? Muda aqui no mesmo PR.
export default function Privacidade(){
 return <main id="main" className="main-content"><article className="reading privacidade">
  <Link className="text-link" href="/">Voltar ao P.E.M</Link>
  <header className="page-heading"><p className="eyebrow">PRIVACIDADE</p><h1>O que fica guardado sobre você.</h1><p>O P.E.M é feito por estudantes, para a própria turma. Não tem propaganda e não vende dados.</p></header>
  <h2>Quando você entra</h2>
  <p>Com a data de nascimento: o P.E.M confere sua matrícula e a data no cadastro da ETE Conectada. Ele só lê esse cadastro. A data não é copiada para o P.E.M.</p>
  <p>Com senha pessoal: a conta fica no banco do P.E.M, com sua matrícula, o nome que aparece no perfil e o desenho escolhido. A senha é guardada embaralhada, e ninguém da turma consegue ler.</p>
  <p>Para manter você dentro, o navegador guarda um cookie de acesso. Na conta da turma ele vale 30 minutos e pode ser renovado durante o uso.</p>
  <h2>O que você estuda</h2>
  <p>Progresso, anotações e redações ficam neste navegador até você apagar. Na demonstração ficam só aqui. Na conta da turma, quando a sincronização estiver disponível, também ficam no banco do P.E.M.</p>
  <p>Na conta com senha pessoal, o progresso, as anotações e as redações que você enviar também ficam no banco do P.E.M enquanto a conta existir. Uma redação só é vista por outra pessoa se você compartilhar.</p>
  <h2>Quando você usa a IA</h2>
  <p>Sua pergunta e as últimas mensagens da conversa vão para a Groq, uma empresa dos Estados Unidos que roda a IA. Seu nome e sua matrícula não vão junto. Por isso, <strong>não escreva nome, telefone, endereço nem outro dado pessoal na pergunta</strong>, seu ou de outra pessoa.</p>
  <p>A Groq diz que normalmente não guarda as perguntas, mas pode guardar por até 30 dias para investigar falha ou abuso. Está na <a href="https://console.groq.com/docs/your-data" target="_blank" rel="noreferrer">página deles sobre dados</a>, em inglês.</p>
  <p>Se você pedir a revisão de uma redação com IA, o texto vai para a Cloudflare, outra empresa de fora.</p>
  <p>O P.E.M não guarda a conversa no servidor. Ela fica na aba do navegador e some quando você fecha a aba ou sai da conta.</p>
  <h2>Limite de uso</h2>
  <p>Para ninguém adivinhar senha nem gastar a IA de todo mundo, o P.E.M conta os pedidos por conta e por rede. No banco, essa contagem fica com um código no lugar da matrícula e do endereço da rede. A IA é exclusiva para alunos.</p>
  <h2>Como apagar</h2>
  <ul>
   <li>Neste navegador: toque em <strong>Sair</strong> e depois em <strong>Apagar e sair</strong>. Dá para baixar seus dados antes.</li>
   <li>No banco do P.E.M: peça a quem cuida do P.E.M na sua turma, a mesma pessoa que entrega os códigos de acesso. Apagar a conta apaga junto o progresso e as redações.</li>
   <li>Matrícula e data de nascimento são da escola. Para corrigir, fale com a secretaria.</li>
  </ul>
  <p>Se você tem menos de 18 anos, leia esta página com alguém responsável por você. Essa pessoa também pode pedir para ver ou apagar seus dados.</p>
 </article></main>;
}
