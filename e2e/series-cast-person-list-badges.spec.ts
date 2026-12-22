import { expect, test } from '@playwright/test';
import { BACKEND_URL, loginViaUi, readSeededAdminCredentials } from './helpers/authHelper';

type SeriesPayload = {
  cast: Array<{ personId: number; name: string }>;
  crew: Array<{ personId: number; name: string }>;
};

test('E2E-01: series profile displays shortest-name +N and truncated pills on cast and crew and refreshes after mutations', async ({ page }) => {
  const admin = readSeededAdminCredentials();
  await loginViaUi(page, admin.username, admin.password);

  const seriesRes = await page.request.get(`${BACKEND_URL}/api/series/169?lang=en`);
  expect(seriesRes.status()).toBe(200);
  const series = (await seriesRes.json()) as SeriesPayload;
  const castPerson = series.cast[0];
  const crewPerson = series.crew[0];
  expect(castPerson).toBeTruthy();
  expect(crewPerson).toBeTruthy();

  const createList = async (name: string, color: string) => {
    const res = await page.request.post(`${BACKEND_URL}/api/lists`, {
      data: { name, entityType: 'person', icon: 'star', color },
    });
    expect(res.status()).toBe(201);
    return (await res.json()) as { id: string; name: string };
  };

  const humor = await createList('Humor', 'cyan');
  const drama = await createList('Drama', 'pink');
  const longList = await createList('Favoritos Americanos', 'amber');

  const putCast = await page.request.put(`${BACKEND_URL}/api/people/${castPerson.personId}/lists`, {
    data: { customListIds: [humor.id, drama.id] },
  });
  expect(putCast.status()).toBe(200);

  const putCrew = await page.request.put(`${BACKEND_URL}/api/people/${crewPerson.personId}/lists`, {
    data: { customListIds: [longList.id] },
  });
  expect(putCrew.status()).toBe(200);

  await page.goto('/series/169');
  const castPill = page.getByText('Drama +1').first();
  await expect(castPill).toBeVisible();
  await expect(castPill).toHaveAttribute('title', /Drama, Humor/);

  const crewPill = page.getByText('Favoritos Ame...').first();
  await expect(crewPill).toBeVisible();
  await expect(crewPill).toHaveAttribute('title', /Favoritos Americanos/);

  const renameRes = await page.request.patch(`${BACKEND_URL}/api/lists/${longList.id}`, {
    data: { name: 'Tops', color: 'emerald' },
  });
  expect(renameRes.status()).toBe(200);

  await page.reload();
  await expect(page.getByText('Tops').first()).toBeVisible();

  const clearCastRes = await page.request.put(`${BACKEND_URL}/api/people/${castPerson.personId}/lists`, {
    data: { customListIds: [] },
  });
  expect(clearCastRes.status()).toBe(200);

  await page.reload();
  await expect(page.getByText('Drama +1')).toHaveCount(0);
});
