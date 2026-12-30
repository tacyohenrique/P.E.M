import type {Metadata} from 'next';
import Link from 'next/link';
export const metadata:Metadata={title:'Privacidade',description:'O que o P.E.M guarda, onde, por quanto tempo e como pedir para apagar.'};
// Mudou o que o portal guarda ou para onde manda? Muda aqui no mesmo PR.
export default function Privacidade(){
 return <main id="main" className="main-content"><article className="reading privacidade">
  <Link className="text-link" href="/">Voltar ao P.E.M</Link>
  <header className="page-heading"><p className="eyebrow">PRIVACIDADE</p><h1>O que fica guardado sobre você.</h1><p>O P.E.M é um portal de estudos da turma. Não tem propaganda nem vende dados.</p></header>
  <h2>Quando você entra</h2>
  <p>Com a data de nascimento: o P.E.M confere sua matrícula e a data no cadastro da ETE Conectada, em modo de leitura. A data não é copiada para o banco do P.E.M.</p>
  <p>Com senha pessoal: o Supabase é o serviço de autenticação do P.E.M, que guarda sua conta e protege a senha. O perfil inclui o nome e o desenho escolhido; a matrícula é usada para identificar o cadastro.</p>
  <p>O banco do P.E.M no Supabase registra também informações de ativação e pedidos de recuperação da conta, incluindo suas datas. Os códigos de acesso têm prazo de validade e são guardados de forma protegida. Não há prazo automático de exclusão divulgado para a conta, o perfil e os registros de recuperação; o vencimento do código não significa que os registros foram apagados.</p>
  <p>Para manter você dentro, o navegador guarda um cookie de acesso. Na conta da turma, o cookie assinado contém o identificador técnico da conta, o primeiro nome usado para identificar você na tela e a validade. Quando a sincronização estiver habilitada, inclui também um identificador de controle da sessão. Esse cookie não contém matrícula, data de nascimento nem senha. Vale 30 minutos e pode ser renovado durante o uso. Outras formas de login têm suas próprias sessões; não há um prazo único verificado para elas nesta página.</p>
  <h2>O que você estuda</h2>
  <p>Progresso, anotações e redações podem ficar neste navegador até você apagar ou limpar os dados do site. Na demonstração ficam só aqui. Na conta da turma, somente quando a sincronização estiver habilitada, também ficam no banco do P.E.M no Supabase. Na conta com senha pessoal, os estudos também são sincronizados com esse banco.</p>
  <p>Os estudos sincronizados ficam guardados enquanto forem mantidos na conta; ainda não há um prazo automático de exclusão divulgado. Outros alunos só recebem sua redação quando você usa o compartilhamento disponível na conta pessoal.</p>
  <p>A prática sem internet fica separada neste aparelho até você importar ou descartar. Num aparelho compartilhado, importe somente atividades suas e descarte a prática ao terminar.</p>
  <h2>Quando você usa a IA</h2>
  <p>A IA depende de ativação do serviço e é destinada a alunos elegíveis. A demonstração não envia pedidos à IA por padrão; uma função opcional e separada pode liberar aos visitantes somente a busca em aulas públicas, cronogramas e geração de questões. Se estiver disponível e você usar a IA, a conversa do tutor Monarcas e as últimas mensagens enviadas no pedido vão para a Groq. O conteúdo que você digita nos cronogramas e nas questões também pode ser enviado à Groq. O portal não envia matrícula, senha, código do cookie visitante nem endereço de rede nesses pedidos; mas o que você escrever pode chegar ao fornecedor. <strong>Não escreva nome, telefone, endereço nem outro dado pessoal</strong>, seu ou de outra pessoa.</p>
  <p>As ferramentas de tutor por busca vetorial e revisão de redação, se habilitadas, usam a Cloudflare; o pedido pode conter sua pergunta ou o tema e o texto da redação. A retenção pelos fornecedores depende de suas políticas e não é controlada pelo P.E.M. Consulte a <a href="https://console.groq.com/docs/your-data" target="_blank" rel="noreferrer">política de dados da Groq</a> e a <a href="https://www.cloudflare.com/privacypolicy/" target="_blank" rel="noreferrer">política de privacidade da Cloudflare</a>.</p>
  <p>A conversa Monarcas fica na aba do navegador e é removida ao sair da conta. Nas ferramentas que registram as gerações, o banco pode manter a resposta ou o feedback, data, estado e um identificador técnico do pedido para evitar repetição. Isso inclui trechos presentes no feedback. Não há um prazo automático de exclusão divulgado para esses registros.</p>
  <h2>Limite de uso</h2>
  <p>Para proteger as contas e limitar o uso da IA, o P.E.M conta tentativas e pedidos por conta e por rede. Caso a função de IA para visitantes seja ativada, um cookie de segurança aleatório e assinado, protegido e restrito à rota da IA por 24 horas, permite contar pedidos por perfil de navegador, não por aparelho físico. O banco usa um código derivado do identificador; apagar somente esse cookie pode reiniciar a identificação, mas não elimina os limites da rede e do projeto. Não é necessário apagar os estudos do navegador. Quando persistidos no banco, os contadores usam códigos derivados desses identificadores, em vez de matrícula e endereço de rede diretamente. Os limites vencem conforme a janela de tempo; o vencimento não garante que a linha antiga seja apagada automaticamente.</p>
  <h2>Como apagar ou corrigir</h2>
  <ul>
   <li>Neste navegador, se estiver em uma conta: toque em <strong>Sair</strong> e depois em <strong>Apagar e sair</strong>. Dá para baixar seus estudos antes. Essa opção não apaga o que já foi sincronizado nem as cópias em outros aparelhos.</li>
   <li>Na demonstração, sair não apaga os estudos do navegador. Para apagá-los, limpe os dados deste site nas configurações do navegador. Descarte também a prática offline; arquivos que você já baixou estão no seu aparelho.</li>
   <li>No banco do P.E.M: peça acesso, correção ou exclusão a quem cuida do P.E.M na turma, a mesma equipe que entrega os códigos de acesso. Não há botão de exclusão da conta pelo aluno; a equipe precisa executar e confirmar o pedido, inclusive para estudos sincronizados da turma.</li>
   <li>Matrícula e data de nascimento são do cadastro da escola. Para corrigir ou excluir informações desse cadastro, fale com a secretaria.</li>
  </ul>
  <p>Se você tem menos de 18 anos, leia esta página com alguém responsável por você. Essa pessoa também pode ajudar a pedir acesso, correção ou exclusão dos seus dados.</p>
 </article></main>;
}
