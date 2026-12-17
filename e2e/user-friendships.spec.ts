import { expect, test } from '@playwright/test';
import { BACKEND_URL, loginViaUi, signInApiAsAdmin } from './helpers/authHelper';
import { assertFriendsPtBrResponsive, cleanupFriendshipE2eUsers, FRIEND_E2E_PASSWORD, seedFriendshipUsers, sendInviteViaUi, signOutAndLogin } from './helpers/friendshipHelper';
import { navigateViaAccountMenu } from './helpers/navHelper';

test.beforeEach(async ({ request }) => { await cleanupFriendshipE2eUsers(request); });
test.afterAll(async ({ request }) => { await cleanupFriendshipE2eUsers(request); });

test('E2E-01: exact username lookup (vs partial/inactive), invite note, badge, decline, and cancel', async ({ page, request }) => {
  const ids = await seedFriendshipUsers(page, ['fr-e2e-alice', 'fr-e2e-bob', 'fr-e2e-off']);
  await signInApiAsAdmin(request);
  await request.patch(`${BACKEND_URL}/api/users/${ids.get('fr-e2e-off')}`, { data: { isActive: false } });
  await loginViaUi(page, 'fr-e2e-alice', FRIEND_E2E_PASSWORD);
  await page.getByRole('link', { name: 'Friends' }).click();
  await page.getByRole('tab', { name: 'Add Friend' }).click();
  await page.getByLabel('Exact Username').fill('fr-e2e-b');
  await page.getByRole('button', { name: 'Search User' }).click();
  await expect(page.getByText('No active user matched that exact username.')).toBeVisible();
  await page.getByLabel('Exact Username').fill('fr-e2e-off');
  await page.getByRole('button', { name: 'Search User' }).click();
  await expect(page.getByText('No active user matched that exact username.')).toBeVisible();
  await sendInviteViaUi(page, 'fr-e2e-bob', 'English class friend');
  await page.getByRole('tab', { name: /Requests/i }).click();
  await expect(page.getByText(/English class friend/)).toBeVisible();
  await signOutAndLogin(page, 'fr-e2e-bob');
  await expect(page.getByRole('link', { name: 'Friends (1 pending requests)' })).toBeVisible();
  await page.getByRole('link', { name: 'Friends (1 pending requests)' }).click();
  await page.getByRole('tab', { name: /Requests/i }).click();
  await page.getByRole('button', { name: 'Decline' }).click();
  await expect(page.getByRole('link', { name: 'Friends', exact: true })).toBeVisible();
  await signOutAndLogin(page, 'fr-e2e-alice');
  await sendInviteViaUi(page, 'fr-e2e-bob');
  await page.getByRole('tab', { name: /Requests/i }).click();
  await page.getByRole('button', { name: 'Cancel Request' }).click();
  await expect(page.getByText('No pending sent requests.')).toBeVisible();
});

test('E2E-02: accept activates live friends-only profile sections and unfriend revokes access', async ({ page, request }) => {
  await seedFriendshipUsers(page, ['fr-e2e-a2', 'fr-e2e-b2']);
  await loginViaUi(page, 'fr-e2e-b2', FRIEND_E2E_PASSWORD);
  await navigateViaAccountMenu(page, 'My Profile');
  await page.getByRole('button', { name: 'Edit Profile & Privacy' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Short Bio', { exact: true }).fill('Friends only sci-fi fan');
  await dialog.getByRole('combobox', { name: 'Short Bio — Visibility' }).selectOption('friends');
  await dialog.getByRole('button', { name: 'Save Changes' }).click();
  await expect(dialog).toHaveCount(0);
  await signOutAndLogin(page, 'fr-e2e-a2');
  await page.goto('/u/fr-e2e-b2');
  await expect(page.getByText('Friends only sci-fi fan')).toHaveCount(0);
  await page.getByRole('button', { name: 'Add Friend' }).click();
  await page.getByRole('button', { name: 'Send Request' }).click();
  await signOutAndLogin(page, 'fr-e2e-b2');
  await page.getByRole('link', { name: 'Friends (1 pending requests)' }).click();
  await page.getByRole('tab', { name: /Requests/i }).click();
  await page.getByRole('button', { name: 'Accept' }).click();
  await signOutAndLogin(page, 'fr-e2e-a2');
  await page.goto('/u/fr-e2e-b2');
  await expect(page.getByText('Friends only sci-fi fan')).toBeVisible();
  await page.getByRole('button', { name: 'Unfriend' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Unfriend' }).click();
  await expect(page.getByText('Friends only sci-fi fan')).toHaveCount(0);
});

test('E2E-03: block removes friendship, isolates blocked user with 404, and unblock restores none', async ({ page, request }) => {
  await seedFriendshipUsers(page, ['fr-e2e-a3', 'fr-e2e-b3']);
  await loginViaUi(page, 'fr-e2e-a3', FRIEND_E2E_PASSWORD);
  await sendInviteViaUi(page, 'fr-e2e-b3');
  await signOutAndLogin(page, 'fr-e2e-b3');
  await page.getByRole('link', { name: 'Friends (1 pending requests)' }).click();
  await page.getByRole('tab', { name: /Requests/i }).click();
  await page.getByRole('button', { name: 'Accept' }).click();
  await page.goto('/u/fr-e2e-a3');
  await page.getByRole('button', { name: 'Block' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Block' }).click();
  await expect(page.getByText(/You blocked @fr-e2e-a3/i)).toBeVisible();
  await signOutAndLogin(page, 'fr-e2e-a3');
  await page.goto('/u/fr-e2e-b3');
  await expect(page.getByText('User not found')).toBeVisible();
  await signOutAndLogin(page, 'fr-e2e-b3');
  await page.getByRole('link', { name: 'Friends' }).click();
  await page.getByRole('tab', { name: /Blocked/i }).click();
  await page.getByRole('button', { name: 'Unblock' }).click();
  await page.goto('/u/fr-e2e-a3');
  await expect(page.getByRole('button', { name: 'Add Friend' })).toBeVisible();
});

test('E2E-04: renders /friends hub in pt-BR and across 375px & 1280px viewports', async ({ page, request }) => {
  await seedFriendshipUsers(page, ['fr-e2e-a4']);
  await loginViaUi(page, 'fr-e2e-a4', FRIEND_E2E_PASSWORD);
  await page.getByRole('link', { name: 'Friends' }).click();
  await assertFriendsPtBrResponsive(page);
});
