import { expect, test } from '@playwright/test';

test('PEM-070: as páginas públicas respeitam a política de conteúdo', async ({ page }) => {
  await page.addInitScript(() => {
    document.addEventListener('securitypolicyviolation', event => {
      console.error('PEM-070', event.effectiveDirective, event.blockedURI);
    });
  });
  const violations: string[] = [];
  page.on('console', message => {
    if (message.text().startsWith('PEM-070 ')) violations.push(message.text());
  });
  const sections = ['materias', 'aulas', 'questoes', 'enem', 'redacao', 'biblioteca',
    'acervo', 'tutor', 'flashcards', 'perfil', 'ordem', 'professor'];
  for (const path of ['/', '/privacidade', '/offline', '/demonstracao',
    ...sections.map(section => '/demonstracao/' + section)]) {
    const response = await page.goto(path);
    expect(response?.ok(), path).toBe(true);
    expect(response?.headers()['content-security-policy'], path).toContain("default-src 'self'");
    await expect(page.locator('body')).toBeVisible();
    if (path === '/demonstracao/enem') {
      await page.getByRole('button', { name: 'Videoaulas' }).click();
      await page.getByRole('button', { name: /Assistir/ }).first().click();
      await expect(page.locator('iframe')).toHaveAttribute('src', /^https:\/\/www\.youtube-nocookie\.com\/embed\//);
    }
  }
  expect(violations).toEqual([]);
});
