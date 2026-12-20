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
