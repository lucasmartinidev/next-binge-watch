import { expect, type Page } from '@playwright/test';

async function openResponsiveMenu(page: Page, allowGuestDesktop = false): Promise<'dropdown' | 'drawer' | 'guest-desktop'> {
  const selector = allowGuestDesktop
    ? '[data-testid="account-menu-trigger"]:visible, [data-testid="mobile-menu-trigger"]:visible, button:has-text("PT-BR"):visible'
    : '[data-testid="account-menu-trigger"]:visible, [data-testid="mobile-menu-trigger"]:visible';
  await page.locator(selector).first().waitFor({ state: 'visible', timeout: 10_000 });
  const trigger = page.getByTestId('account-menu-trigger');
  if (await trigger.isVisible()) {
    if ((await trigger.getAttribute('aria-expanded')) !== 'true') await trigger.click();
    await expect(page.getByRole('menu')).toBeVisible();
    return 'dropdown';
  }
  const mobileTrigger = page.getByTestId('mobile-menu-trigger');
  if (await mobileTrigger.isVisible()) {
    if ((await mobileTrigger.getAttribute('aria-expanded')) !== 'true') await mobileTrigger.click();
    await expect(page.getByRole('dialog')).toBeVisible();
    return 'drawer';
  }
  return 'guest-desktop';
}

export async function openAccountMenu(page: Page): Promise<void> {
  await openResponsiveMenu(page, false);
}

export async function navigateViaAccountMenu(page: Page, name: string | RegExp): Promise<void> {
  const mode = await openResponsiveMenu(page, false);
  if (mode === 'dropdown') {
    await page.getByRole('menu').getByRole('menuitem', { name }).click();
    return;
  }
  await page.getByRole('dialog').getByRole('link', { name }).click();
}

export async function signOutViaUi(page: Page): Promise<void> {
  const mode = await openResponsiveMenu(page, false);
  if (mode === 'dropdown') {
    await page.getByRole('menu').getByRole('menuitem', { name: /Sign Out|Sair/i }).click();
    return;
  }
  await page.getByRole('dialog').getByRole('button', { name: /Sign Out|Sair/i }).click();
}

export async function switchLocaleViaUi(page: Page, locale: 'EN' | 'PT-BR'): Promise<void> {
  const mode = await openResponsiveMenu(page, true);
  const scope = mode === 'dropdown' ? page.getByRole('menu') : mode === 'drawer' ? page.getByRole('dialog') : page;
  await scope.getByRole('button', { name: locale, exact: true }).click();
  if (mode === 'dropdown') await page.keyboard.press('Escape');
  if (mode === 'drawer') await page.getByRole('dialog').getByRole('button', { name: /Close menu|Fechar menu/i }).click();
}
