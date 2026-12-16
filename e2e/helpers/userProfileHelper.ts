import { expect, type APIRequestContext, type Page } from '@playwright/test';
import { BACKEND_URL, loginViaUi, readSeededAdminCredentials, signInApiAsAdmin } from './authHelper';

export async function cleanupUserProfileE2eState(request: APIRequestContext): Promise<void> {
  await signInApiAsAdmin(request);
  const usersRes = await request.get(`${BACKEND_URL}/api/users`);
  if (!usersRes.ok()) return;
  const { users } = (await usersRes.json()) as { users: Array<{ id: string; username: string }> };
  for (const user of users.filter((u) => u.username.startsWith('prof-e2e-'))) {
    await request.delete(`${BACKEND_URL}/api/users/${user.id}`).catch(() => {});
  }
}

export async function createProfileE2eUsersViaAdmin(
  page: Page,
  usernames: string[],
): Promise<Map<string, string>> {
  const admin = readSeededAdminCredentials();
  await loginViaUi(page, admin.username, admin.password);
  await page.getByRole('link', { name: 'Users' }).click();
  for (const username of usernames) {
    await page.getByRole('button', { name: 'New User' }).click();
    const modal = page.getByRole('dialog');
    await modal.getByLabel('Username').fill(username);
    await modal.getByLabel('Email').fill(`${username}@example.com`);
    await modal.getByLabel('Password', { exact: true }).fill('ProfileUser123!');
    await modal.getByRole('button', { name: 'Create User' }).click();
    await expect(page.getByText(username, { exact: true })).toBeVisible();
  }
  const usersRes = await page.request.get(`${BACKEND_URL}/api/users`);
  const { users } = (await usersRes.json()) as { users: Array<{ id: string; username: string }> };
  const map = new Map<string, string>();
  for (const u of users) map.set(u.username, u.id);
  await page.getByRole('button', { name: 'Sign Out' }).click();
  return map;
}

export async function assertFilteredProfileApiPayload(page: Page, username: string): Promise<void> {
  const rawRes = await page.request.get(`${BACKEND_URL}/api/profiles/${username}`);
  expect(rawRes.status()).toBe(200);
  const rawBody = await rawRes.json();
  expect(rawBody.profile.country).toBeNull();
  expect(rawBody.profile.subscriptions).toBeNull();
  expect(rawBody.profile.email).toBeUndefined();
  expect(rawBody.profile.visibility).toBeUndefined();
  expect(rawBody.profile.updatedAt).toBeUndefined();
}

export async function assertProfilePtBrResponsive(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'PT-BR', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Editar Perfil e Privacidade' })).toBeVisible();
  await page.setViewportSize({ width: 1280, height: 720 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)).toBe(false);
  await page.setViewportSize({ width: 375, height: 812 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)).toBe(false);
  await page.getByRole('button', { name: 'EN', exact: true }).click();
}
