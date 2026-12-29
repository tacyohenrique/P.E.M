# P.E.M — Monarcas

[Português](README.md) · **English**

The [study portal](https://pem-monarcas.vercel.app) uses Next.js 16 and React 19. Use Node.js 22, run `npm ci` and `npm run dev`, then open http://localhost:4180/demonstracao. The demo needs no credentials.

Demo and class progress stays in the browser. Class login uses school registration and birth date with read-only ETE access. Individual student accounts sync progress through Supabase. Administrators use a separate login. See the [Portuguese guide](README.md) for environment variables, tests and Vercel deployment steps.

## Content

- 46 explanations across 12 subjects with examples and exercises.
- 52 original subject questions and 61 flashcards.
- 25 tutoring resources with original links.
- ENEM preparation with nine foundational steps, 29 Pedro Assaad video lessons and 15 selected questions from the class workbook with portal solutions.
## Curriculum map validation · P16 (#5)

After `npm ci`, run `npm run check:curriculum` with Node.js 22. The synthetic sample contains one group, one linked document and one pending document. The check rejects duplicates, empty IDs, invalid references and inconsistent totals. Output includes totals only. Source documents stay outside Git and pedagogical review remains open.

[Public Trello board](https://trello.com/b/ybWR87bB)
