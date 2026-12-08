import { expect, test } from '@playwright/test';
import { cleanupViewerUser, createSubscriptionViaUi, createUserAndSwitch, loginAndOpenSubscriptions } from './helpers/subscriptionHelper';
import {
  addProfileStreamingViaUi, addSeriesFromModal, assertResponsivePtBrLayout, cleanupWatchStreamingState, createSeriesListViaUi,
} from './helpers/watchStreamingHelper';

test.describe('Personal Series Watch Streamings', () => {
  test.beforeEach(async ({ request }) => {
    await cleanupWatchStreamingState(request);
  });

  test.afterAll(async ({ request }) => {
    await cleanupWatchStreamingState(request);
  });

  test('E2E-01: subscribes on Netflix, prioritizes active subscriptions in modal, and saves optional planned streaming atomically', async ({ page }) => {
    await loginAndOpenSubscriptions(page);
    await createSubscriptionViaUi(page, { serviceName: 'Netflix', startDate: '2026-01-15', period: 'monthly', price: '55.90' });
    await addSeriesFromModal(page, 82, { statusLabel: 'Want to Watch' });
    await addSeriesFromModal(page, 169, { statusLabel: 'Want to Watch', service: 'Netflix', startedAt: '2027-06-15' });
    const section = page.getByRole('region', { name: 'Where I Watch / Watched' });
    await expect(section.getByText('Netflix')).toBeVisible();
    await expect(section.getByText('Subscribed')).toBeVisible();
    await expect(section.getByText('Started: 2027-06-15')).toBeVisible();
    await page.reload();
    await expect(section.getByText('Started: 2027-06-15')).toBeVisible();
  });

  test('E2E-02: manages multiple ordered streamings, enforces status dates, edits, and deletes on SeriesProfileView', async ({ page }) => {
    await loginAndOpenSubscriptions(page);
    await createSubscriptionViaUi(page, { serviceName: 'Netflix', startDate: '2026-01-15', period: 'monthly' });
    await addSeriesFromModal(page, 169, { statusLabel: 'Watching' });
    const section = page.getByRole('region', { name: 'Where I Watch / Watched' });
    await section.getByRole('button', { name: 'Add Streaming' }).click();
    let dialog = page.getByRole('dialog');
    await dialog.getByLabel('Streaming platform').selectOption({ label: 'Prime Video' });
    await dialog.getByLabel('Watch status').selectOption('watched');
    await dialog.getByRole('button', { name: 'Add', exact: true }).click();
    await expect(dialog.getByRole('alert')).toContainText(/start date is required/i);
    await dialog.getByLabel('Start date').fill('2023-01-10');
    await dialog.getByLabel('Finish date').fill('2023-02-05');
    await dialog.getByRole('button', { name: 'Add', exact: true }).click();
    await expect(dialog).toHaveCount(0);
    await addProfileStreamingViaUi(page, { service: 'Netflix', status: 'watching', startedAt: '2026-12-01' });
    const rows = section.locator('ul > li');
    await expect(rows.nth(0)).toContainText('Netflix');
    await expect(rows.nth(1)).toContainText('Prime Video');
    await section.getByRole('button', { name: 'Edit Prime Video' }).click();
    dialog = page.getByRole('dialog');
    await dialog.getByLabel('Finish date').fill('2023-02-10');
    await dialog.getByRole('button', { name: 'Save Changes' }).click();
    await expect(dialog).toHaveCount(0);
    await page.reload();
    await expect(section.getByText(/Finished: 2023-02-10/)).toBeVisible();
    await section.getByRole('button', { name: 'Delete Netflix' }).click();
    await page.getByRole('alertdialog').getByRole('button', { name: 'Remove' }).click();
    await expect(section.getByText('Netflix')).toHaveCount(0);
    await expect(section.getByText('Prime Video')).toBeVisible();
  });

  test('E2E-03: renders shared badges, filters Watchlist & ListDetail, preserves on list removal, and cascades on untrack', async ({ page }) => {
    await loginAndOpenSubscriptions(page);
    await createSubscriptionViaUi(page, { serviceName: 'Netflix', startDate: '2026-01-15', period: 'monthly' });
    await createSeriesListViaUi(page, 'Weekend Hits');
    await addSeriesFromModal(page, 169, { statusLabel: 'Watching', customList: 'Weekend Hits', service: 'Netflix', streamingStatus: 'watching', startedAt: '2026-12-01' });
    await addSeriesFromModal(page, 82, { statusLabel: 'Want to Watch' });
    await page.goto('/watchlist');
    await expect(page.getByText('Subscribed')).toBeVisible();
    const filter = page.getByLabel('Streaming');
    await filter.selectOption('subscribed');
    await expect(page.getByRole('link', { name: 'Breaking Bad' }).first()).toBeVisible();
    await expect(page.getByText('Game of Thrones')).toHaveCount(0);
    await filter.selectOption('unlinked');
    await expect(page.getByRole('link', { name: 'Game of Thrones' }).first()).toBeVisible();
    await expect(page.getByText('Breaking Bad')).toHaveCount(0);
    await page.getByRole('link', { name: 'Weekend Hits' }).click();
    await page.getByLabel('Streaming').selectOption('subscribed');
    await expect(page.getByRole('link', { name: 'Breaking Bad' }).first()).toBeVisible();
    await page.getByRole('button', { name: /Remove from watchlist Breaking Bad/i }).click();
    await page.goto('/series/169');
    await expect(page.getByRole('region', { name: 'Where I Watch / Watched' }).getByText('Netflix')).toBeVisible();
    await page.getByRole('button', { name: 'Remove from watchlist' }).click();
    await expect(page.getByText('Add this series to a list to start tracking where you watch it.')).toBeVisible();
    await addSeriesFromModal(page, 169, { statusLabel: 'Want to Watch' });
    await expect(page.getByRole('region', { name: 'Where I Watch / Watched' }).getByText('Netflix')).toHaveCount(0);
  });

  test('E2E-04: isolates entries per user, toggles pt-BR labels, and keeps desktop and mobile viewports free of overflow', async ({ page }) => {
    await loginAndOpenSubscriptions(page);
    await createSubscriptionViaUi(page, { serviceName: 'Netflix', startDate: '2026-01-15', period: 'monthly' });
    await addSeriesFromModal(page, 169, { statusLabel: 'Watching', service: 'Netflix', streamingStatus: 'watching', startedAt: '2026-12-01' });
    await createUserAndSwitch(page, 'watch-e2e-viewer', 'watch-e2e-viewer@example.com');
    await addSeriesFromModal(page, 169, { statusLabel: 'Want to Watch' });
    const section = page.getByRole('region', { name: /Where I Watch \/ Watched|Onde Assisto \/ Assisti/ });
    await expect(section.getByText('Netflix')).toHaveCount(0);
    await assertResponsivePtBrLayout(page);
    await cleanupViewerUser(page, 'watch-e2e-viewer');
  });
});
