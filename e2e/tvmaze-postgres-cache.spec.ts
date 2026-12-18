import { expect, test } from '@playwright/test';

test('E2E-01: accent/case-variant searches and Series/Person profile reloads reuse Postgres cache cleanly', async ({ page }) => {
  const consoleErrors: string[] = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error' && !msg.text().includes('401 (Unauthorized)')) consoleErrors.push(msg.text());
  });
  await page.goto('/');
  await page.getByRole('searchbox').fill('Breaking Bad');
  await page.getByRole('button', { name: /^Search$/i }).click();
  await expect(page.getByRole('link', { name: /Breaking Bad/i }).first()).toBeVisible({ timeout: 15_000 });

  const variantSearchPromise = page.waitForResponse((res) => res.url().includes('/api/search') && res.request().method() === 'GET');
  await page.getByRole('searchbox').fill('  bréaking-bád! ');
  await page.getByRole('button', { name: /^Search$/i }).click();
  const variantRes = await variantSearchPromise;
  expect(variantRes.headers()['x-cache']).toBe('HIT-CATALOG');
  await expect(page.getByRole('link', { name: /Breaking Bad/i }).first()).toBeVisible({ timeout: 15_000 });

  await page.goto('/series/169');
  await expect(page.getByRole('heading', { level: 1, name: /Breaking Bad/i })).toBeVisible({ timeout: 15_000 });
  const seriesReloadPromise = page.waitForResponse((res) => res.url().includes('/api/series/169') && res.request().method() === 'GET');
  await page.reload();
  const seriesReloadRes = await seriesReloadPromise;
  expect(seriesReloadRes.headers()['x-cache']).toBe('HIT-CATALOG');
  await expect(page.getByRole('heading', { level: 1, name: /Breaking Bad/i })).toBeVisible({ timeout: 15_000 });

  await page.getByRole('link', { name: /Bryan Cranston/i }).first().click();
  await expect(page.getByRole('heading', { level: 1, name: /Bryan Cranston/i })).toBeVisible({ timeout: 15_000 });
  const personReloadPromise = page.waitForResponse((res) => res.url().includes('/api/people/') && res.request().method() === 'GET');
  await page.reload();
  const personReloadRes = await personReloadPromise;
  expect(personReloadRes.headers()['x-cache']).toBe('HIT-CATALOG');
  await expect(page.getByRole('heading', { level: 1, name: /Bryan Cranston/i })).toBeVisible({ timeout: 15_000 });

  expect(consoleErrors).toEqual([]);
});
