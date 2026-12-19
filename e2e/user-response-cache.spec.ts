import { expect, test } from '@playwright/test';
import { loginViaUi, readSeededAdminCredentials } from './helpers/authHelper';

test('E2E-01: authenticated responses serve HIT-USER on repeat reads and refresh immediately after mutations', async ({ page }) => {
  const admin = readSeededAdminCredentials();
  await loginViaUi(page, admin.username, admin.password);

  const firstSeriesPromise = page.waitForResponse((res) => res.url().includes('/api/series/169') && res.request().method() === 'GET');
  await page.goto('/series/169');
  const firstSeries = await firstSeriesPromise;
  expect(['MISS', 'HIT-CATALOG', 'STALE']).toContain(firstSeries.headers()['x-cache']);

  const secondSeriesPromise = page.waitForResponse((res) => res.url().includes('/api/series/169') && res.request().method() === 'GET');
  await page.reload();
  const secondSeries = await secondSeriesPromise;
  expect(secondSeries.headers()['x-cache']).toBe('HIT-USER');

  await page.getByLabel(/Watch status/i).selectOption('want_to_watch');
  const afterMutationPromise = page.waitForResponse((res) => res.url().includes('/api/series/169') && res.request().method() === 'GET');
  await page.reload();
  const afterMutation = await afterMutationPromise;
  expect(afterMutation.headers()['x-cache']).toBe('HIT-CATALOG');
});
