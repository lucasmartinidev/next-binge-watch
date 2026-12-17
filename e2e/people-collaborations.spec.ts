import { expect, test, type APIRequestContext, type Page } from '@playwright/test';
import { BACKEND_URL, loginViaUi, readSeededAdminCredentials, signInApiAsAdmin } from './helpers/authHelper';
import { switchLocaleViaUi } from './helpers/navHelper';

async function resolvePersonId(request: APIRequestContext, name: string): Promise<number> {
  await signInApiAsAdmin(request);
  const res = await request.get(`${BACKEND_URL}/api/collaborations/people?q=${encodeURIComponent(name)}&limit=1`);
  const data = (await res.json()) as { items: Array<{ id: number }> };
  return data.items[0].id;
}

async function cleanupState(request: APIRequestContext) {
  await signInApiAsAdmin(request);
  await request.delete(`${BACKEND_URL}/api/watchlist/169`).catch(() => { });
  await request.delete(`${BACKEND_URL}/api/watchlist/27845`).catch(() => { });
  const res = await request.get(`${BACKEND_URL}/api/lists`);
  if (res.ok()) {
    const data = (await res.json()) as { customLists: Array<{ id: string }> };
    for (const list of data.customLists) {
      await request.delete(`${BACKEND_URL}/api/lists/${list.id}`).catch(() => { });
    }
  }
  await request.put(`${BACKEND_URL}/api/preferences`, { data: { locale: 'en' } }).catch(() => { });
}

async function selectSuggestion(page: Page, query: string, expectedName: RegExp) {
  const input = page.getByRole('combobox');
  await input.click();
  await input.fill(query);
  const option = page.getByRole('option', { name: expectedName }).first();
  await expect(option).toBeVisible({ timeout: 15_000 });
  await option.dispatchEvent('mousedown');
}

test.describe('People Collaborations Explorer', () => {
  test.beforeEach(async ({ request }) => {
    await cleanupState(request);
  });

  test.afterAll(async ({ request }) => {
    await cleanupState(request);
  });

  test('E2E-01: hides nav link for guests, redirects /collaborations and Person Profile CTA to login, and returns pre-selected', async ({ page, request }) => {
    const bryanId = await resolvePersonId(request, 'Bryan Cranston');
    const creds = readSeededAdminCredentials();
    await page.goto('/');
    await expect(page.getByRole('link', { name: /^Collaborations$/i })).toHaveCount(0);

    await page.goto(`/people/${bryanId}`);
    await expect(page.getByRole('heading', { level: 1, name: /Bryan Cranston/i })).toBeVisible({ timeout: 15_000 });
    await page.getByRole('button', { name: /Explore Collaborations/i }).click();
    await expect(page).toHaveURL(/\/login$/);

    await page.getByLabel(/Username or email/i).fill(creds.username);
    await page.getByLabel(/^Password$/i).fill(creds.password);
    await page.locator('form').getByRole('button', { name: /^Sign In$/i }).click();

    await expect(page).toHaveURL(new RegExp(`/collaborations\\?personId=${bryanId}`));
    await expect(page.getByText('1 / 8 selected')).toBeVisible();
    await expect(page.getByText('Bryan Cranston')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Search Collaborations' })).toBeDisabled();
  });

  test('E2E-02: nav empty launch, custom_list_people tags in suggestions, 2-8 bounds, and full/partial cast+crew results', async ({ page, request }) => {
    const bryanId = await resolvePersonId(request, 'Bryan Cranston');
    const listRes = await request.post(`${BACKEND_URL}/api/lists`, {
      data: { name: 'Legends', entityType: 'person', icon: 'star', color: 'amber' },
    });
    const legendsList = (await listRes.json()) as { id: string };
    await request.put(`${BACKEND_URL}/api/people/${bryanId}/lists`, { data: { customListIds: [legendsList.id] } });

    await loginViaUi(page);
    await page.getByRole('link', { name: /^Collaborations$/i }).click();
    await expect(page).toHaveURL(/\/collaborations$/);
    await expect(page.getByText('0 / 8 selected')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Search Collaborations' })).toBeDisabled();

    const input = page.getByRole('combobox');
    await input.click();
    await input.fill('Bryan Cranston');
    const bryanOption = page.getByRole('option', { name: /Bryan Cranston/i }).first();
    await expect(bryanOption).toBeVisible({ timeout: 15_000 });
    await expect(bryanOption.getByText('United States')).toBeVisible();
    await expect(bryanOption.getByText('Legends')).toBeVisible();
    await bryanOption.dispatchEvent('mousedown');

    await selectSuggestion(page, 'Aaron Paul', /Aaron Paul/i);
    await expect(page.getByRole('button', { name: 'Search Collaborations' })).toBeEnabled();

    await selectSuggestion(page, 'Vince Gilligan', /Vince Gilligan/i);
    await selectSuggestion(page, 'Bob Odenkirk', /Bob Odenkirk/i);
    await selectSuggestion(page, 'Anna Gunn', /Anna Gunn/i);
    await selectSuggestion(page, 'Dean Norris', /Dean Norris/i);
    await selectSuggestion(page, 'Betsy Brandt', /Betsy Brandt/i);
    await selectSuggestion(page, 'Giancarlo Esposito', /Giancarlo Esposito/i);
    await expect(page.getByText('8 / 8 selected')).toBeVisible();
    await expect(page.getByText(/Maximum of 8 people reached/i)).toBeVisible();
    await expect(page.getByRole('combobox')).toBeDisabled();

    await page.getByRole('button', { name: /Remove Bob Odenkirk/i }).click();
    await page.getByRole('button', { name: /Remove Anna Gunn/i }).click();
    await page.getByRole('button', { name: /Remove Dean Norris/i }).click();
    await page.getByRole('button', { name: /Remove Betsy Brandt/i }).click();
    await page.getByRole('button', { name: /Remove Giancarlo Esposito/i }).click();
    await expect(page.getByText('3 / 8 selected')).toBeVisible();

    await page.getByRole('button', { name: 'Search Collaborations' }).click();
    await expect(page.getByRole('heading', { name: /Full matches/i })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole('link', { name: 'Breaking Bad', exact: true }).first()).toBeVisible();
    await expect(page.getByText('3 of 3 people').first()).toBeVisible();
    await expect(page.getByText(/Cast: Walter White/i).first()).toBeVisible();
    await expect(page.getByText(/Crew:/i).first()).toBeVisible();
  });

  test('E2E-03: cross-referenced Series list badges, list filters, and quick-adding from results', async ({ page, request }) => {
    await signInApiAsAdmin(request);
    const seriesListRes = await request.post(`${BACKEND_URL}/api/lists`, {
      data: { name: 'Peak TV', entityType: 'series', icon: 'flame', color: 'cyan' },
    });
    const peakTv = (await seriesListRes.json()) as { id: string };
    await request.put(`${BACKEND_URL}/api/series/169/lists`, {
      data: { primaryStatus: 'watching', customListIds: [peakTv.id] },
    });

    await loginViaUi(page);
    await page.goto('/collaborations');
    await selectSuggestion(page, 'Bryan Cranston', /Bryan Cranston/i);
    await selectSuggestion(page, 'Aaron Paul', /Aaron Paul/i);
    await selectSuggestion(page, 'Vince Gilligan', /Vince Gilligan/i);
    await page.getByRole('button', { name: 'Search Collaborations' }).click();

    await expect(page.getByRole('link', { name: 'Breaking Bad', exact: true }).first()).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole('link', { name: 'Breaking Bad: Original Minisodes', exact: true }).first()).toBeVisible();
    await expect(page.getByRole('link', { name: 'Watching', exact: true }).first()).toBeVisible();
    await expect(page.getByRole('link', { name: 'Peak TV', exact: true }).first()).toBeVisible();

    await page.getByRole('button', { name: /Not in my lists/i }).click();
    await expect(page.getByRole('link', { name: 'Breaking Bad', exact: true })).toHaveCount(0);
    await expect(page.getByRole('link', { name: 'Breaking Bad: Original Minisodes', exact: true }).first()).toBeVisible();

    await page.locator('article', { hasText: 'Breaking Bad: Original Minisodes' }).getByRole('button', { name: 'Manage lists' }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await dialog.getByRole('radio', { name: 'Want to Watch' }).check();
    await dialog.getByRole('button', { name: 'Save' }).click();
    await expect(dialog).toBeHidden();

    await page.getByRole('button', { name: /^In my lists/i }).click();
    await expect(page.getByRole('link', { name: 'Breaking Bad: Original Minisodes', exact: true }).first()).toBeVisible();
    await expect(page.getByRole('link', { name: 'Want to Watch', exact: true }).first()).toBeVisible();

    await page.goto('/watchlist');
    await expect(page.getByRole('link', { name: 'Breaking Bad: Original Minisodes', exact: true }).first()).toBeVisible();
  });

  test('E2E-04: bilingual pt-BR localization, keyboard combobox selection, and mobile 375px layout', async ({ page }) => {
    await loginViaUi(page);
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/collaborations');
    await switchLocaleViaUi(page, 'PT-BR');

    await expect(page.getByRole('heading', { name: 'Colaborações entre Pessoas' })).toBeVisible();
    const input = page.getByRole('combobox');
    await input.click();
    await input.fill('Bryan Cranston');
    await expect(page.getByRole('option', { name: /Bryan Cranston/i }).first()).toBeVisible({ timeout: 15_000 });
    await input.press('ArrowDown');
    await input.press('Enter');
    await expect(page.getByText('1 / 8 selecionadas')).toBeVisible();

    const hasHorizontalOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(hasHorizontalOverflow).toBe(false);
  });
});
