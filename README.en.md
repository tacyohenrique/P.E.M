# P.E.M — Monarcas

[Português](README.md) · **English**

## Current public version

The Next.js 16 and React 19 migration is live at https://pem-monarcas.vercel.app. See `CHECKPOINT.md` and `CONTEXTO.md` for project status and `docs/GUIA-PROFESSOR.txt` for the teacher guide. The final PDF is in the shared P.E.M Drive folder.

Class login requires ETE_DATABASE_URL (read-only database access with verified TLS) and PEM_SESSION_SECRET (a unique random secret). Monarcas AI requires a student session, GROQ_API_KEY and AI_TUTOR_ENABLED=true. Keep the flag false until content review and quality testing are complete.

Use Node.js 22. Run `npm ci`, then `npm run dev` on port 4180. For local production, run `npm run build` and `npm start`. Configure `.env.local` from `.env.example` and keep credentials private. AI remains disabled pending review and benchmarking. The new login and legacy access transition were tested before release.

Run lint, typecheck, test, check:content, build and test:e2e. Real account testing requires explicit opt-in with `PEM_REAL_AUTH_TESTS=1` and cleanup of test fixtures. Live AI testing is pending approval. The existing Vercel project uses preview deployments, required CI and a rollback procedure. The Other framework settings below apply to the historical version.

## Historical production reference

Study portal for class 3º A DS at https://pem-monarcas.vercel.app.

## Content

- 46 explanations across 12 subjects with examples and exercises.
- 52 original subject questions and 61 flashcards.
- 25 tutoring resources with original links.
- ENEM preparation with nine foundational steps, 29 Pedro Assaad video lessons and 15 selected questions from the class workbook with portal solutions.
- Progress and notes are stored in the browser without cross-device sync.

The preparation environment indexed all 1,000 questions. Only the 15 reviewed questions appear in the ENEM quiz. The rest still need review and image preservation. This version has no AI integration.

## Deployment

Vercel tracks main. A commit that passes CI deploys to the same domain and preserves the QR code. The former setup used Other, Node.js 22 and no custom build command or output directory.

The bundled interface and content live in `api/index.js` and routes in `vercel.json`. Vercel serves the new interface and content. Authentication and original files still require the previous server. Keep student IDs and session secrets out of the repository.

## Before updating

Check login, logout, access controls for `/api/data`, images, subjects, filters, exercise grading, flashcards, notes, ENEM and mobile layouts. Deployment leaves the delivered PDF unchanged. Restore a validated version from GitHub history or Vercel deployments to roll back.

Workbook questions retain the year, exam session and source page. Video lessons credit their creators and open on the original channels. Portal explanations and review notes are independent of official teacher or Inep materials.

## Curriculum map validation · P16 (#5)

After `npm ci`, run `npm run check:curriculum` with Node.js 22. The synthetic sample contains one group, one linked document and one pending document. The check rejects duplicates, empty IDs, invalid references and inconsistent totals. Output includes totals only. Source documents stay outside Git and pedagogical review remains open.

[Public Trello board](https://trello.com/b/ybWR87bB)
