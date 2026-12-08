import { expect, test } from '@playwright/test';
import {
  cleanupUserSubscriptions,
  cleanupViewerUser,
  createSubscriptionViaUi,
  createUserAndSwitch,
  loginAndOpenSubscriptions,
  openCreateSubscriptionModal,
  setServiceActiveViaAdmin,
} from './helpers/subscriptionHelper';

test('E2E-01: creates active monthly/yearly/unpriced and historical inactive contracts and calculates monthly spend summary', async ({ page }) => {
  await loginAndOpenSubscriptions(page);
  await createSubscriptionViaUi(page, { serviceName: 'Netflix', startDate: '2026-01-15', period: 'monthly', price: '55.90', notes: 'Standard plan' });
  await createSubscriptionViaUi(page, { serviceName: 'Disney+', startDate: '2026-02-01', period: 'yearly', price: '240.00' });
  await createSubscriptionViaUi(page, { serviceName: 'Max', startDate: '2026-03-01', period: 'monthly' });
  await createSubscriptionViaUi(page, { serviceName: 'Prime Video', startDate: '2024-01-10', endDate: '2024-08-15', period: 'monthly', price: '39.90' });
  await expect(page.getByTestId('subscriptions-summary-active-count')).toHaveText('3');
  await expect(page.getByTestId('subscriptions-summary-priced-note')).toHaveText('2 of 3 active plans include a recorded price');
  await page.getByRole('button', { name: 'PT-BR' }).click();
  await expect(page.getByTestId('subscriptions-summary-monthly-spend')).toHaveText(/R\$\s?75,90/);
  await expect(page.getByTestId('subscriptions-summary-priced-note')).toHaveText('2 de 3 planos ativos possuem valor informado');
  await page.getByRole('button', { name: 'EN' }).click();
  await page.getByRole('tab', { name: 'Active (3)' }).click();
  await expect(page.getByText('Prime Video', { exact: true })).toHaveCount(0);
  await page.getByRole('tab', { name: 'Inactive (1)' }).click();
  await expect(page.getByText('Prime Video', { exact: true })).toBeVisible();
  await cleanupUserSubscriptions(page);
});

test('E2E-02: blocks duplicate active contract, inactivates with mandatory endDate, and preserves history on re-subscribe', async ({ page }) => {
  await loginAndOpenSubscriptions(page);
  await createSubscriptionViaUi(page, { serviceName: 'Netflix', startDate: '2026-01-10', price: '55.90' });
  const dupDialog = await openCreateSubscriptionModal(page, { serviceName: 'Netflix', startDate: '2026-02-01' });
  await expect(dupDialog.getByRole('alert')).toContainText(/already have an active subscription/i);
  await dupDialog.getByRole('button', { name: 'Cancel' }).click();
  await page.getByRole('button', { name: 'Inactivate Netflix' }).click();
  const inactivateDialog = page.getByRole('dialog');
  await inactivateDialog.getByLabel('End date').fill('2026-06-01');
  await inactivateDialog.getByRole('button', { name: 'Confirm Inactivation' }).click();
  await expect(page.getByRole('tab', { name: 'Inactive (1)' })).toBeVisible();
  await createSubscriptionViaUi(page, { serviceName: 'Netflix', startDate: '2026-07-01', price: '59.90' });
  await expect(page.getByRole('tab', { name: 'All (2)' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Edit Netflix' })).toHaveCount(2);
  await cleanupUserSubscriptions(page);
});

test('E2E-03: persists edits and delete confirmation and preserves contracts when admin deactivates catalog service', async ({ page }) => {
  await loginAndOpenSubscriptions(page);
  await createSubscriptionViaUi(page, { serviceName: 'Disney+', startDate: '2026-01-10', price: '43.90', notes: 'Family' });
  await page.getByRole('button', { name: 'Edit Disney+' }).click();
  const editDialog = page.getByRole('dialog');
  await editDialog.getByLabel(/Notes/).fill('Family 4K');
  await editDialog.getByLabel(/Price \(BRL/).fill('59.90');
  await editDialog.getByRole('button', { name: 'Save Changes' }).click();
  await page.reload();
  await expect(page.getByText('Family 4K')).toBeVisible();
  await setServiceActiveViaAdmin(page, 'Disney+', false);
  await page.getByRole('link', { name: 'Subscriptions' }).click();
  await expect(page.getByText('Catalog inactive')).toBeVisible();
  await page.getByRole('button', { name: 'Add Subscription' }).click();
  const optionsText = await page.getByRole('dialog').getByLabel('Streaming service').innerText();
  expect(optionsText).not.toContain('Disney+');
  await page.getByRole('dialog').getByRole('button', { name: 'Cancel' }).click();
  await page.getByRole('button', { name: 'Delete Disney+' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Delete subscription' }).click();
  await expect(page.getByText('Family 4K')).toHaveCount(0);
  await setServiceActiveViaAdmin(page, 'Disney+', true);
});

test('E2E-04: enforces unauthenticated redirect, multi-user isolation, bilingual labels, and desktop/mobile layout', async ({ page }) => {
  await page.goto('/subscriptions');
  await expect(page).toHaveURL(/\/login$/);
  await loginAndOpenSubscriptions(page);
  await createSubscriptionViaUi(page, { serviceName: 'Globoplay', startDate: '2026-01-05', price: '29.90' });
  await createUserAndSwitch(page, 'sub-e2e-viewer', 'sub-e2e-viewer@example.com');
  await page.getByRole('link', { name: 'Subscriptions' }).click();
  await expect(page.getByTestId('subscriptions-summary-active-count')).toHaveText('0');
  await expect(page.getByText('Globoplay', { exact: true })).toHaveCount(0);
  await page.setViewportSize({ width: 1280, height: 720 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)).toBe(false);
  await page.getByRole('button', { name: 'PT-BR' }).click();
  await expect(page.getByRole('heading', { name: 'Minhas Assinaturas' })).toBeVisible();
  await page.setViewportSize({ width: 375, height: 812 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)).toBe(false);
  await page.getByRole('button', { name: 'EN' }).click();
  await cleanupViewerUser(page, 'sub-e2e-viewer');
});
