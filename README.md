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

- A demonstração guarda o progresso neste navegador. Com `PEM_TURMA_STORAGE=true`, a turma sincroniza progresso e redações no Supabase. Sem essa opção, a cópia da turma fica local. A turma usa matrícula e nascimento com `ETE_DATABASE_URL` (somente leitura, TLS verificado) e `PEM_SESSION_SECRET` para assinar sessões.
- Quando a integração da turma está ausente, o acesso individual usa matrícula e senha. A conta de aluno sincroniza progresso e anotações com o Supabase. Em conflito, exporte a cópia local antes de reconciliar.
- Contas individuais e administração usam `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` e `IDENTITY_HMAC_KEY`. Administradores usam a área própria e precisam de ativação.
- `LEGACY_AUTH_ENABLED` controla o acesso legado. `GROQ_API_KEY`, `GROQ_MODEL` e `AI_TUTOR_ENABLED` configuram a IA Monarcas. `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_API_TOKEN` e `AI_ESSAY_ENABLED` atendem à avaliação de redação. Mantenha a IA desativada até concluir a avaliação de qualidade.

## Disponibilidade da IA

A decisão do PEM-019 é aguardar o teste de qualidade. Mantenha `AI_TUTOR_ENABLED=false`, `AI_ESSAY_ENABLED=false` e `AI_SCORES_ENABLED=false` na publicação. O PR #7 trouxe a integração do tutor. O servidor exige ativação explícita e chave do provedor.

Antes de habilitar o tutor, confira as fontes autorizadas, as respostas sem base e as cotas no ambiente de teste. O tutor aceita alunos da turma ou com conta pessoal de aluno. O feedback de redação exige conta pessoal e validação própria. A pontuação fica desativada até avaliação de qualidade.

## Testar e publicar

Com a porta 4180 livre, execute:

```sh
npm run lint
npm run typecheck
npm run check:content
npm run check:curriculum
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

O [CI](docs/CI.md) também executa testes Python e auditoria. Testes com contas reais exigem ambiente controlado e autorização explícita.

Abra um PR para `main`, confira a prévia da Vercel e aguarde o job `quality`. Após aprovação, o merge publica no projeto existente com preset Next.js e Node 22. Confira a demonstração e o login no domínio oficial. Em regressão, restaure o último deployment validado na Vercel.

Veja [estado atual](docs/STATUS.md), [checkpoint](CHECKPOINT.md) e [guia do professor](docs/GUIA-PROFESSOR.txt).

## Conteúdo

- 58 explicações em 12 disciplinas, com exemplos e exercícios.
- 52 questões autorais por matéria e 61 flashcards.
- 25 materiais de monitoria com seus links originais.
- ENEM: 9 etapas de fundamentos, 29 links de videoaulas de Pedro Assaad e 55 questões selecionadas do caderno fornecido pela turma, com resoluções do portal.
## Validação do mapa curricular · P16 (#5)

Após `npm ci`, execute `npm run check:curriculum` com Node.js 22. A amostra sintética tem um grupo, um documento vinculado e um pendente. O teste também rejeita duplicatas, identificadores vazios, referências inválidas e totais divergentes. Só os totais aparecem na saída. Os originais ficam fora do Git e a revisão pedagógica de P16 segue aberta.

[Trello público](https://trello.com/b/ybWR87bB)
