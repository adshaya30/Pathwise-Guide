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
  test('Roo typing area stays borderless at ' + width + 'px', async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.route('**/backend-api/**', route => route.fulfill({ status: 401, json: { success: false } }));
    await page.goto('/');
    await page.getByRole('button', { name: 'Try PathWise AI' }).click();
    const form = page.locator('.pw-advisor-input');
    const input = form.getByRole('textbox');
    const send = form.getByRole('button', { name: 'Send message' });
    await expect(send).toBeDisabled();
    await input.fill('எந்தப் பிரிவு?');
    await expect(input).toBeFocused();
    await expect(input).toHaveValue('எந்தப் பிரிவு?');
    await expect(send).toBeEnabled();
    await expect(form).toHaveCSS('border-width', '0px');
    await expect(form).toHaveCSS('box-shadow', 'none');
    await expect(input).toHaveCSS('border-width', '0px');
    await expect(input).toHaveCSS('outline-style', 'none');
    await expect(input).toHaveCSS('box-shadow', /inset/);
    await input.clear();
    await expect(send).toBeDisabled();
  });
}
