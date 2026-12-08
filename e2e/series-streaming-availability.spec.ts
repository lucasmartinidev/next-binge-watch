import { expect, test } from '@playwright/test';
import { loginViaUi, readSeededAdminCredentials } from './helpers/authHelper';
import {
  addAvailabilityViaUi,
  assertAvailabilityPtBrResponsive,
  cleanupAvailabilityState,
  seedAvailabilityApi,
} from './helpers/seriesAvailabilityHelper';
import { createSubscriptionViaUi, createUserAndSwitch, loginAndOpenSubscriptions } from './helpers/subscriptionHelper';
import { addProfileStreamingViaUi, addSeriesFromModal } from './helpers/watchStreamingHelper';

test.beforeEach(async ({ request }) => {
  await cleanupAvailabilityState(request);
});

test.afterAll(async ({ request }) => {
  await cleanupAvailabilityState(request);
});

test('E2E-01: anonymous visitor sees sorted Current, Upcoming, collapsible Past, leaving highlight, and sign-in link without mutation controls', async ({ page, request }) => {
  await seedAvailabilityApi(request, 169, { serviceName: 'Max', availableFrom: '2020-01-01', availableTo: '2021-01-01' });
  await seedAvailabilityApi(request, 169, { serviceName: 'Prime Video', availableFrom: '2099-02-01', availableTo: '2099-12-31' });
  await seedAvailabilityApi(request, 169, { serviceName: 'Netflix', availableFrom: '2024-01-01', availableTo: '2099-08-01' });
  await page.goto('/series/169');
  const section = page.getByRole('region', { name: 'Where to Stream' });
  await expect(section.getByRole('heading', { name: 'Available Now' })).toBeVisible();
  await expect(section.getByText(/Leaving on/i)).toBeVisible();
  await expect(section.getByRole('heading', { name: 'Upcoming' })).toBeVisible();
  await expect(section.getByText('Max')).toHaveCount(0);
  await expect(section.getByRole('link', { name: /Log in to contribute/i })).toHaveAttribute('href', '/login');
  await expect(section.getByRole('button', { name: /Add Streaming Availability|Edit|Delete/i })).toHaveCount(0);
  const pastToggle = section.getByRole('button', { name: /Show Past Availability/i });
  await expect(pastToggle).toHaveAttribute('aria-expanded', 'false');
  await pastToggle.click();
  await expect(section.getByRole('button', { name: /Hide Past Availability/i })).toHaveAttribute('aria-expanded', 'true');
  await expect(section.getByText('Max')).toBeVisible();
});

test('E2E-02: authenticated user adds availability with future leaving date & default BR, sees Subscribed separate from Watch Log, and blocks duplicate open entry', async ({ page }) => {
  await loginAndOpenSubscriptions(page);
  await createSubscriptionViaUi(page, { serviceName: 'Netflix', startDate: '2026-01-01', period: 'monthly' });
  await addSeriesFromModal(page, 169, { statusLabel: 'Watching' });
  await addProfileStreamingViaUi(page, { service: 'Max', status: 'watching', startedAt: '2026-02-01' });
  await addAvailabilityViaUi(page, { service: 'Netflix', availableTo: '2099-08-01' });
  await addAvailabilityViaUi(page, { service: 'Globoplay' });
  const availSection = page.getByRole('region', { name: 'Where to Stream' });
  const watchSection = page.getByRole('region', { name: 'Where I Watch / Watched' });
  await expect(availSection.getByText('Subscribed')).toBeVisible();
  await expect(availSection.getByText('Globoplay')).toBeVisible();
  await expect(watchSection.getByText('Max')).toBeVisible();
  await expect(watchSection.getByText('Netflix')).toHaveCount(0);
  await availSection.getByRole('button', { name: 'Add Streaming Availability' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Streaming platform').selectOption({ label: 'Globoplay' });
  await dialog.getByRole('button', { name: 'Publish Availability' }).click();
  await expect(dialog.getByRole('alert')).toContainText(/open-ended availability entry already exists/i);
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
});

test('E2E-03: creator edits entry, non-creator lacks Edit/Delete, ADMIN moderates and Former user renders after contributor deletion', async ({ page }) => {
  const admin = readSeededAdminCredentials();
  await loginViaUi(page, admin.username, admin.password);
  await createUserAndSwitch(page, 'avail-e2e-a', 'avail-e2e-a@example.com');
  await page.goto('/series/169');
  await addAvailabilityViaUi(page, { service: 'Netflix' });
  const section = page.getByRole('region', { name: 'Where to Stream' });
  await section.getByRole('button', { name: 'Edit Netflix (BR)' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Country code (ISO-2)').fill('US');
  await dialog.getByRole('button', { name: 'Save Changes' }).click();
  await expect(dialog).toHaveCount(0);
  await expect(section.getByText('US', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Sign Out' }).click();
  await loginViaUi(page, admin.username, admin.password);
  await createUserAndSwitch(page, 'avail-e2e-b', 'avail-e2e-b@example.com');
  await page.goto('/series/169');
  await expect(section.getByText('Netflix')).toBeVisible();
  await expect(section.getByRole('button', { name: /Edit|Delete/i })).toHaveCount(0);
  await page.getByRole('button', { name: 'Sign Out' }).click();
  await loginViaUi(page, admin.username, admin.password);
  await page.goto('/admin/users');
  await page.getByRole('button', { name: 'Delete avail-e2e-a' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Delete user' }).click();
  await page.goto('/series/169');
  await expect(section.getByText(/Former user/i)).toBeVisible();
  await section.getByRole('button', { name: 'Delete Netflix (US)' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Remove' }).click();
  await expect(section.getByText('Netflix')).toHaveCount(0);
});

test('E2E-04: switches between EN and PT-BR and preserves clean responsive layout on desktop and mobile', async ({ page, request }) => {
  await seedAvailabilityApi(request, 169, { serviceName: 'Prime Video', availableFrom: '2025-01-01' });
  await page.goto('/series/169');
  await expect(page.getByRole('region', { name: 'Where to Stream' }).getByText('Prime Video')).toBeVisible();
  await assertAvailabilityPtBrResponsive(page);
});
