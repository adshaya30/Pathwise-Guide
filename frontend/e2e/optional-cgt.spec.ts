import { test, expect } from '@playwright/test';

for (const marks of [null, 0, 30]) {
  test('CGT is optional and only an omitted mark shows the preview notice - ' + marks, async ({page}) => {
    await page.route('**/backend-api/**', route => {
      const path = new URL(route.request().url()).pathname;
      if (path.endsWith('/auth/me')) return route.fulfill({json:{success:true,data:{user:{
        id:'sample',email:'test@example.test',role:'USER',emailVerified:false,accountLocked:false
      }}}});
      if (path.endsWith('/after-al/results')) return route.fulfill({json:{
        id:'sample',stream:'Physical Science',district:'Ampara',examYear:'2025/26',zScore:1.7832,
        subject1:'Combined Mathematics',subject1Grade:'B',subject2:'Physics',subject2Grade:'A',
        subject3:'Chemistry',subject3Grade:'A',cgtMarks:marks
      }});
      return route.fulfill({json:[]});
    });
    await page.goto('/after-al/results');
    await expect(page.getByText(/Common General Test.*optional/i).first()).toBeVisible();
    const cgt = page.locator('input[max="100"]').first();
    await expect(cgt).toHaveValue(marks == null ? '' : String(marks));
    await expect(cgt).not.toHaveAttribute('required');
    await page.goto('/after-al/eligibility');
    await expect(page.getByText(/Physical Science/).first()).toBeVisible();
    await expect(page.getByText(/These matches are provisional/)).toHaveCount(marks == null ? 1 : 0);
  });
}

test('an empty subject match list stays empty if the university catalogue is unavailable', async ({page}) => {
  let cutoffRequests = 0;
  await page.route('**/backend-api/**', route => {
    const path = new URL(route.request().url()).pathname;
    if (path.endsWith('/auth/me')) return route.fulfill({json:{success:true,data:{user:{
      id:'sample',email:'test@example.test',role:'USER',emailVerified:false,accountLocked:false
    }}}});
    if (path.endsWith('/after-al/results')) return route.fulfill({json:{
      id:'sample',stream:'Physical Science',district:'Ampara',examYear:'2025/26',zScore:1.7832,
      eligibilitySummary:{eligibleUniCodes:[]}
    }});
    if (path.endsWith('/after-al/universities')) return route.fulfill({status:503,json:{}});
    if (path.endsWith('/after-al/cutoffs')) cutoffRequests++;
    return route.fulfill({json:[]});
  });
  await page.goto('/after-al/eligibility');
  await expect(page.getByText('No matching courses available.')).toBeVisible({timeout:15000});
  expect(cutoffRequests).toBe(0);
});
