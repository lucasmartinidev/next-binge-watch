import { expect, test, type APIRequestContext, type Page } from '@playwright/test';
import { BACKEND_URL, loginViaUi, readSeededAdminCredentials, signInApiAsAdmin } from './helpers/authHelper';
import { signOutViaUi, switchLocaleViaUi } from './helpers/navHelper';

async function cleanupState(request: APIRequestContext) {
  await signInApiAsAdmin(request);
  const res = await request.get(`${BACKEND_URL}/api/lists`);
  if (res.ok()) {
    const data = (await res.json()) as { customLists: Array<{ id: string }> };
    for (const list of data.customLists) {
      await request.delete(`${BACKEND_URL}/api/lists/${list.id}`).catch(() => { });
    }
  }
  await request.put(`${BACKEND_URL}/api/preferences`, { data: { locale: 'en' } }).catch(() => { });
}

function makeSeriesFixture(peopleCount = 10) {
  const cast = Array.from({ length: peopleCount - 1 }, (_, i) => ({
    personId: i + 1,
    name: `Cast Star ${i + 1}`,
    imageUrl: null,
    characterName: `Character ${i + 1}`,
  }));
  const crew = [
    { personId: 1, name: 'Cast Star 1', imageUrl: null, role: 'Executive Producer' },
    { personId: peopleCount, name: `Crew Lead ${peopleCount}`, imageUrl: null, role: 'Creator' },
  ];
  return {
    id: 99901,
    name: 'Fixture Ensemble',
    localizedName: null,
    showType: 'Scripted',
    status: 'Running',
    premiered: '2024-01-01',
    ended: null,
    genres: ['Drama'],
    rating: 9.0,
    networkName: 'HBO',
    imageUrl: null,
    summary: 'Ensemble test show.',
    tvmazeUrl: 'https://www.tvmaze.com/shows/99901',
    cast,
    crew,
    seasons: [],
    tracking: { inWatchlist: false, status: null, watchedEpisodes: 0, totalEpisodes: 0, progressPercent: 0, nextEpisode: null },
    lists: [],
    partialData: false,
  };
}

async function stubSeriesProfile(page: Page, peopleCount = 10) {
  await page.route('**/api/series/99901**', async (route) => {
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(makeSeriesFixture(peopleCount)) });
  });
}

async function stubPeopleEndpoints(page: Page) {
  await page.route('**/api/people/*', async (route) => {
    const url = route.request().url();
    if (url.includes('/lists')) {
      await route.continue();
      return;
    }
    const id = Number(url.split('/people/')[1]?.split('?')[0]);
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        id,
        name: id === 10 ? 'Crew Lead 10' : `Cast Star ${id}`,
        imageUrl: null,
        country: 'United States',
        birthday: null,
        deathday: null,
        gender: null,
        tvmazeUrl: `https://www.tvmaze.com/people/${id}`,
        lists: [],
        castCredits: [],
        crewCredits: [],
        partialData: false,
      }),
    });
  });
}

test.describe('Collaborations Multi-Person Selection & 8-Person Limit', () => {
  test.beforeEach(async ({ request }) => {
    await cleanupState(request);
  });

  test.afterAll(async ({ request }) => {
    await cleanupState(request);
  });

  test('E2E-01: Series Profile hides trigger for visitors, deduplicates Cast+Crew, and hands off without auto-search', async ({ page }) => {
    await stubSeriesProfile(page, 4);
    await page.goto('/series/99901');
    await expect(page.getByRole('heading', { level: 1, name: 'Fixture Ensemble' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Select for Collaborations' })).toHaveCount(0);

    await loginViaUi(page);
    let searchCalls = 0;
    await page.route('**/api/collaborations/search**', async (route) => {
      searchCalls += 1;
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          selectedPeople: [
            { id: 1, name: 'Cast Star 1', imageUrl: null, country: 'United States', tvmazeUrl: 'https://www.tvmaze.com/people/1' },
            { id: 4, name: 'Crew Lead 4', imageUrl: null, country: 'United States', tvmazeUrl: 'https://www.tvmaze.com/people/4' },
          ],
          total: 1,
          partialData: false,
          failedPersonIds: [],
          items: [
            {
              seriesId: 99901,
              seriesName: 'Fixture Ensemble',
              imageUrl: null,
              premieredYear: '2024',
              rating: 9.0,
              genres: ['Drama'],
              tvmazeUrl: 'https://www.tvmaze.com/shows/99901',
              matchCount: 2,
              totalSelected: 2,
              isFullMatch: true,
              contributors: [
                { personId: 1, personName: 'Cast Star 1', imageUrl: null, credits: [{ creditType: 'cast', role: 'Character 1' }] },
                { personId: 4, personName: 'Crew Lead 4', imageUrl: null, credits: [{ creditType: 'crew', role: 'Creator' }] },
              ],
              lists: [],
            },
          ],
        }),
      });
    });

    await page.goto('/series/99901');
    await page.getByRole('button', { name: 'Select for Collaborations' }).click();
    await expect(page.getByText('0 / 8 selected').first()).toBeVisible();
    await expect(page.getByRole('button', { name: 'Explore Collaborations' })).toBeDisabled();

    const person1Cards = page.getByRole('button', { name: 'Select Cast Star 1 for collaborations' });
    await expect(person1Cards).toHaveCount(2);
    await person1Cards.first().click();
    await expect(person1Cards.nth(0)).toHaveAttribute('aria-pressed', 'true');
    await expect(person1Cards.nth(1)).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByText('1 / 8 selected').first()).toBeVisible();

    await page.getByRole('button', { name: 'Select Crew Lead 4 for collaborations' }).click();
    await expect(page.getByText('2 / 8 selected').first()).toBeVisible();
    await page.getByRole('button', { name: 'Explore Collaborations' }).click();

    await expect(page).toHaveURL(/\/collaborations\?personIds=1,4$/);
    await expect(page.getByRole('heading', { level: 1, name: 'People Collaborations' })).toBeVisible();
    await expect(page.getByText('2 / 8 selected')).toBeVisible();
    await expect(page.getByText('Cast Star 1')).toBeVisible();
    await expect(page.getByText('Crew Lead 4')).toBeVisible();
    expect(searchCalls).toBe(0);

    const searchBtn = page.getByRole('button', { name: 'Search Collaborations' });
    await expect(searchBtn).toBeEnabled();
    await searchBtn.click();
    await expect(page.getByRole('link', { name: 'Fixture Ensemble', exact: true }).first()).toBeVisible();
    expect(searchCalls).toBe(1);
  });

  test('E2E-02: Custom People List handles empty state, Remove suppression, Cancel, and 1-person handoff', async ({ page, request }) => {
    await signInApiAsAdmin(request);
    const listRes = await request.post(`${BACKEND_URL}/api/lists`, {
      data: { name: 'E2E Directors', entityType: 'person', icon: 'users', color: 'pink' },
    });
    const peopleList = (await listRes.json()) as { id: string };

    await loginViaUi(page);
    await page.goto(`/watchlist/${peopleList.id}`);
    const emptyStartBtn = page.getByRole('button', { name: 'Select for Collaborations' });
    await expect(emptyStartBtn).toBeDisabled();

    const searchRes = await request.get(`${BACKEND_URL}/api/collaborations/people?q=Bryan%20Cranston&limit=1`);
    const bryan = ((await searchRes.json()) as { items: Array<{ id: number }> }).items[0];
    await request.put(`${BACKEND_URL}/api/people/${bryan.id}/lists`, { data: { customListIds: [peopleList.id] } });

    await page.reload();
    await page.getByRole('button', { name: 'Select for Collaborations' }).click();
    await expect(page.getByRole('button', { name: /Remove from list/i })).toHaveCount(0);

    await page.getByRole('button', { name: /Select Bryan Cranston for collaborations/i }).click();
    await expect(page.getByText('1 / 8 selected').first()).toBeVisible();
    await page.getByRole('button', { name: 'Cancel' }).click();
    await expect(page.getByRole('button', { name: /Remove from list Bryan Cranston/i })).toBeVisible();

    await page.getByRole('button', { name: 'Select for Collaborations' }).click();
    await page.getByRole('button', { name: /Select Bryan Cranston for collaborations/i }).click();
    await page.getByRole('button', { name: 'Explore Collaborations' }).click();

    await expect(page).toHaveURL(new RegExp(`/collaborations\\?personIds=${bryan.id}$`));
    await expect(page.getByRole('heading', { level: 1, name: 'People Collaborations' })).toBeVisible();
    await expect(page.getByText('1 / 8 selected')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Search Collaborations' })).toBeDisabled();
  });

  test('E2E-03: 8-person cap enforcement, deep-link reload hydration, and unauthenticated redirect preservation', async ({ page }) => {
    await stubSeriesProfile(page, 10);
    await stubPeopleEndpoints(page);
    await loginViaUi(page);
    await page.goto('/series/99901');

    await page.getByRole('button', { name: 'Select for Collaborations' }).click();
    for (let id = 1; id <= 8; id += 1) {
      const selector = id === 1 ? 'Select Cast Star 1 for collaborations' : `Select Cast Star ${id} for collaborations`;
      await page.getByRole('button', { name: selector }).first().click();
    }
    await expect(page.getByText('8 / 8 selected').first()).toBeVisible();
    await page.getByRole('button', { name: 'Select Cast Star 9 for collaborations' }).click();
    await expect(page.getByRole('alert')).toHaveText(/Maximum of 8 people reached/i);

    await page.getByRole('button', { name: 'Explore Collaborations' }).click();
    await expect(page).toHaveURL(/\/collaborations\?personIds=1,2,3,4,5,6,7,8$/);

    await page.reload();
    await expect(page.getByText('8 / 8 selected')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Search Collaborations' })).toBeEnabled();

    await signOutViaUi(page);
    await page.goto('/collaborations?personIds=1,2,2,3');
    await expect(page).toHaveURL(/\/login$/);

    const creds = readSeededAdminCredentials();
    await page.getByLabel(/Username or email/i).fill(creds.username);
    await page.getByLabel(/^Password$/i).fill(creds.password);
    await page.locator('form').getByRole('button', { name: /^Sign In$/i }).click();

    await expect(page).toHaveURL(/\/collaborations\?personIds=1,2,2,3$/);
    await expect(page.getByText('3 / 8 selected')).toBeVisible();
  });

  test('E2E-04: bilingual pt-BR localization, keyboard toggle navigation, and mobile 375px responsiveness', async ({ page }) => {
    await stubSeriesProfile(page, 24);
    await loginViaUi(page);
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/series/99901');
    await switchLocaleViaUi(page, 'PT-BR');

    const startBtn = page.getByRole('button', { name: 'Selecionar para Colaborações' });
    await expect(startBtn).toBeVisible();
    await startBtn.focus();
    await page.keyboard.press('Enter');

    await expect(page.getByText('0 / 8 selecionadas').first()).toBeVisible();
    const firstCard = page.getByRole('button', { name: 'Selecionar Cast Star 1 para colaborações' }).first();
    await firstCard.focus();
    await page.keyboard.press('Space');
    await expect(firstCard).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByText('1 / 8 selecionadas').first()).toBeVisible();

    await page.evaluate(() => window.scrollTo(0, 900));
    const mobileOverlap = await page.evaluate(() => {
      const header = document.querySelector('header')?.getBoundingClientRect();
      const toolbar = document.querySelector('div[role="region"]')?.getBoundingClientRect();
      return Boolean(header && toolbar && toolbar.top < header.bottom);
    });
    expect(mobileOverlap).toBe(false);

    const hasHorizontalOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(hasHorizontalOverflow).toBe(false);

    await page.keyboard.press('Escape');
    await expect(page.getByRole('button', { name: 'Selecionar para Colaborações' })).toBeVisible();
  });
});
