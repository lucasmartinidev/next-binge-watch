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
  return ((await createRes.json()) as { service: { id: string } }).service.id;
}

async function befriend(page: Parameters<typeof signOutAndLogin>[0], sender: string, targetId: string, recipient: string) {
  await signOutAndLogin(page, sender);
  const reqRes = await page.request.post(`${BACKEND_URL}/api/friend-requests`, { data: { targetUserId: targetId } });
  expect(reqRes.status()).toBe(201);
  const reqId = ((await reqRes.json()) as { request: { id: string } }).request.id;
  await signOutAndLogin(page, recipient);
  const accRes = await page.request.post(`${BACKEND_URL}/api/friend-requests/${reqId}/accept`);
  expect(accRes.status()).toBe(200);
}

test('E2E-01: anti-spoiler recommendation tracking and smart context Share Modal', async ({ page }) => {
  const unauthorizedCalls: string[] = [];
  page.on('response', (res) => {
    if (res.status() === 401 && res.url().includes('/series-shares/')) unauthorizedCalls.push(res.url());
  });
  await page.goto('/series/169');
  await expect(page.getByRole('heading', { name: /Friend Recommendations/i })).toHaveCount(0);
  expect(unauthorizedCalls).toEqual([]);

  const suffix = Date.now().toString().slice(-6);
  const alice = `rec-alice-${suffix}`;
  const bob = `rec-bob-${suffix}`;
  const dora = `rec-dora-${suffix}`;
  const ids = await seedFriendshipUsers(page, [alice, bob, dora]);
  const admin = readSeededAdminCredentials();
  await loginViaUi(page, admin.username, admin.password);
  const vikiId = await ensureStreamingService(page.request, 'Rakuten Viki');
  const avRes = await page.request.post(`${BACKEND_URL}/api/series/169/streaming-availability`, {
    data: { streamingServiceId: vikiId, countryCode: 'BR', subtitledOnly: true, subtitleLanguages: ['pt-BR'] },
  });
  expect([201, 409]).toContain(avRes.status());

  await befriend(page, alice, ids.get(bob)!, bob);
  await page.request.patch(`${BACKEND_URL}/api/profile`, {
    data: { audioPreference: 'dubbed_only', preferredAudioLanguage: 'pt-BR', visibility: { watchingProgress: 'friends', subscriptions: 'friends', audioPreference: 'friends' } },
  });
  await page.request.post(`${BACKEND_URL}/api/subscriptions`, {
    data: { streamingServiceId: vikiId, startDate: '2025-01-01', renewalPeriod: 'monthly' },
  });
  await page.request.post(`${BACKEND_URL}/api/watchlist`, { data: { seriesId: 169, status: 'watching' } });

  await befriend(page, alice, ids.get(dora)!, dora);
  await page.request.patch(`${BACKEND_URL}/api/profile`, {
    data: { audioPreference: 'dubbed_only', preferredAudioLanguage: 'pt-BR', visibility: { watchingProgress: 'private', subscriptions: 'private', audioPreference: 'private' } },
  });

  await signOutAndLogin(page, alice);
  await page.goto('/series/169');
  await page.getByRole('button', { name: 'Recommend to friends' }).click();
  await expect(page.getByText('Subscribes to Rakuten Viki')).toBeVisible();
  await expect(page.getByText('Subtitled only on Rakuten Viki')).toBeVisible();
  await expect(page.getByText('Private progress')).toBeVisible();

  await page.getByRole('button', { name: 'Hide already watched/saved' }).click();
  await expect(page.getByText(`@${bob}`)).toHaveCount(0);
  await expect(page.getByText(`@${dora}`).first()).toBeVisible();
  await page.getByRole('button', { name: 'Hide already watched/saved' }).click();

  await page.locator('label', { hasText: `@${bob}` }).getByRole('checkbox').check();
  await page.locator('label', { hasText: `@${dora}` }).getByRole('checkbox').check();
  await page.getByLabel('Optional note').fill('First note');
  await page.getByRole('button', { name: 'Send Recommendation' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);

  const recs = page.getByRole('region', { name: 'Friend Recommendations' });
  await expect(recs.getByText(`@${bob}`).first()).toBeVisible();
  await expect(recs.getByText(`@${dora}`).first()).toBeVisible();
  await expect(recs.getByText('Private progress')).toBeVisible();
  await expect(recs.getByRole('progressbar')).toBeVisible();

  await page.goto('/login');
  await loginViaUi(page, bob, FRIEND_E2E_PASSWORD);
  const inbox = ((await (await page.request.get(`${BACKEND_URL}/api/series-shares/inbox`)).json()) as { items: Array<{ id: string }> }).items;
  expect(inbox.length).toBeGreaterThan(0);
  expect((await page.request.delete(`${BACKEND_URL}/api/series-shares/${inbox[0].id}`)).status()).toBe(204);

  await signOutAndLogin(page, alice);
  await page.goto('/series/169');
  const recsAfterDismiss = page.getByRole('region', { name: 'Friend Recommendations' });
  await expect(recsAfterDismiss.getByText(`@${bob}`).first()).toBeVisible();
  await recsAfterDismiss.locator('li', { hasText: `@${bob}` }).getByRole('button', { name: 'Update note / Resend' }).click();
  await page.getByLabel('Optional note').fill('Updated S2 note');
  await page.getByRole('button', { name: 'Send Recommendation' }).click();
  await expect(recsAfterDismiss.getByText(/Updated S2 note/)).toBeVisible();
});
