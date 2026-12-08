import { expect, type Page } from '@playwright/test';
import { BACKEND_URL, loginViaUi, readSeededAdminCredentials } from './authHelper';

export type SubscriptionUiInput = {
  serviceName: string;
  startDate: string;
  endDate?: string;
  period?: 'monthly' | 'yearly';
  price?: string;
  notes?: string;
};

export async function loginAndOpenSubscriptions(page: Page): Promise<void> {
  const creds = readSeededAdminCredentials();
  await loginViaUi(page, creds.username, creds.password);
  await page.getByRole('link', { name: /^Subscriptions$|^Assinaturas$/ }).click();
  await expect(page).toHaveURL(/\/subscriptions$/);
}

export async function openCreateSubscriptionModal(page: Page, input: SubscriptionUiInput) {
  await page.getByRole('button', { name: /^Add Subscription$|^Adicionar Assinatura$/ }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel(/^Streaming service$|^Serviço de streaming$/).selectOption({ label: input.serviceName });
  await dialog.getByLabel(/^Start date$|^Data de início$/).fill(input.startDate);
  if (input.period) await dialog.getByLabel(/^Renewal period$|^Período de renovação$/).selectOption(input.period);
  if (input.endDate) await dialog.getByLabel(/^End date$|^Data de término$/).fill(input.endDate);
  if (input.price) await dialog.getByLabel(/Price \(BRL|Preço \(BRL/).fill(input.price);
  if (input.notes) await dialog.getByLabel(/Notes|Observações/).fill(input.notes);
  await dialog.getByRole('button', { name: /^Create Subscription$|^Criar Assinatura$/ }).click();
  return dialog;
}

export async function createSubscriptionViaUi(page: Page, input: SubscriptionUiInput): Promise<void> {
  const dialog = await openCreateSubscriptionModal(page, input);
  await expect(dialog).toHaveCount(0);
}

export async function cleanupUserSubscriptions(page: Page): Promise<void> {
  const listRes = await page.request.get(`${BACKEND_URL}/api/subscriptions`);
  if (!listRes.ok()) return;
  const payload = (await listRes.json()) as { subscriptions: Array<{ id: string }> };
  for (const item of payload.subscriptions) {
    await page.request.delete(`${BACKEND_URL}/api/subscriptions/${item.id}`);
  }
}

export async function setServiceActiveViaAdmin(page: Page, name: string, isActive: boolean): Promise<void> {
  await page.goto('/admin/streaming-services');
  const buttonName = isActive ? `Reactivate ${name}` : `Deactivate ${name}`;
  await page.getByRole('button', { name: buttonName }).click();
  const expectedAfter = isActive ? `Deactivate ${name}` : `Reactivate ${name}`;
  await expect(page.getByRole('button', { name: expectedAfter })).toBeVisible();
}

export async function createUserAndSwitch(page: Page, username: string, email: string): Promise<void> {
  await page.getByRole('link', { name: 'Users' }).click();
  await page.getByRole('button', { name: 'New User' }).click();
  const modal = page.getByRole('dialog');
  await modal.getByLabel('Username').fill(username);
  await modal.getByLabel('Email').fill(email);
  await modal.getByLabel('Password', { exact: true }).fill('ViewerPass123');
  await modal.getByRole('button', { name: 'Create User' }).click();
  await expect(page.getByText(username, { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Sign Out' }).click();
  await loginViaUi(page, username, 'ViewerPass123');
}

export async function cleanupViewerUser(page: Page, username: string): Promise<void> {
  const creds = readSeededAdminCredentials();
  await page.getByRole('button', { name: /^Sign Out$|^Sair$/ }).click();
  await loginViaUi(page, creds.username, creds.password);
  await cleanupUserSubscriptions(page);
  await page.goto('/admin/users');
  await page.getByRole('button', { name: `Delete ${username}` }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Delete user' }).click();
}
