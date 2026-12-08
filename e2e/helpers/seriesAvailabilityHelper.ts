import { expect, type APIRequestContext, type Page } from '@playwright/test';
import { BACKEND_URL, signInApiAsAdmin } from './authHelper';
import { cleanupWatchStreamingState } from './watchStreamingHelper';

export async function cleanupAvailabilityState(request: APIRequestContext): Promise<void> {
  await cleanupWatchStreamingState(request);
  await signInApiAsAdmin(request);
  for (const seriesId of [169, 82]) {
    const res = await request.get(`${BACKEND_URL}/api/series/${seriesId}/streaming-availability`);
    if (!res.ok()) continue;
    const data = (await res.json()) as { entries: Array<{ id: string }> };
    for (const entry of data.entries) {
      await request.delete(`${BACKEND_URL}/api/series/${seriesId}/streaming-availability/${entry.id}`).catch(() => {});
    }
  }
  const usersRes = await request.get(`${BACKEND_URL}/api/users`);
  if (usersRes.ok()) {
    const { users } = (await usersRes.json()) as { users: Array<{ id: string; username: string }> };
    for (const user of users.filter((u) => u.username.startsWith('avail-e2e-'))) {
      await request.delete(`${BACKEND_URL}/api/users/${user.id}`).catch(() => {});
    }
  }
}

export async function seedAvailabilityApi(
  request: APIRequestContext,
  seriesId: number,
  input: { serviceName: string; countryCode?: string; availableFrom?: string; availableTo?: string },
): Promise<void> {
  await signInApiAsAdmin(request);
  const svcRes = await request.get(`${BACKEND_URL}/api/streaming-services`);
  const { services } = (await svcRes.json()) as { services: Array<{ id: string; name: string }> };
  const streamingServiceId = services.find((s) => s.name === input.serviceName)!.id;
  await request.post(`${BACKEND_URL}/api/series/${seriesId}/streaming-availability`, {
    data: { streamingServiceId, countryCode: input.countryCode, availableFrom: input.availableFrom, availableTo: input.availableTo },
  });
}

export async function addAvailabilityViaUi(
  page: Page,
  input: { service: string; countryCode?: string; availableFrom?: string; availableTo?: string },
): Promise<void> {
  const section = page.getByRole('region', { name: 'Where to Stream' });
  await section.getByRole('button', { name: 'Add Streaming Availability' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Streaming platform').selectOption({ label: input.service });
  if (input.countryCode) await dialog.getByLabel('Country code (ISO-2)').fill(input.countryCode);
  if (input.availableFrom) await dialog.getByLabel('Available from (optional)').fill(input.availableFrom);
  if (input.availableTo) await dialog.getByLabel('Available until / leaving date (optional)').fill(input.availableTo);
  await dialog.getByRole('button', { name: 'Publish Availability' }).click();
  await expect(dialog).toHaveCount(0);
}

export async function assertAvailabilityPtBrResponsive(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'PT-BR', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Onde Assistir' })).toBeVisible();
  await page.setViewportSize({ width: 1280, height: 720 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)).toBe(false);
  await page.setViewportSize({ width: 375, height: 812 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)).toBe(false);
  await page.getByRole('button', { name: 'EN', exact: true }).click();
}
