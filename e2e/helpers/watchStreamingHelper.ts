import { expect, type APIRequestContext, type Page } from '@playwright/test';
import { BACKEND_URL, signInApiAsAdmin } from './authHelper';
import { switchLocaleViaUi } from './navHelper';
import { cleanupUserSubscriptions } from './subscriptionHelper';

export async function cleanupWatchStreamingState(request: APIRequestContext, page?: Page): Promise<void> {
  await signInApiAsAdmin(request);
  await request.delete(`${BACKEND_URL}/api/watchlist/169`).catch(() => {});
  await request.delete(`${BACKEND_URL}/api/watchlist/82`).catch(() => {});
  const listsRes = await request.get(`${BACKEND_URL}/api/lists`);
  if (listsRes.ok()) {
    const data = (await listsRes.json()) as { customLists: Array<{ id: string }> };
    for (const list of data.customLists) {
      await request.delete(`${BACKEND_URL}/api/lists/${list.id}`).catch(() => {});
    }
  }
  if (page) await cleanupUserSubscriptions(page);
  else {
    const subsRes = await request.get(`${BACKEND_URL}/api/subscriptions`);
    if (subsRes.ok()) {
      const data = (await subsRes.json()) as { subscriptions: Array<{ id: string }> };
      for (const sub of data.subscriptions) await request.delete(`${BACKEND_URL}/api/subscriptions/${sub.id}`).catch(() => {});
    }
  }
  await request.put(`${BACKEND_URL}/api/preferences`, { data: { locale: 'en' } }).catch(() => {});
}

export async function createSeriesListViaUi(page: Page, name: string): Promise<void> {
  await page.goto('/watchlist');
  await page.getByRole('button', { name: 'New list' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Name').fill(name);
  await dialog.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByRole('link', { name })).toBeVisible();
}

export async function addSeriesFromModal(
  page: Page,
  seriesId: number,
  options: { statusLabel: string; customList?: string; service?: string; streamingStatus?: string; startedAt?: string; finishedAt?: string },
): Promise<void> {
  await page.goto(`/series/${seriesId}`);
  await page.getByRole('button', { name: 'Manage lists' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('radio', { name: options.statusLabel }).check();
  if (options.customList) await dialog.getByRole('checkbox', { name: options.customList }).check();
  if (options.service) {
    await dialog.getByRole('button', { name: 'Add streaming platform (optional)' }).click();
    const select = dialog.getByLabel('Streaming platform');
    await expect(select.locator('optgroup[label="My Active Subscriptions"]')).toBeAttached();
    await select.selectOption({ label: options.service });
    if (options.streamingStatus) await dialog.getByLabel('Watch status').selectOption(options.streamingStatus);
    if (options.startedAt) await dialog.getByLabel(/Planned start date|Start date/).fill(options.startedAt);
    if (options.finishedAt) await dialog.getByLabel('Finish date').fill(options.finishedAt);
  }
  await dialog.getByRole('button', { name: 'Save' }).click();
  await expect(dialog).toHaveCount(0);
}

export async function addProfileStreamingViaUi(
  page: Page,
  input: { service: string; status: 'want_to_watch' | 'watching' | 'watched'; startedAt?: string; finishedAt?: string },
): Promise<void> {
  const section = page.getByRole('region', { name: 'Where I Watch / Watched' });
  await section.getByRole('button', { name: 'Add Streaming' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Streaming platform').selectOption({ label: input.service });
  await dialog.getByLabel('Watch status').selectOption(input.status);
  if (input.startedAt) await dialog.getByLabel(/Start date|Planned start date/).fill(input.startedAt);
  if (input.finishedAt) await dialog.getByLabel('Finish date').fill(input.finishedAt);
  await dialog.getByRole('button', { name: 'Add', exact: true }).click();
  await expect(dialog).toHaveCount(0);
}

export async function assertResponsivePtBrLayout(page: Page): Promise<void> {
  await switchLocaleViaUi(page, 'PT-BR');
  await expect(page.getByRole('heading', { name: 'Onde Assisto / Assisti' })).toBeVisible();
  await page.setViewportSize({ width: 1280, height: 720 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)).toBe(false);
  await page.goto('/watchlist');
  await expect(page.getByLabel('Streaming')).toContainText('Minhas Assinaturas Ativas');
  await page.setViewportSize({ width: 375, height: 812 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)).toBe(false);
  await switchLocaleViaUi(page, 'EN');
}
