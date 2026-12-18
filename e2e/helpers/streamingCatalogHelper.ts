import { expect, type Page } from '@playwright/test';
import { loginViaUi, readSeededAdminCredentials } from './authHelper';
import { navigateViaAccountMenu, openAccountMenu, signOutViaUi } from './navHelper';

export const SEEDED_STREAMING_NAMES = ['Apple TV+', 'Disney+', 'Globoplay', 'Max', 'Netflix', 'Prime Video'];

export async function openAdminCatalog(page: Page): Promise<void> {
  const creds = readSeededAdminCredentials();
  await loginViaUi(page, creds.username, creds.password);
  await page.goto('/admin/streaming-services');
}

export async function addStreamingService(page: Page, name: string, websiteUrl: string): Promise<void> {
  await page.getByRole('button', { name: 'Add Streaming Service' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Service name').fill(name);
  await dialog.getByLabel('Website URL').fill(websiteUrl);
  await dialog.getByRole('button', { name: 'Create Service' }).click();
  await expect(dialog).toHaveCount(0);
}

export async function deleteStreamingService(page: Page, name: string): Promise<void> {
  await page.getByRole('button', { name: `Delete ${name}` }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Delete service' }).click();
  await expect(page.getByText(name, { exact: true })).toHaveCount(0);
}

export async function verifyUserDeniedAndCleanup(page: Page): Promise<void> {
  const creds = readSeededAdminCredentials();
  await navigateViaAccountMenu(page, 'Users');
  await page.getByRole('button', { name: 'New User' }).click();
  const userModal = page.getByRole('dialog');
  await userModal.getByLabel('Username').fill('stream-viewer');
  await userModal.getByLabel('Email').fill('stream-viewer@example.com');
  await userModal.getByLabel('Password', { exact: true }).fill('ViewerPass123');
  await userModal.getByRole('button', { name: 'Create User' }).click();
  await signOutViaUi(page);
  await loginViaUi(page, 'stream-viewer', 'ViewerPass123');
  await openAccountMenu(page);
  await expect(page.getByRole('menu').getByRole('menuitem', { name: 'Streaming Services' })).toHaveCount(0);
  await page.keyboard.press('Escape');
  await page.goto('/admin/streaming-services');
  await expect(page.getByRole('heading', { name: 'Administrator access required' })).toBeVisible();
  await signOutViaUi(page);
  await loginViaUi(page, creds.username, creds.password);
  await navigateViaAccountMenu(page, 'Users');
  await page.getByRole('button', { name: 'Delete stream-viewer' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Delete user' }).click();
}
