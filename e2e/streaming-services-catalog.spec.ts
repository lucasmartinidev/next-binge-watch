import { expect, test, type Page } from '@playwright/test';
import { BACKEND_URL, loginViaUi, readSeededAdminCredentials } from './helpers/authHelper';

const SEEDED_NAMES = ['Apple TV+', 'Disney+', 'Globoplay', 'Max', 'Netflix', 'Prime Video'];

async function addStreamingService(page: Page, name: string, websiteUrl: string): Promise<void> {
  await page.getByRole('button', { name: 'Add Streaming Service' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Service name').fill(name);
  await dialog.getByLabel('Website URL').fill(websiteUrl);
  await dialog.getByRole('button', { name: 'Create Service' }).click();
  await expect(dialog).toHaveCount(0);
}

async function deleteStreamingService(page: Page, name: string): Promise<void> {
  await page.getByRole('button', { name: `Delete ${name}` }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Delete service' }).click();
  await expect(page.getByText(name, { exact: true })).toHaveCount(0);
}

test.describe('Admin Streaming Services Catalog', () => {
  test('E2E-01: admin sees 6 seeded Brazilian services and USER is denied access', async ({ page }) => {
    const creds = readSeededAdminCredentials();
    await loginViaUi(page, creds.username, creds.password);
    await page.getByRole('link', { name: 'Streaming Services' }).click();
    await expect(page).toHaveURL('/admin/streaming-services');
    for (const name of SEEDED_NAMES) await expect(page.getByText(name, { exact: true })).toBeVisible();
    await expect(page.getByText('BR', { exact: true }).first()).toBeVisible();
    await page.getByRole('link', { name: 'Users' }).click();
    await page.getByRole('button', { name: 'New User' }).click();
    const userModal = page.getByRole('dialog');
    await userModal.getByLabel('Username').fill('stream-viewer');
    await userModal.getByLabel('Email').fill('stream-viewer@example.com');
    await userModal.getByLabel('Password', { exact: true }).fill('ViewerPass123');
    await userModal.getByRole('button', { name: 'Create User' }).click();
    await page.getByRole('button', { name: 'Sign Out' }).click();
    await loginViaUi(page, 'stream-viewer', 'ViewerPass123');
    await expect(page.getByRole('link', { name: 'Streaming Services' })).toHaveCount(0);
    await page.goto('/admin/streaming-services');
    await expect(page.getByRole('heading', { name: 'Administrator access required' })).toBeVisible();
    await page.getByRole('button', { name: 'Sign Out' }).click();
    await loginViaUi(page, creds.username, creds.password);
    await page.getByRole('link', { name: 'Users' }).click();
    await page.getByRole('button', { name: 'Delete stream-viewer' }).click();
    await page.getByRole('alertdialog').getByRole('button', { name: 'Delete user' }).click();
  });

  test('E2E-02: admin creates Viki Rakuten, rejects duplicate, edits, and persists reload', async ({ page }) => {
    const creds = readSeededAdminCredentials();
    await loginViaUi(page, creds.username, creds.password);
    await page.goto('/admin/streaming-services');
    await addStreamingService(page, 'Viki Rakuten', 'https://www.viki.com');
    await expect(page.getByText('Viki Rakuten', { exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Add Streaming Service' }).click();
    const dupDialog = page.getByRole('dialog');
    await dupDialog.getByLabel('Service name').fill('viki rakuten');
    await dupDialog.getByLabel('Website URL').fill('https://viki.com');
    await dupDialog.getByRole('button', { name: 'Create Service' }).click();
    await expect(dupDialog.getByRole('alert')).toContainText(/already exists/i);
    await dupDialog.getByRole('button', { name: 'Cancel' }).click();
    await page.getByRole('button', { name: 'Edit Viki Rakuten' }).click();
    const editDialog = page.getByRole('dialog');
    await editDialog.getByLabel('Service name').fill('Viki Rakuten BR');
    await editDialog.getByRole('button', { name: 'Save Changes' }).click();
    await expect(editDialog).toHaveCount(0);
    await page.reload();
    await expect(page.getByText('Viki Rakuten BR', { exact: true })).toBeVisible();
    await deleteStreamingService(page, 'Viki Rakuten BR');
  });

  test('E2E-03: admin deactivates, filters inactive, checks API exclusion, reactivates, and deletes', async ({ page, request }) => {
    const creds = readSeededAdminCredentials();
    await loginViaUi(page, creds.username, creds.password);
    await page.goto('/admin/streaming-services');
    await addStreamingService(page, 'MUBI', 'https://mubi.com');
    await page.getByRole('button', { name: 'Deactivate MUBI' }).click();
    await expect(page.getByRole('button', { name: 'Reactivate MUBI' })).toBeVisible();
    await page.getByRole('button', { name: 'Inactive' }).click();
    await expect(page.getByText('MUBI', { exact: true })).toBeVisible();
    const publicInactive = (await (await request.get(`${BACKEND_URL}/api/streaming-services`)).json()) as { services: Array<{ name: string }> };
    expect(publicInactive.services.some((s) => s.name === 'MUBI')).toBe(false);
    await page.getByRole('button', { name: 'Reactivate MUBI' }).click();
    await expect(page.getByText('MUBI', { exact: true })).toHaveCount(0);
    await page.getByRole('button', { name: 'All' }).click();
    await expect(page.getByText('MUBI', { exact: true })).toBeVisible();
    const publicActive = (await (await request.get(`${BACKEND_URL}/api/streaming-services`)).json()) as { services: Array<{ name: string }> };
    expect(publicActive.services.some((s) => s.name === 'MUBI')).toBe(true);
    await deleteStreamingService(page, 'MUBI');
  });

  test('E2E-04: supports pt-BR/en localization, Escape modal close, and responsive overflow check', async ({ page }) => {
    const creds = readSeededAdminCredentials();
    await loginViaUi(page, creds.username, creds.password);
    await page.goto('/admin/streaming-services');
    await page.setViewportSize({ width: 1280, height: 720 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)).toBe(false);
    await page.getByRole('button', { name: 'Add Streaming Service' }).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await page.getByRole('button', { name: 'PT-BR' }).click();
    await expect(page.getByRole('heading', { name: 'Serviços de Streaming' })).toBeVisible();
    await page.setViewportSize({ width: 375, height: 812 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)).toBe(false);
    await page.getByRole('button', { name: 'EN' }).click();
  });
});
