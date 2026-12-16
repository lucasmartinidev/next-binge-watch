import { expect, test, type Page } from '@playwright/test';
import { BACKEND_URL, loginViaUi } from './helpers/authHelper';
import {
  cleanupFriendshipE2eUsers, FRIEND_E2E_PASSWORD, seedFriendshipUsers, signOutAndLogin,
} from './helpers/friendshipHelper';

test.beforeEach(async ({ request }) => { await cleanupFriendshipE2eUsers(request); });
test.afterAll(async ({ request }) => { await cleanupFriendshipE2eUsers(request); });

async function befriendViaUi(page: Page, fromUser: string, toUser: string) {
  await loginViaUi(page, fromUser, FRIEND_E2E_PASSWORD);
  await page.goto(`/u/${toUser}`);
  await page.getByRole('button', { name: 'Add Friend' }).click();
  await page.getByRole('button', { name: 'Send Request' }).click();
  await signOutAndLogin(page, toUser);
  await page.getByRole('link', { name: /Friends|Amigos/i }).click();
  await page.getByRole('tab', { name: /Requests/i }).click();
  await page.getByRole('button', { name: 'Accept' }).click();
}

test('E2E-01 & E2E-02: circle CRUD, many-to-many assignment, zero-collateral delete, and My Friends filtering', async ({ page }) => {
  await seedFriendshipUsers(page, ['fr-e2e-c1', 'fr-e2e-c2', 'fr-e2e-c3']);
  await befriendViaUi(page, 'fr-e2e-c2', 'fr-e2e-c1');
  await page.getByRole('button', { name: /Sign Out|Sair/i }).click();
  await befriendViaUi(page, 'fr-e2e-c3', 'fr-e2e-c1');
  await page.getByRole('tab', { name: /Circles/i }).click();
  await page.getByRole('button', { name: 'New Circle' }).click();
  await page.getByLabel('Circle Name').fill('English Class');
  await page.getByRole('button', { name: 'violet' }).click();
  await page.getByRole('button', { name: 'Save Circle' }).click();
  await expect(page.getByRole('heading', { name: 'English Class' })).toBeVisible();
  await page.getByRole('button', { name: 'New Circle' }).click();
  await page.getByLabel('Circle Name').fill('english class');
  await page.getByRole('button', { name: 'Save Circle' }).click();
  await expect(page.getByRole('alert')).toBeVisible();
  await page.getByRole('button', { name: 'Cancel' }).click();
  await page.getByRole('button', { name: 'Manage Members' }).click();
  await page.getByRole('dialog').getByLabel(/fr-e2e-c2/).check();
  await page.getByRole('button', { name: 'Save Members' }).click();
  await expect(page.getByText('1 members')).toBeVisible();
  await page.getByRole('tab', { name: /My Friends/i }).click();
  await page.getByRole('button', { name: /English Class \(1\)/i }).click();
  await expect(page.getByText('@fr-e2e-c2').first()).toBeVisible();
  await expect(page.getByText('@fr-e2e-c3')).toHaveCount(0);
  await page.getByRole('button', { name: 'Uncategorized' }).click();
  await expect(page.getByText('@fr-e2e-c3').first()).toBeVisible();
  await expect(page.getByText('@fr-e2e-c2')).toHaveCount(0);
  await page.getByRole('tab', { name: /Circles/i }).click();
  await page.getByRole('button', { name: 'Delete Circle' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Delete Circle' }).click();
  await page.getByRole('tab', { name: /My Friends/i }).click();
  await expect(page.getByText('@fr-e2e-c2').first()).toBeVisible();
});

test('E2E-03: strict owner-only 404 privacy isolation and automatic cleanup on Unfriend', async ({ page }) => {
  await seedFriendshipUsers(page, ['fr-e2e-p1', 'fr-e2e-p2']);
  await befriendViaUi(page, 'fr-e2e-p2', 'fr-e2e-p1');
  const created = await page.request.post(`${BACKEND_URL}/api/circles`, { data: { name: 'Secret Group' } });
  const circleId = (await created.json()).circle.id as string;
  const usersRes = await page.request.get(`${BACKEND_URL}/api/circles`);
  expect((await usersRes.json()).circles[0].name).toBe('Secret Group');
  const friendsRes = await (await page.request.get(`${BACKEND_URL}/api/friends`)).json();
  const p2Id = friendsRes.friends[0].userId as string;
  await page.request.put(`${BACKEND_URL}/api/circles/${circleId}/members`, { data: { friendUserIds: [p2Id] } });
  await signOutAndLogin(page, 'fr-e2e-p2');
  expect((await page.request.get(`${BACKEND_URL}/api/circles`)).status()).toBe(200);
  expect((await page.request.patch(`${BACKEND_URL}/api/circles/${circleId}`, { data: { name: 'Leak' } })).status()).toBe(404);
  await page.goto('/u/fr-e2e-p1');
  await page.getByRole('button', { name: 'Unfriend' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Unfriend' }).click();
  await signOutAndLogin(page, 'fr-e2e-p1');
  await page.getByRole('link', { name: /Friends/i }).click();
  await page.getByRole('tab', { name: /Circles/i }).click();
  await expect(page.getByText('0 members')).toBeVisible();
});

test('E2E-04: renders Circles tab in pt-BR and across 375px & 1280px viewports', async ({ page }) => {
  await seedFriendshipUsers(page, ['fr-e2e-r1']);
  await loginViaUi(page, 'fr-e2e-r1', FRIEND_E2E_PASSWORD);
  await page.getByRole('link', { name: 'Friends' }).click();
  await page.getByRole('tab', { name: /Circles/i }).click();
  await page.getByRole('button', { name: 'PT-BR', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Novo Círculo' })).toBeVisible();
  await page.setViewportSize({ width: 1280, height: 720 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)).toBe(false);
  await page.setViewportSize({ width: 375, height: 812 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)).toBe(false);
});
