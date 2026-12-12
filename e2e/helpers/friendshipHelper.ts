import { expect, type APIRequestContext, type Page } from '@playwright/test';
import { BACKEND_URL, loginViaUi, readSeededAdminCredentials, signInApiAsAdmin } from './authHelper';

export const FRIEND_E2E_PASSWORD = 'FriendUser123!';

export async function cleanupFriendshipE2eUsers(request: APIRequestContext): Promise<void> {
  await signInApiAsAdmin(request);
  const res = await request.get(`${BACKEND_URL}/api/users`);
  if (!res.ok()) return;
  const { users } = (await res.json()) as { users: Array<{ id: string; username: string }> };
  for (const user of users.filter((u) => u.username.startsWith('fr-e2e-'))) {
    await request.delete(`${BACKEND_URL}/api/users/${user.id}`).catch(() => {});
  }
}

export async function seedFriendshipUsers(page: Page, usernames: string[]): Promise<Map<string, string>> {
  const admin = readSeededAdminCredentials();
  await loginViaUi(page, admin.username, admin.password);
  await page.getByRole('link', { name: 'Users' }).click();
  for (const username of usernames) {
    await page.getByRole('button', { name: 'New User' }).click();
    const modal = page.getByRole('dialog');
    await modal.getByLabel('Username').fill(username);
    await modal.getByLabel('Email').fill(`${username}@example.com`);
    await modal.getByLabel('Password', { exact: true }).fill(FRIEND_E2E_PASSWORD);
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

export async function sendInviteViaUi(page: Page, targetUsername: string, note?: string): Promise<void> {
  await page.getByRole('link', { name: /Friends|Amigos/i }).click();
  await page.getByRole('tab', { name: 'Add Friend' }).click();
  await page.getByLabel('Exact Username').fill(`@${targetUsername}`);
  await page.getByRole('button', { name: 'Search User' }).click();
  await expect(page.getByText(`@${targetUsername}`).first()).toBeVisible();
  await page.getByRole('button', { name: 'Add Friend' }).click();
  if (note) await page.getByLabel('Optional note').fill(note);
  await page.getByRole('button', { name: 'Send Request' }).click();
}

export async function signOutAndLogin(page: Page, username: string): Promise<void> {
  await page.getByRole('button', { name: /Sign Out|Sair/i }).click();
  await loginViaUi(page, username, FRIEND_E2E_PASSWORD);
}

export async function assertFriendsPtBrResponsive(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'PT-BR', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Amigos' })).toBeVisible();
  await page.setViewportSize({ width: 1280, height: 720 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)).toBe(false);
  await page.setViewportSize({ width: 375, height: 812 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)).toBe(false);
  await page.getByRole('button', { name: 'EN', exact: true }).click();
}
