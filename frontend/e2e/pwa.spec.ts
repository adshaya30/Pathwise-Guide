import { test, expect } from '@playwright/test';

test('PWA manifest, icons and worker are served', async ({ request }) => {
  const response = await request.get('/manifest.webmanifest');
  expect(response.ok()).toBeTruthy();
  const manifest = await response.json();
  expect(manifest).toMatchObject({ short_name: 'PathWise', start_url: '/', scope: '/', display: 'standalone' });
  for (const icon of manifest.icons) {
    const image = await request.get(icon.src);
    expect(image.ok()).toBeTruthy();
    expect(image.headers()['content-type']).toContain('image/png');
    const png = await image.body();
    const size = Number(icon.sizes.split('x')[0]);
    expect(png.readUInt32BE(16)).toBe(size);
    expect(png.readUInt32BE(20)).toBe(size);
  }
  const worker = await request.get('/sw.js');
  expect(worker.ok()).toBeTruthy();
  expect(worker.headers()['cache-control']).toContain('no-cache');
});

test('offline navigation displays a public fallback without caching private pages', async ({ page, context }) => {
  await page.goto('/');
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBeTruthy();
  const cached = await page.evaluate(async () => {
    const keys = await caches.keys();
    const urls = await Promise.all(keys.filter(key => key.startsWith('pathwise-pwa-offline-'))
      .map(async key => (await (await caches.open(key)).keys()).map(request => new URL(request.url).pathname)));
    return urls.flat();
  });
  expect(cached).toEqual(['/pwa/offline.html']);
  // Chromium can still reach the local server from its worker while the page
  // is offline. Fail the worker's real network leg without mocking the fallback.
  await context.route('**/before-al/career?offlineProbe=*', route =>
    route.request().serviceWorker() ? route.abort('internetdisconnected') : route.continue());
  await context.setOffline(true);
  try {
    // Wait for offline emulation before navigating to an uncached URL.
    await expect.poll(() => page.evaluate(() => navigator.onLine)).toBe(false);
    const response = await page.goto('/before-al/career?offlineProbe=' + Date.now());
    expect(response?.fromServiceWorker()).toBe(true);
    expect(response?.status()).toBe(200);
    await expect(page.getByRole('heading', { name: 'PathWise is offline' })).toBeVisible();
  } finally {
    await context.setOffline(false);
  }
});

test('install action invokes the browser prompt when available', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await page.evaluate(() => {
    const event = new Event('beforeinstallprompt', { cancelable: true });
    Object.assign(event, {
      prompt: async () => { document.documentElement.dataset.installInvoked = 'true'; },
      userChoice: Promise.resolve({ outcome: 'accepted' }),
    });
    window.dispatchEvent(event);
  });
  const install = page.getByRole('button', { name: 'Install PathWise App' });
  await expect(install).toBeVisible();
  await install.click();
  await expect(page.locator('html')).toHaveAttribute('data-install-invoked', 'true');
});
