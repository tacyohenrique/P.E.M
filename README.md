# P.E.M — Monarcas

**Português** · [English](README.en.md)

Portal de estudos do 3º A DS em [Next.js 16 e React 19](https://pem-monarcas.vercel.app).

## Abrir a demonstração

Use Node.js 22 e npm. A demonstração funciona sem banco ou arquivo de ambiente.

```sh
git clone https://github.com/tacyohenrique/P.E.M.git
cd P.E.M
npm ci
npm run dev
```

Abra http://localhost:4180/demonstracao ou selecione **Explorar demonstração** na página inicial. Para testar a compilação de produção, pare o servidor e rode `npm run build` seguido de `npm start`.

## Acesso e configuração

Use `.env.local` fora do Git. Consulte `.env.example` para os nomes. Mantenha credenciais no servidor.

- A demonstração não exige conta e guarda o progresso neste navegador.
- O aluno da turma usa matrícula e nascimento pela integração ETE com `ETE_DATABASE_URL` (usuário somente leitura, TLS verificado) e `PEM_SESSION_SECRET` para assinar as sessões. Sem a sincronização da turma, o progresso fica local. A opção `PEM_TURMA_STORAGE` só deve ser ativada depois de aplicar e verificar a migração de tabelas da turma no banco do P.E.M.; não grava no banco da ETE.
- O aluno com conta pessoal ativada usa matrícula e senha pessoal. Sua conta sincroniza progresso, perfil e redações no Supabase. Em conflito, exporte a cópia local antes de reconciliar.
- Contas individuais e administração usam `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` e `IDENTITY_HMAC_KEY`. Administradores usam a área própria e precisam de ativação.
- `LEGACY_AUTH_ENABLED` controla o acesso legado; a transição/importação de dados antigos exige vínculo verificável e não deve ser encerrada sem confirmar que ninguém depende do fluxo anterior. `GROQ_API_KEY`, `GROQ_MODEL` e `AI_TUTOR_ENABLED` configuram a IA Monarcas; `AI_DAILY_LIMIT` controla a cota diária. `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_API_TOKEN` e `AI_ESSAY_ENABLED` atendem à avaliação de redação. Mantenha a IA desativada até concluir a avaliação de qualidade.

## Disponibilidade da IA

A decisão do PEM-019 é aguardar o teste de qualidade. Mantenha `AI_TUTOR_ENABLED=false`, `AI_VISITOR_ENABLED=false`, `AI_VISITOR_TRUST_INGRESS=false`, `AI_ESSAY_ENABLED=false` e `AI_SCORES_ENABLED=false` na publicação. O PR #7 trouxe a integração do tutor. O servidor exige ativação explícita e chave do provedor.

Antes de habilitar o tutor, confira as fontes autorizadas, as respostas sem base e as cotas no ambiente de teste. O tutor aceita alunos da turma ou com conta pessoal de aluno. O feedback de redação exige conta pessoal e validação própria. A pontuação fica desativada até avaliação de qualidade.

Por padrão, visitantes não chamam o provedor nem consomem cota. O guia do professor e o tutor informam a disponibilidade calculada pelo servidor; as funções interativas permanecem indisponíveis enquanto o tutor estiver desativado. A opção de visitante (PEM-048) exige `AI_VISITOR_ENABLED=true` e `AI_VISITOR_TRUST_INGRESS=true` separadamente, tutor e chave habilitados e contador persistente com HMAC. Mantenha ambas as flags falsas até revisão de qualidade, privacidade, fontes públicas, autorização do responsável e validação de que o ingresso sanitiza e atesta a origem de IP. Aceita apenas fontes autorais públicas e usa cookie aleatório assinado, HttpOnly, Secure, SameSite=Strict, restrito a `/api/ia` por 24 horas. Identifica perfil de navegador, não aparelho físico. Sessão inválida de conta não vira acesso anônimo. O tutor tem cota de 25 pedidos por conta ou perfil de navegador a cada 10 minutos, teto de 200 por rede a cada 10 minutos e teto diário do projeto definido por `AI_DAILY_LIMIT` (padrão: 900). Visitantes também têm subteto de 100 pedidos por rede a cada 10 minutos e um quarto do limite diário geral, arredondado para baixo, para reservar capacidade aos alunos. Em produção, a IA deve recusar pedidos quando o contador persistente do Supabase estiver indisponível ou o teto diário for inválido. Testes sintéticos não autorizam ativação. O piloto autorizado deve avaliar a rota Groq `/api/ia` atualmente usada no tutor; a rota Cloudflare legada `/api/chat` usa uma reserva separada e compartilha `AI_TUTOR_ENABLED`; isole credenciais e ambiente no piloto. Os limites do Groq contam pedidos lógicos, não cada tentativa de provedor.

## Testar e publicar

Com a porta 4180 livre, execute:

```sh
npm run lint
npm run typecheck
npm run check:content
npm run check:curriculum
npm test
python -m unittest discover -s tests -p 'test_*.py'
npm audit --audit-level=high
npm run build
npx playwright install chromium
CI=true npm run test:e2e
```

O [CI](docs/CI.md) usa Node.js 22 e Python 3.12. No Linux, os navegadores podem exigir dependências do sistema (`npx playwright install --with-deps chromium`). A execução com `CI=true` inicia servidores locais de demonstração e serviços fictícios; no PowerShell, use `$env:CI='true'` antes do comando de testes. Testes com contas reais e provedores externos exigem ambiente controlado e autorização explícita; não são substituídos por uma suíte simulada.

Abra um PR para `main`, confira a prévia da Vercel e aguarde o job `quality`. Após aprovação e decisão de publicação, use o projeto existente com preset Next.js e Node 22. Confira a demonstração, o login autorizado e a prévia de compartilhamento no domínio oficial. Em regressão, restaure o último deployment validado na Vercel.

Não versione credenciais, dados de estudantes, PDFs privados, saídas de testes nem anotações locais de agentes. Consulte a documentação da versão instalada do Next.js para alterações de framework.

Documentação operacional: [CI](docs/CI.md), [mapa curricular](docs/MAPA-CURRICULAR.md), [ingestão de OCR](docs/INGESTAO-OCR.md) e [política editorial](docs/POLITICA-EDITORIAL.md). O [guia do professor](https://pem-monarcas.vercel.app/demonstracao/professor) está disponível no portal.

## Conteúdo

- 58 explicações em 12 disciplinas, com exemplos e exercícios.
- 52 questões autorais por matéria e 61 flashcards.
- 25 registros de materiais de monitoria; visibilidade sujeita à autorização individual.
- ENEM: 9 etapas de fundamentos, 29 links de videoaulas de Pedro Assaad e 55 questões selecionadas do caderno fornecido pela turma, com resoluções do portal.

## Calendário e acervo

O [Inep](https://www.gov.br/inep/pt-br/centrais-de-conteudo/noticias/enem/resultados-do-enem-serao-divulgados-em-18-de-janeiro) informa o resultado do ENEM 2026 em 18/01/2027. As datas das provas de 2027 ficam em aberto até o edital. Os materiais da Ordem da Fênix 2026.3 só podem ser disponibilizados quando a fonte e a autorização forem verificadas; a presença de uma pasta no Drive não garante acesso público a todos os arquivos.

## Validação do mapa curricular · P16 (#5)

Após `npm ci`, execute `npm run check:curriculum` com Node.js 22. A amostra sintética tem um grupo, um documento vinculado e um pendente. O teste também rejeita duplicatas, identificadores vazios, referências inválidas e totais divergentes. Só os totais aparecem na saída. Os originais ficam fora do Git e a revisão pedagógica de P16 segue aberta.

[Trello público](https://trello.com/b/ybWR87bB)

### Validação sem acessar produção

O CI usa serviços fictícios locais para sessão, migração entre dois navegadores e importação de notas da turma. O Chromium mede o JavaScript inicial de `/demonstracao` em contexto novo: reprova acima de 816.000 bytes descomprimidos ou 260.000 bytes comprimidos ou se o candidato crescer mais de 2% em relação à base do PR.

`accounts-real` e `ai-real` não fazem parte desse aceite. Só executar por decisão separada: usar checkout sem credenciais de produção, app em loopback, projeto Supabase de staging descartável com esquema migrado e turma **inteiramente fictícia**, identificador explícito `PEM_STAGING_PROJECT_REF` e configurações exclusivas em `.env.staging.local` carregadas também no servidor local. Confirmar destino, orçamento e descarte antes de ligar a flag da suíte escolhida. Nenhum desses ensaios habilita IA de produção. Registrar SHA, ambiente, totais e sucesso da remoção das fixtures, nunca dados ou chaves.

O mapa curricular privado permanece fora do Git. `npm run check:curriculum -- --map CAMINHO_PRIVADO` verifica V2/V3 e o grafo de pré-requisitos; relações opcionais não impõem uma ordem. Um resultado verde é verificação estrutural, não aprovação docente ou autorização para publicar material.
