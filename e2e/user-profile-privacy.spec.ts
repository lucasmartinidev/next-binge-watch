import { expect, test } from '@playwright/test';
import { BACKEND_URL, loginViaUi, readSeededAdminCredentials, signInApiAsAdmin } from './helpers/authHelper';
import { assertProfilePtBrResponsive, cleanupUserProfileE2eState, createProfileE2eUsersViaAdmin } from './helpers/userProfileHelper';

test.beforeEach(async ({ request }) => {
  await cleanupUserProfileE2eState(request);
});

test.afterAll(async ({ request }) => {
  await cleanupUserProfileE2eState(request);
});

test('E2E-01: redirects anonymous visitors to /login and shows owner default profile via header link', async ({ page }) => {
  await page.goto('/u/admin');
  await expect(page).toHaveURL(/\/login/);
  const admin = readSeededAdminCredentials();
  await loginViaUi(page, admin.username, admin.password);
  await page.getByRole('link', { name: 'My Profile' }).click();
  await expect(page).toHaveURL(new RegExp(`/u/${admin.username}$`));
  await expect(page.getByText(`@${admin.username}`)).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Watching Statistics' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Streaming Subscriptions' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Edit Profile & Privacy' })).toBeVisible();
});

test('E2E-02: owner edits profile & granular visibility; second user observes exact filtered profile & payload', async ({ page }) => {
  await createProfileE2eUsersViaAdmin(page, ['prof-e2e-alice', 'prof-e2e-bob']);
  await loginViaUi(page, 'prof-e2e-alice', 'ProfileUser123!');
  await page.getByRole('link', { name: 'My Profile' }).click();
  await page.getByRole('button', { name: 'Edit Profile & Privacy' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Display Name', { exact: true }).fill('Alice Profile');
  await dialog.getByLabel('Short Bio', { exact: true }).fill('Loves sci-fi shows');
  await dialog.getByLabel('Country (ISO-2)', { exact: true }).fill('BR');
  await dialog.getByRole('combobox', { name: 'Short Bio — Visibility' }).selectOption('public');
  await dialog.getByRole('combobox', { name: 'Country (ISO-2) — Visibility' }).selectOption('friends');
  await dialog.getByRole('combobox', { name: 'Watching Statistics' }).selectOption('public');
  await dialog.getByRole('button', { name: 'Save Changes' }).click();
  await expect(dialog).toHaveCount(0);
  await expect(page.getByText('Alice Profile')).toBeVisible();
  await page.getByRole('button', { name: 'Sign Out' }).click();
  await loginViaUi(page, 'prof-e2e-bob', 'ProfileUser123!');
  await page.goto('/u/PROF-E2E-ALICE');
  await expect(page.getByText('Alice Profile')).toBeVisible();
  await expect(page.getByText('Loves sci-fi shows')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Watching Statistics' })).toBeVisible();
  await expect(page.getByText('Country: BR')).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Streaming Subscriptions' })).toHaveCount(0);
  const rawRes = await page.request.get(`${BACKEND_URL}/api/profiles/prof-e2e-alice`);
  expect(rawRes.status()).toBe(200);
  const rawBody = await rawRes.json();
  expect(rawBody.profile.country).toBeNull();
  expect(rawBody.profile.subscriptions).toBeNull();
  expect(rawBody.profile.email).toBeUndefined();
  expect(rawBody.profile.visibility).toBeUndefined();
});

test('E2E-03: renders all-private fallback for restricted profiles and 404 for unknown/inactive users', async ({ page, request }) => {
  const ids = await createProfileE2eUsersViaAdmin(page, ['prof-e2e-priv', 'prof-e2e-viewer', 'prof-e2e-inactive']);
  await signInApiAsAdmin(request);
  await request.patch(`${BACKEND_URL}/api/users/${ids.get('prof-e2e-inactive')}`, { data: { isActive: false } });
  await loginViaUi(page, 'prof-e2e-priv', 'ProfileUser123!');
  await page.getByRole('link', { name: 'My Profile' }).click();
  await page.getByRole('button', { name: 'Edit Profile & Privacy' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('combobox', { name: 'Display Name — Visibility' }).selectOption('private');
  await dialog.getByRole('combobox', { name: 'Avatar Color — Visibility' }).selectOption('private');
  await dialog.getByRole('button', { name: 'Save Changes' }).click();
  await expect(dialog).toHaveCount(0);
  await page.getByRole('button', { name: 'Sign Out' }).click();
  await loginViaUi(page, 'prof-e2e-viewer', 'ProfileUser123!');
  await page.goto('/u/prof-e2e-priv');
  await expect(page.getByTestId('profile-avatar-neutral')).toBeVisible();
  await expect(page.getByText('This user keeps their profile details private.')).toBeVisible();
  await page.goto('/u/prof-e2e-inactive');
  await expect(page.getByRole('heading', { name: 'User not found' })).toBeVisible();
  await page.goto('/u/does-not-exist-xyz');
  await expect(page.getByRole('heading', { name: 'User not found' })).toBeVisible();
});

test('E2E-04: supports bilingual pt-BR/en localization and responsive mobile/desktop layout', async ({ page }) => {
  const admin = readSeededAdminCredentials();
  await loginViaUi(page, admin.username, admin.password);
  await page.getByRole('link', { name: 'My Profile' }).click();
  await assertProfilePtBrResponsive(page);
});
