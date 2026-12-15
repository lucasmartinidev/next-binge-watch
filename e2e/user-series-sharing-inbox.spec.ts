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
  await expect(page.getByRole('button', { name: 'Accept' })).toHaveCount(0);
}

test('E2E-01 & E2E-02: share series via circle snapshot, re-share deduplication, unread badge, quick-add, and dismiss', async ({ page }) => {
  const userIds = await seedFriendshipUsers(page, ['fr-e2e-ss1', 'fr-e2e-ss2', 'fr-e2e-ss3']);
  await befriendViaUi(page, 'fr-e2e-ss2', 'fr-e2e-ss1');
  await page.getByRole('button', { name: /Sign Out|Sair/i }).click();
  await befriendViaUi(page, 'fr-e2e-ss3', 'fr-e2e-ss1');
  const circleRes = await page.request.post(`${BACKEND_URL}/api/circles`, { data: { name: 'Sci-Fi Club' } });
  const circleId = (await circleRes.json()).circle.id as string;
  await page.request.put(`${BACKEND_URL}/api/circles/${circleId}/members`, { data: { friendUserIds: [userIds.get('fr-e2e-ss2')] } });
  await page.goto('/series/1');
  await page.getByRole('button', { name: 'Share with Friends' }).click();
  await page.getByRole('button', { name: /Sci-Fi Club \(1\)/i }).click();
  await page.getByRole('button', { name: 'Select Circle' }).click();
  await page.getByLabel('Optional note').fill('Must watch!');
  await page.getByRole('button', { name: 'Send Recommendation' }).click();
  await expect(page.getByText('Recommendation sent to 1 friend(s).')).toBeVisible();
  await page.getByRole('button', { name: 'Share with Friends' }).click();
  await page.getByRole('button', { name: /Sci-Fi Club \(1\)/i }).click();
  await page.getByRole('button', { name: 'Select Circle' }).click();
  await page.getByLabel('Optional note').fill('Updated note!');
  await page.getByRole('button', { name: 'Send Recommendation' }).click();
  await signOutAndLogin(page, 'fr-e2e-ss3');
  await expect(page.getByRole('link', { name: 'Shared', exact: true })).toBeVisible();
  await signOutAndLogin(page, 'fr-e2e-ss2');
  await expect(page.getByRole('link', { name: 'Shared (1 unread)' })).toBeVisible();
  await page.getByRole('link', { name: 'Shared (1 unread)' }).click();
  await page.getByRole('tab', { name: /Recommended Series/i }).click();
  await expect(page.getByText('Updated note!')).toBeVisible();
  await expect(page.getByText('Must watch!')).toHaveCount(0);
  await page.getByRole('button', { name: 'Add to Watchlist' }).click();
  await expect(page.getByText('In your Watchlist')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Shared', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Dismiss' }).click();
  await expect(page.getByText('No recommended series yet')).toBeVisible();
});

test('E2E-03 & E2E-04: unfriend cleanup, pt-BR localization, and responsive layout', async ({ page }) => {
  const userIds = await seedFriendshipUsers(page, ['fr-e2e-ss4', 'fr-e2e-ss5']);
  await befriendViaUi(page, 'fr-e2e-ss5', 'fr-e2e-ss4');
  const shareRes = await page.request.post(`${BACKEND_URL}/api/series-shares`, { data: { seriesId: 1, recipientUserIds: [userIds.get('fr-e2e-ss5')], note: 'Check this!' } });
  expect(shareRes.ok()).toBe(true);
  await signOutAndLogin(page, 'fr-e2e-ss5');
  await expect(page.getByRole('link', { name: 'Shared (1 unread)' })).toBeVisible();
  await page.goto('/u/fr-e2e-ss4');
  await page.getByRole('button', { name: 'Unfriend' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Unfriend' }).click();
  await expect(page.getByRole('button', { name: 'Add Friend' })).toBeVisible();
  await page.getByRole('link', { name: 'Shared', exact: true }).click();
  await page.getByRole('tab', { name: /Recommended Series/i }).click();
  await expect(page.getByText('No recommended series yet')).toBeVisible();
  await page.getByRole('button', { name: 'PT-BR', exact: true }).click();
  await expect(page.getByRole('tab', { name: /Séries indicadas/i })).toBeVisible();
  await page.setViewportSize({ width: 1280, height: 720 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)).toBe(false);
  await page.setViewportSize({ width: 375, height: 812 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)).toBe(false);
});
