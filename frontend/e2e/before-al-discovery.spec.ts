import { test, expect } from '@playwright/test';

test('discover uses the stream picker and matching subjects without a stale career goal', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('pathwise_language', 'en');
    localStorage.setItem('pathwise_ol_starting_point', 'goal');
    localStorage.setItem('pathwise_ol_selected_course_code', '002');
    localStorage.setItem('pathwise_ol_selected_course_name', 'Dental Surgery');
  });
  const streams = [
    { id: 'bio', code: 'BIO', name: 'Biological Science Stream', description: 'Biology, Chemistry, Physics, Agricultural Science, Mathematics' },
    { id: 'physical', code: 'PHYSICAL', name: 'Physical Science', description: 'Combined Mathematics, Physics, Chemistry, Higher Mathematics' },
    { id: 'commerce', code: 'COMMERCE', name: 'Commerce Stream', description: 'Accounting, Business Studies, Economics' },
  ];
  await page.route('**/backend-api/**', async route => {
    const path = new URL(route.request().url()).pathname;
    if (path.endsWith('/auth/me')) {
      return route.fulfill({ json: { success: true, data: { user: { id: 'student', email: 'student@example.test', fullName: 'Student', role: 'USER', emailVerified: true, accountLocked: false } } } });
    }
    if (path.endsWith('/academic/streams')) return route.fulfill({ json: streams });
    if (path.endsWith('/academic/courses')) return route.fulfill({ json: [
      { id: 'dental', code: '002', name: 'Dental Surgery', streamName: 'Biological Science Stream', minimumEligibility: 'Biology, Chemistry and Physics', totalIntake: 1, durationYears: 5 },
      { id: 'engineering', code: '008', name: 'Engineering', streamName: 'Physical Science', minimumEligibility: 'Combined Mathematics, Physics and Chemistry', totalIntake: 1, durationYears: 4 },
    ] });
    return route.fulfill({ json: [] });
  });

  await page.goto('/before-al/discover');
  await expect(page).toHaveURL(/\/before-al\/streams-and-subjects\?explore=1/);
  await expect(page.getByRole('button', { name: 'Biological Science Stream', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Physical Science', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Commerce Stream', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Biology', exact: true })).toHaveCount(0);

  await page.getByRole('button', { name: 'Biological Science Stream', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Subjects for Biological Science Stream' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Biology', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Biology', exact: true }).click();
  await expect(page.getByText('1/3', { exact: true })).toBeVisible();

  await page.getByRole('button', { name: 'Physical Science', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Subjects for Physical Science' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Biology', exact: true })).toHaveCount(0);
  await expect(page.getByText('0/3', { exact: true })).toBeVisible();
  const proceed = page.getByRole('button', { name: /View Courses/ });
  await expect(proceed).toBeDisabled();
  for (const subject of ['Combined Mathematics', 'Physics', 'Chemistry']) {
    await page.getByRole('button', { name: subject, exact: true }).click();
  }
  await expect(proceed).toBeEnabled();
  await proceed.click();
  await expect(page).toHaveURL(/\/before-al\/course\?/);
  const params = new URL(page.url()).searchParams;
  expect(params.get('stream')).toBe('Physical Science');
  expect(params.get('subjects')).toBe('Combined Mathematics,Physics,Chemistry');
  expect(params.get('explore')).toBe('1');
  expect(params.has('courseCode')).toBe(false);
});

test('public Try PathWise AI opens the guest advisor and can reopen after close', async ({page}) => {
  await page.route('**/backend-api/**', route => route.fulfill({status: 401, json: {success: false}}));
  await page.goto('/');
  const open = page.getByRole('button', { name: 'Try PathWise AI' });
  await open.click();
  const chat = page.getByRole('heading', {name: 'Chat with PathWise Advisor'});
  await expect(chat).toBeVisible();
  await page.getByRole('button', {name:'Close chat'}).click();
  await expect(chat).toBeHidden();
  await open.click();
  await expect(chat).toBeVisible();
  await expect(page).toHaveURL(/\/$/);
});
