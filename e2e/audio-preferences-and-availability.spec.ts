import { expect, test, type APIRequestContext } from '@playwright/test';
import { BACKEND_URL, loginViaUi, readSeededAdminCredentials } from './helpers/authHelper';
import { FRIEND_E2E_PASSWORD, seedFriendshipUsers, signOutAndLogin } from './helpers/friendshipHelper';

async function ensureStreamingService(request: APIRequestContext, name: string): Promise<string> {
  const listRes = await request.get(`${BACKEND_URL}/api/streaming-services`);
  expect(listRes.status()).toBe(200);
  const { services } = (await listRes.json()) as { services: Array<{ id: string; name: string }> };
  const existing = services.find((svc) => svc.name === name);
  if (existing) return existing.id;
  const createRes = await request.post(`${BACKEND_URL}/api/admin/streaming-services`, {
    data: { name, websiteUrl: 'https://www.viki.com', countries: ['BR', 'US'] },
  });
  expect(createRes.status()).toBe(201);
  const body = (await createRes.json()) as { service: { id: string } };
  return body.service.id;
}

test('E2E-01: profile audio preference visibility and series availability language badges', async ({ page }) => {
  const suffix = Date.now().toString().slice(-6);
  const friendUsername = `ap-friend-${suffix}`;
  const strangerUsername = `ap-stranger-${suffix}`;
  const ids = await seedFriendshipUsers(page, [friendUsername, strangerUsername]);
  const friendId = ids.get(friendUsername)!;
  const admin = readSeededAdminCredentials();
  await loginViaUi(page, admin.username, admin.password);
  await ensureStreamingService(page.request, 'Rakuten Viki');

  await page.goto(`/u/${admin.username}`);
  await page.getByRole('button', { name: 'Edit Profile & Privacy' }).click();
  await expect(page.getByLabel('Audio/Subtitle Preference')).toHaveValue('friends');
  await expect(page.getByLabel('Series Watching Progress')).toHaveValue('friends');
  await page.getByLabel('Watching preference').selectOption('dubbed_only');
  await page.getByLabel('Preferred language (optional)').selectOption('pt-BR');
  await page.getByRole('button', { name: 'Save Changes' }).click();
  await expect(page.getByText('Dubbed only · Portuguese (Brazil)')).toBeVisible();

  const reqRes = await page.request.post(`${BACKEND_URL}/api/friend-requests`, {
    data: { targetUserId: friendId },
  });
  expect(reqRes.status()).toBe(201);
  const { request: friendReq } = (await reqRes.json()) as { request: { id: string } };

  await page.goto('/series/169');
  await page.getByRole('button', { name: /Add Streaming Availability/i }).click();
  await page.getByLabel('Streaming platform').selectOption({ label: 'Rakuten Viki' });
  const dubbedPtBr = page.getByRole('button', { name: 'Dubbed audio languages: Portuguese (Brazil)' });
  await dubbedPtBr.click();
  await expect(dubbedPtBr).toHaveAttribute('aria-pressed', 'true');
  await page.getByLabel(/Subtitled only \(no dubbing\)/i).check();
  await expect(dubbedPtBr).toBeDisabled();
  await expect(dubbedPtBr).toHaveAttribute('aria-pressed', 'false');
  await page.getByRole('button', { name: 'Subtitle languages: Portuguese (Brazil)' }).click();
  await page.getByRole('button', { name: 'Subtitle languages: English' }).click();
  await page.getByRole('button', { name: 'Publish Availability' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  const badges = page.getByTestId('availability-language-badges');
  await expect(badges.getByText('Subtitled only', { exact: true })).toBeVisible();
  await expect(badges.getByText('Subtitles: PT-BR, EN', { exact: true })).toBeVisible();

  await signOutAndLogin(page, strangerUsername);
  await page.goto(`/u/${admin.username}`);
  await expect(page.getByRole('heading', { level: 1, name: new RegExp(admin.username, 'i') })).toBeVisible();
  await expect(page.getByText('Dubbed only · Portuguese (Brazil)')).toHaveCount(0);

  await page.goto('/login');
  await loginViaUi(page, friendUsername, FRIEND_E2E_PASSWORD);
  const acceptRes = await page.request.post(`${BACKEND_URL}/api/friend-requests/${friendReq.id}/accept`);
  expect(acceptRes.status()).toBe(200);
  await page.goto(`/u/${admin.username}`);
  await expect(page.getByText('Dubbed only · Portuguese (Brazil)')).toBeVisible();
});
