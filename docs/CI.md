# CI e proteção da produção

Workflow: `.github/workflows/quality.yml`, job obrigatório `quality` do GitHub Actions (app 15368).

Executa em PRs para `main` e em pushes para `main` e `codex/**`: instalação pelo lockfile (Node.js 22 e Python 3.12), lint, tipos, conteúdo, currículo, testes TypeScript e todos os testes Python em `tests/test_*.py`, auditoria de dependências com `npm audit --audit-level=high`, build e testes Playwright públicos e com serviços fictícios. A CI não recebe segredos do banco; os testes com contas reais e IA exigem execução controlada à parte e não ficam aprovados por serem pulados na CI.

Proteção de `main` aplicada e confirmada pela API em 23/09/2026:

- PR obrigatório, sem exigir um segundo revisor humano no projeto individual.
- Check `quality` obrigatório, associado ao GitHub Actions; branch deve estar atualizada.
- Regras valem também para administradores.
- Force push e exclusão bloqueados; conversas de revisão precisam estar resolvidas.

A prévia automática de `codex/plataforma-estudos` não altera o domínio de produção. CI verde não substitui os testes da prévia, ambientes, autenticação real e rollback exigidos por P25/P26. Não promover enquanto esses critérios estiverem pendentes.

Evidência inicial: commit `a8278cc`, execução `35814203955` de `PEM quality` concluída com sucesso. O gatilho de push para `main` também foi verificado no commit `c79717f`, [run 52831735239](https://github.com/tacyohenrique/P.E.M/actions/runs/52831735239). Não fazer push de teste na produção.

Para conferir as regras novamente, consultar `GET /repos/tacyohenrique/P.E.M/branches/main/protection`. Credenciais devem ser obtidas pelo gerenciador Git local, nunca impressas nem armazenadas no repositório.
