# P.E.M — Monarcas

[Português](README.md) · **English**

Study portal for the class, using [Next.js 16 and React 19](https://pem-monarcas.vercel.app).

## Open the demo

Use Node.js 22 and npm. The demo does not require a database or an environment file.

```sh
git clone https://github.com/tacyohenrique/P.E.M.git
cd P.E.M
npm ci
npm run dev
```

Open http://localhost:4180/demonstracao or choose **Explorar demonstração** on the landing page. To use the production build locally, stop the development server, run `npm run build`, then `npm start`.

## Access and configuration

Keep `.env.local` out of Git. See `.env.example` for environment variable names; keep privileged credentials on the server.

- The demo needs no account and stores progress in the current browser.
- Class accounts use school registration and date of birth through read-only, TLS-verified ETE access (`ETE_DATABASE_URL`); `PEM_SESSION_SECRET` signs class sessions. Class progress remains local unless `PEM_TURMA_STORAGE` is enabled after applying and verifying the class-table migration in the P.E.M. database. It does not write to the ETE database.
- Activated personal student accounts use school registration and a personal password. Their progress, profile and essays sync through Supabase. Export the local copy before reconciling a conflict.
- Personal and dedicated administrator accounts use `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` and `IDENTITY_HMAC_KEY`. Administrators use a separate area and require activation.
- `LEGACY_AUTH_ENABLED` controls the legacy login path. Old data migration requires a verified account link and must not be retired until no user depends on it.
- `GROQ_API_KEY`, `GROQ_MODEL`, `AI_TUTOR_ENABLED` and `AI_DAILY_LIMIT` configure the tutor and its usage ceiling. `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_API_TOKEN`, `AI_ESSAY_ENABLED` and `AI_SCORES_ENABLED` relate to essay feedback and scoring.

PEM-019 records the decision to keep AI tutor, visitor access, essay feedback and scoring disabled until their own quality checks are complete. The tutor requires explicit enablement, a provider key and an authorized student account. Essay feedback requires a personal student account and separate validation; scoring remains disabled pending quality approval.

By default, visitors do not call the provider or consume its allowance. The teacher guide and tutor display server-calculated availability; interactive tutor functions remain unavailable while the tutor is disabled. The separate `AI_VISITOR_ENABLED=true` and `AI_VISITOR_TRUST_INGRESS=true` opt-ins (both default `false`, PEM-048) require an enabled tutor, provider key and persistent HMAC-backed counter. Keep both flags off until owner approval, public-source, privacy and quality review, and validation that the ingress sanitizes and attests the client IP source. The visitor uses only public authored lessons and a random signed HttpOnly, Secure, SameSite=Strict cookie scoped to `/api/ia` for 24 hours. It identifies a browser profile, not a physical device. Invalid account sessions do not fall back to anonymous access. The tutor allows 25 requests per account or browser profile per 10 minutes, caps each network at 200 per 10 minutes, and enforces a project-wide daily ceiling configured by `AI_DAILY_LIMIT` (default: 900). Visitors additionally have a cap of 100 requests per network per 10 minutes and one quarter of the overall daily ceiling, rounded down, to reserve capacity for students. In production, AI must refuse requests if the persistent Supabase counter is unavailable or the daily ceiling is invalid. Synthetic tests do not authorize enablement. An authorized pilot must evaluate the currently used Groq route `/api/ia`; the legacy Cloudflare route `/api/chat` uses a separate reservation and shares `AI_TUTOR_ENABLED`; isolate credentials and environment for the pilot. Groq limits count logical requests, not each provider attempt.

## Test and release

With port 4180 available:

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

The [CI guide](docs/CI.md) uses Node.js 22 and Python 3.12. On Linux, Chromium may require system dependencies (`npx playwright install --with-deps chromium`). In PowerShell, set `$env:CI='true'` before running the browser tests. CI mode starts local demo and mock-service servers; real accounts, databases and AI providers require separate authorized tests.

Open a PR against `main`, inspect the Vercel preview and wait for `quality`. Only after approval and release authorization, publish through the existing Next.js/Node 22 project, then verify the demo, authorized login and link preview. Restore the last validated deployment if a regression occurs.

Do not commit credentials, student records, private PDFs, test outputs, or local agent notes. Consult the documentation for the installed Next.js version when modifying framework behavior.

Operational documentation: [CI](docs/CI.md), [curriculum map](docs/MAPA-CURRICULAR.md), [OCR ingestion](docs/INGESTAO-OCR.md), and [editorial policy](docs/POLITICA-EDITORIAL.md). The [teacher guide](https://pem-monarcas.vercel.app/demonstracao/professor) is available in the portal.

## Content

- 58 explanations across 12 subjects, with examples and exercises.
- 52 original subject questions and 61 flashcards.
- 25 tutoring-resource entries; visibility depends on individual authorization.
- ENEM preparation: nine foundational steps, 29 Pedro Assaad video lessons and 55 selected questions from the class workbook with portal solutions.

## Calendar and resources

[Inep](https://www.gov.br/inep/pt-br/centrais-de-conteudo/noticias/enem/resultados-do-enem-serao-divulgados-em-18-de-janeiro) announced January 18, 2027 as the result date for ENEM 2026. Exam dates for 2027 remain unset pending the official notice. Resources from Ordem da Fênix 2026.3 require verified provenance and authorization; a shared Drive folder is not proof that every file is public.

## Curriculum map validation · P16 (#5)

After `npm ci`, run `npm run check:curriculum` with Node.js 22. The synthetic sample contains one group, one linked document and one pending document. The check rejects duplicates, empty IDs, invalid references and inconsistent totals. Only aggregates are printed. Source documents stay outside Git and pedagogical review remains open.

[Public Trello board](https://trello.com/b/ybWR87bB)

### Testing without production access

CI uses local fake services for class login, cross-browser storage and legacy note imports. Cold Chromium JavaScript on `/demonstracao` is limited to 816,000 decoded bytes and 260,000 encoded bytes and may grow at most 2% against the PR base.

The two real-service suites are separate opt-in staging checks, not production acceptance. Use a clean checkout, loopback application, a disposable migrated Supabase project with **synthetic class data only**, and a separate staging configuration (`PEM_STAGING_PROJECT_REF`, `.env.staging.local`). Independently verify targets, expiry, cleanup and budget before enabling an individual suite. Never reuse a production credential. Retain only aggregate results.

The private V2/V3 map can be checked outside the repository with `npm run check:curriculum -- --map PRIVATE_PATH`. Optional contextual links do not impose dependencies. Structural validation does not imply teacher approval or publication rights.
