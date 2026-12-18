import { expect, test } from '@playwright/test';
import { loginViaUi, readSeededAdminCredentials } from './helpers/authHelper';
import { cleanupFriendshipE2eUsers, FRIEND_E2E_PASSWORD, seedFriendshipUsers, signOutAndLogin } from './helpers/friendshipHelper';
import { navigateViaAccountMenu, openAccountMenu, signOutViaUi, switchLocaleViaUi } from './helpers/navHelper';

test.beforeEach(async ({ request }) => { await cleanupFriendshipE2eUsers(request); });
test.afterAll(async ({ request }) => { await cleanupFriendshipE2eUsers(request); });

test('E2E-01 (AC-01, AC-02, AC-03): single-row desktop header, brand home nav, Avatar Dropdown ADMIN menu, Escape/outside close & i18n', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('/');
  await expect(page.getByRole('link', { name: 'Sign In' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'PT-BR', exact: true })).toBeVisible();
  await expect(page.getByTestId('account-menu-trigger')).toHaveCount(0);
  const admin = readSeededAdminCredentials();
  await loginViaUi(page, admin.username, admin.password);
  await expect(page.getByTestId('header-account-row')).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Home' })).toHaveCount(0);
  for (const label of ['Watchlist', 'Collaborations', 'Friends', 'Shared']) {
    await expect(page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: label })).toBeVisible();
  }
  await page.getByRole('link', { name: 'Watchlist' }).click();
  await expect(page).toHaveURL('/watchlist');
  await page.getByRole('link', { name: 'NEXT BINGE WATCH' }).click();
  await expect(page).toHaveURL('/');
  await openAccountMenu(page);
  const menu = page.getByRole('menu');
  for (const item of ['My Profile', 'Subscriptions', 'Change Password', 'Users', 'Streaming Services']) {
    await expect(menu.getByRole('menuitem', { name: item })).toBeVisible();
  }
  await page.keyboard.press('Escape');
  await expect(menu).toHaveCount(0);
  await openAccountMenu(page);
  await page.locator('main').click({ position: { x: 10, y: 10 } });
  await expect(menu).toHaveCount(0);
  await switchLocaleViaUi(page, 'PT-BR');
  await openAccountMenu(page);
  await expect(page.getByRole('menu').getByRole('menuitem', { name: 'Meu Perfil' })).toBeVisible();
  await expect(page.getByRole('menu').getByRole('menuitem', { name: 'Serviços de Streaming' })).toBeVisible();
  await switchLocaleViaUi(page, 'EN');
  await signOutViaUi(page);
  await expect(page.getByRole('link', { name: 'Sign In' })).toBeVisible();
});

test('E2E-02 (AC-01, AC-05): live header avatar sync, My Profile owner hub, ADMIN card, USER restriction, and visitor isolation', async ({ page }) => {
  await seedFriendshipUsers(page, ['fr-e2e-nav1']);
  const admin = readSeededAdminCredentials();
  await loginViaUi(page, admin.username, admin.password);
  await navigateViaAccountMenu(page, 'My Profile');
  await expect(page.getByTestId('profile-owner-quick-actions')).toBeVisible();
  await expect(page.getByTestId('profile-admin-card')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Manage subscriptions' })).toHaveAttribute('href', '/subscriptions');
  await page.getByRole('button', { name: 'Edit Profile & Privacy' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Display Name', { exact: true }).fill('Admin UX');
  await dialog.getByRole('radio', { name: 'Emerald' }).click();
  await dialog.getByRole('button', { name: 'Save Changes' }).click();
  await expect(dialog).toHaveCount(0);
  await expect(page.getByTestId('account-menu-trigger')).toContainText('Admin UX');
  await page.getByRole('button', { name: 'Edit Profile & Privacy' }).click();
  await page.getByRole('dialog').getByLabel('Display Name', { exact: true }).fill('');
  await page.getByRole('dialog').getByRole('button', { name: 'Save Changes' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.goto('/u/fr-e2e-nav1');
  await expect(page.getByTestId('profile-owner-quick-actions')).toHaveCount(0);
  await expect(page.getByTestId('profile-admin-card')).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Manage subscriptions' })).toHaveCount(0);
  await signOutAndLogin(page, 'fr-e2e-nav1');
  await openAccountMenu(page);
  await expect(page.getByRole('menu').getByRole('menuitem', { name: 'Users' })).toHaveCount(0);
  await page.getByRole('menu').getByRole('menuitem', { name: 'My Profile' }).click();
  await expect(page.getByTestId('profile-owner-quick-actions')).toBeVisible();
  await expect(page.getByTestId('profile-admin-card')).toHaveCount(0);
});

test('E2E-03 (AC-04, AC-06): mobile 375px compact bar, notification dot, slide-over drawer sections, pt-BR, and zero overflow', async ({ page }) => {
  await seedFriendshipUsers(page, ['fr-e2e-nav2', 'fr-e2e-nav3']);
  await loginViaUi(page, 'fr-e2e-nav2', FRIEND_E2E_PASSWORD);
  await page.goto('/u/fr-e2e-nav3');
  await page.getByRole('button', { name: 'Add Friend' }).click();
  await page.getByRole('button', { name: 'Send Request' }).click();
  await signOutAndLogin(page, 'fr-e2e-nav3');
  await page.setViewportSize({ width: 375, height: 812 });
  await expect(page.getByTestId('mobile-menu-trigger')).toBeVisible();
  await expect(page.getByTestId('mobile-menu-dot')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)).toBe(false);
  await page.getByTestId('mobile-menu-trigger').click();
  const drawer = page.getByRole('dialog');
  await expect(drawer).toBeVisible();
  await expect(drawer.getByRole('link', { name: /Friends/i })).toContainText('1');
  await expect(drawer.getByRole('link', { name: 'My Profile' })).toBeVisible();
  await expect(drawer.getByRole('link', { name: 'Users' })).toHaveCount(0);
  await drawer.getByRole('button', { name: 'PT-BR', exact: true }).click();
  await expect(drawer.getByRole('link', { name: 'Meu Perfil' })).toBeVisible();
  await drawer.getByRole('button', { name: 'EN', exact: true }).click();
  await drawer.getByRole('link', { name: /Friends/i }).click();
  await expect(page).toHaveURL('/friends');
  await expect(drawer).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)).toBe(false);
});
