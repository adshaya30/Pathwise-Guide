import { test, expect } from '@playwright/test';
import { cleanAdvisorReply } from '../utils/cleanAdvisorReply';

test('remove decorative runs without changing multilingual admissions text', () => {
  const valid = '**Physical Science** — கணிதப் பிரிவு · භෞතික විද්‍යාව\n---\n- Z-score ≥ 1.7400 (+0.0008) [UGC Handbook Page 4]';
  expect(cleanAdvisorReply(valid)).toBe(valid);
  expect(cleanAdvisorReply('கணிதம்≡≡≡≡≡பிரிவு')).toBe('கணிதம் பிரிவு');
  expect(cleanAdvisorReply('Physics══════Chemistry')).toBe('Physics Chemistry');
  expect(cleanAdvisorReply('විෂයයන්─────තුන')).toBe('විෂයයන් තුන');
  expect(cleanAdvisorReply('a === b')).toBe('a === b');
});

test('Roo cleans saved Tamil replies and keeps the details toggle usable', async ({page}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.route('**/backend-api/**', route => {
    if (route.request().url().includes('/chat/history/')) {
      return route.fulfill({json: [
        { sender: 'USER', content: 'Which stream?' },
        { sender: 'AI', content: 'கணிதப் பிரிவு (≡≡≡≡≡≡Physical Science)\n---\n- பௌதிகவியல் [UGC Handbook Page 4]' },
      ]});
    }
    return route.fulfill({status: 401, json: {success: false}});
  });
  await page.goto('/');
  await page.getByRole('button', { name: 'Try PathWise AI' }).click();
  await expect(page.getByText('கணிதப் பிரிவு (Physical Science)', {exact:true})).toBeVisible();
  await page.getByRole('button', {name:'Show more', exact:true}).click();
  await expect(page.getByText('பௌதிகவியல் [UGC Handbook Page 4]')).toBeVisible();
});

for (const width of [390, 1280]) {
  test('Roo keeps only the rounded outer focus indicator at ' + width + 'px', async ({page}) => {
    await page.setViewportSize({width, height: 844});
    await page.route('**/backend-api/**', route => route.fulfill({status: 401, json: {success: false}}));
    await page.goto('/');
    await page.getByRole('button', {name: 'Try PathWise AI'}).click();
    const form = page.locator('.pw-advisor-input');
    const field = form.getByRole('textbox');
    await field.fill('எந்தப் பிரிவு?');
    await expect(field).toBeFocused();
    await expect(field).toHaveCSS('outline-style', 'none');
    await expect(field).toHaveCSS('border-width', '0px');
    await expect(field).toHaveCSS('box-shadow', 'none');
    await expect(form).not.toHaveCSS('border-top-width', '0px');
    await expect(form).not.toHaveCSS('border-top-left-radius', '0px');
    await expect(form).not.toHaveCSS('box-shadow', 'none');
    await expect(form.getByRole('button', {name: 'Send message'})).toBeEnabled();
  });
}

test('installed PathWise uses Roo for standard, maskable and Apple icons', async ({page, request}) => {
  const manifest = await (await request.get('/manifest.webmanifest')).json();
  expect(manifest.icons.map((icon: {src: string}) => icon.src)).toEqual([
    '/pwa/roo-192.png', '/pwa/roo-512.png', '/pwa/roo-maskable-512.png',
  ]);
  await page.goto('/');
  await expect(page.locator('link[rel="apple-touch-icon"]')).toHaveAttribute('href', '/pwa/roo-180.png');
  for (const src of [...manifest.icons.map((icon: {src: string}) => icon.src), '/pwa/roo-180.png']) {
    const response = await request.get(src);
    expect(response.ok()).toBeTruthy();
    const png = await response.body();
    const size = Number(src.match(/(\d+)\.png$/)[1]);
    expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([size, size]);
  }
});
