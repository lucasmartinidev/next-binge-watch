import { expect, test, type Page } from '@playwright/test';
import { BACKEND_URL, loginViaUi } from './helpers/authHelper';
import { cleanupFriendshipE2eUsers, FRIEND_E2E_PASSWORD, seedFriendshipUsers, signOutAndLogin } from './helpers/friendshipHelper';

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

async function seedListWithSeries(page: Page, friendId: string): Promise<string> {
  const circleRes = await page.request.post(`${BACKEND_URL}/api/circles`, { data: { name: 'Sci-Fi Club' } });
  expect(circleRes.ok()).toBe(true);
  const circleId = (await circleRes.json()).circle.id as string;
  await page.request.put(`${BACKEND_URL}/api/circles/${circleId}/members`, { data: { friendUserIds: [friendId] } });
  const listRes = await page.request.post(`${BACKEND_URL}/api/lists`, { data: { name: 'Space Picks', entityType: 'series', icon: 'star', color: 'cyan' } });
  expect(listRes.ok()).toBe(true);
  const listId = (await listRes.json()).id as string;
  const memberRes = await page.request.put(`${BACKEND_URL}/api/series/1/lists`, { data: { primaryStatus: 'watching', customListIds: [listId] } });
  expect(memberRes.ok()).toBe(true);
  return listId;
}

test('E2E-01 & E2E-02: circle-selected sharing, profile visibility, read-only detail, quick-add, and zero leakage', async ({ page }) => {
  const userIds = await seedFriendshipUsers(page, ['fr-e2e-sl1', 'fr-e2e-sl2', 'fr-e2e-sl3']);
  await befriendViaUi(page, 'fr-e2e-sl2', 'fr-e2e-sl1');
  await page.getByRole('button', { name: /Sign Out|Sair/i }).click();
  await befriendViaUi(page, 'fr-e2e-sl3', 'fr-e2e-sl1');
  const listId = await seedListWithSeries(page, userIds.get('fr-e2e-sl2') ?? '');
  await page.goto('/watchlist');
  await page.getByRole('button', { name: 'Share Space Picks' }).click();
  await page.getByRole('radio', { name: /Selected friends/i }).click();
  await page.getByRole('button', { name: /Sci-Fi Club \(1\)/i }).click();
  await page.getByRole('button', { name: 'Select Circle' }).click();
  await page.getByRole('button', { name: 'Save sharing' }).click();
  await signOutAndLogin(page, 'fr-e2e-sl3');
  await page.goto('/u/fr-e2e-sl1');
  await expect(page.getByText('Space Picks')).toHaveCount(0);
  await signOutAndLogin(page, 'fr-e2e-sl2');
  await page.goto('/u/fr-e2e-sl1');
  await expect(page.getByText('Space Picks')).toBeVisible();
  await page.getByRole('link', { name: 'Space Picks' }).click();
  await expect(page.getByText('Read-only')).toBeVisible();
  const detailJson = await (await page.request.get(`${BACKEND_URL}/api/profiles/fr-e2e-sl1/lists/${listId}`)).json();
  expect(detailJson.items[0].lists).toBeUndefined();
  expect(detailJson.items[0].watchStreamings).toBeUndefined();
  await page.getByRole('button', { name: 'Add to my watchlist' }).click();
  await expect(page.getByText('In your watchlist')).toBeVisible();
});

test('E2E-03 & E2E-04: /shared hub leave-share, unfriend revocation, pt-BR, and responsive layout', async ({ page }) => {
  const userIds = await seedFriendshipUsers(page, ['fr-e2e-sl4', 'fr-e2e-sl5']);
  await befriendViaUi(page, 'fr-e2e-sl5', 'fr-e2e-sl4');
  const listId = await seedListWithSeries(page, userIds.get('fr-e2e-sl5') ?? '');
  await page.request.put(`${BACKEND_URL}/api/lists/${listId}/sharing`, { data: { visibility: 'selected', recipientUserIds: [userIds.get('fr-e2e-sl5')] } });
  await signOutAndLogin(page, 'fr-e2e-sl5');
  await page.getByRole('link', { name: 'Shared' }).click();
  await expect(page.getByText('Space Picks')).toBeVisible();
  await page.getByRole('button', { name: 'Leave share' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Confirm' }).click();
  await expect(page.getByText('Space Picks')).toHaveCount(0);
  await signOutAndLogin(page, 'fr-e2e-sl4');
  await page.request.put(`${BACKEND_URL}/api/lists/${listId}/sharing`, { data: { visibility: 'selected', recipientUserIds: [userIds.get('fr-e2e-sl5')] } });
  await signOutAndLogin(page, 'fr-e2e-sl5');
  await page.goto('/u/fr-e2e-sl4');
  await page.getByRole('button', { name: 'Unfriend' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Unfriend' }).click();
  await expect(page.getByRole('button', { name: 'Add Friend' })).toBeVisible();
  expect((await page.request.get(`${BACKEND_URL}/api/profiles/fr-e2e-sl4/lists/${listId}`)).status()).toBe(404);
  await page.getByRole('link', { name: 'Shared' }).click();
  await page.getByRole('button', { name: 'PT-BR', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Compartilhado comigo' })).toBeVisible();
  await page.setViewportSize({ width: 1280, height: 720 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)).toBe(false);
  await page.setViewportSize({ width: 375, height: 812 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)).toBe(false);
});
