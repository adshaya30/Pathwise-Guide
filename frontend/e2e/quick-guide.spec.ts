import { expect, test } from '@playwright/test';

test('Globe guidance changes language, remembers progress and replays on demand', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const writes: string[] = [];
  const pending = new Set(['language', 'dashboard', 'results']);
  await page.route('**/backend-api/**', (route) => {
    const req = route.request();
    const path = new URL(req.url()).pathname;
    if (path.endsWith('/auth/me')) {
      const user = {
        id: 'tips-student',
        role: 'USER',
        pendingGuides: [...pending],
        email: 'tips@example.test',
        emailVerified: true,
        accountLocked: false,
      };
      return route.fulfill({ json: { success: true, data: { user } } });
    }
    if (path.endsWith('/auth/csrf'))
      return route.fulfill({ json: { headerName: 'X-Test', token: 'example' } });
    if (path.includes('/user/guides/')) {
      expect(req.method()).toBe('POST');
      return route.fulfill({ json: { show: pending.delete(path.split('/').pop()!) } });
    }
    if (path.endsWith('/user/language') && req.method() === 'PUT')
      writes.push(req.postDataJSON().preferredLanguage);
    return route.fulfill({ status: 204 });
  });
  await page.goto('/after-al/dashboard');
  const language = page.locator('[data-guide="language"]');
  await expect(language).toBeVisible();
  await language.locator('button[lang="ta"]').click();
  await expect(page.locator('[data-guide="dashboard"]')).toContainText('பட்டியலைப் பார்');
  await expect.poll(() => writes).toEqual(['ta']);
  await page.reload();
  await expect(page.locator('.pw-campus h2').first()).toBeVisible();
  await expect(page.locator('[data-guide]')).toHaveCount(0);
  await page.locator('header [aria-label="User profile"]').click();
  await page.getByText('வழிகாட்டியை மீண்டும் காட்டு').click();
  await expect(language).toBeVisible();
  await page.locator('header .pw-language > button').click();
  await page.locator('header .pw-language button[lang="si"]').click();
  await expect(page.locator('[data-guide="dashboard"]')).toContainText('මෙනුව බලන්න');
  await page.keyboard.press('Escape');
  await expect(page.locator('[data-guide]')).toHaveCount(0);
  await page.goto('/after-al/results');
  await expect(page.locator('[data-guide="results"]')).toContainText('1.8420');
  await expect(page.locator('main input[value="1.8420"]')).toHaveCount(0);
});

test('An existing account gets manual replay only, including on a fresh browser', async ({ page }) => {
  const claims: string[] = [];
  await page.route('**/backend-api/**', (route) => {
    const path = new URL(route.request().url()).pathname;
    if (path.endsWith('/auth/me')) {
      const user = {
        id: 'existing',
        role: 'USER',
        email: 'existing@example.test',
        emailVerified: true,
        pendingGuides: [],
      };
      return route.fulfill({ json: { success: true, data: { user } } });
    }
    if (path.includes('/user/guides/')) claims.push(path);
    return route.fulfill({ status: 204 });
  });
  await page.goto('/after-al/dashboard');
  await expect(page.locator('.pw-campus h2').first()).toBeVisible();
  await expect(page.locator('[data-guide]')).toHaveCount(0);
  await page.locator('header [aria-label="User profile"]').click();
  await page.getByText('Replay tips').click();
  await expect(page.locator('[data-guide="language"]')).toBeVisible();
  expect(claims).toEqual([]);
});
