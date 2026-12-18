import { test, expect } from '@playwright/test';

test('public landing page renders at mobile and desktop widths', async ({ page }) => {
  for (const width of [375, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    const response = await page.goto('/');
    expect(response?.status()).toBe(200);
    await expect(page.locator('h1').first()).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 2);
    expect(overflow).toBe(false);
  }
});

test('login form is available without a session', async ({ page }) => {
  await page.goto('/login');
  await expect(page.locator('input[type=email]')).toBeVisible();
  await expect(page.locator('input[type=password]')).toBeVisible();
  await expect(page.locator('button[type=submit]')).toBeVisible();
});


test('legacy Before A/L portal links redirect to the renamed routes and retain query parameters', async ({ request }) => {
  for (const [oldPath, newPath] of [
    ['/after-ol', '/before-al'],
    ['/after-ol/career?courseCode=001A', '/before-al/career?courseCode=001A'],
    ['/after-ol/goal', '/before-al/career'],
  ]) {
    const response = await request.get(oldPath, { maxRedirects: 0 });
    expect(response.status()).toBe(307);
    const location = new URL(response.headers()['location'], response.url());
    expect(location.pathname + location.search).toBe(newPath);
  }
});
