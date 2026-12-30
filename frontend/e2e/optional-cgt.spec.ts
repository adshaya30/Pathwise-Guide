import { test, expect } from '@playwright/test';

for (const marks of [null, 0, 29, 30, 65]) {
  test('CGT is optional and excluded from eligibility - ' + marks, async ({page}) => {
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
      if (path.endsWith('/after-al/universities')) return route.fulfill({json:{universities:[{
        code:'UOJ',name:'University of Jaffna',courses:[{uniCode:'013A',courseName:'Physical Science',
          universityName:'University of Jaffna',cutoffZScore:0.9752,eligibilityStatus:'ELIGIBLE'}]
      }]}});
      return route.fulfill({json:[]});
    });
    await page.goto('/after-al/results');
    await expect(page.getByText(/Common General Test.*optional/i).first()).toBeVisible();
    const cgt = page.locator('input[max="100"]').first();
    await expect(cgt).toHaveValue(marks == null ? '' : String(marks));
    await expect(cgt).not.toHaveAttribute('required');
    await page.goto('/after-al/eligibility');
    await expect(page.getByText(/Physical Science/).first()).toBeVisible();
    await expect(page.getByText(/without using CGT marks/)).toBeVisible();
    await expect(page.getByText(/^Eligible \(1\)$/).first()).toBeVisible();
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

test('A cutoff alone never awards eligibility and handbook links follow the course code', async ({ page }) => {
  await page.route('**/backend-api/**', route => {
    const path = new URL(route.request().url()).pathname;
    if(path.endsWith('/auth/me')) return route.fulfill({json:{success:true,data:{user:{id:'check',role:'USER'}}}});
    if(path.endsWith('/after-al/results')) return route.fulfill({json:{
      id:'check', stream:'Physical Science', district:'Ampara', zScore:1.7832, examYear:'2025/26'
    }});
    if(path.endsWith('/after-al/universities')) return route.fulfill({json:{universities:[{
      code:'UOJ',name:'University of Jaffna',courses:[{
        uniCode:'013E',courseName:'Physical Science',universityName:'University of Jaffna',cutoffZScore:0.9752
      }]
    }]}});
    return route.fulfill({json:[]});
  });
  await page.goto('/after-al/eligibility');
  await expect(page.getByRole('button',{name:'Needs Review (1)',exact:true})).toBeVisible();
  await expect(page.getByRole('link',{name:/UGC 2025\/26/})).toHaveAttribute('href',/student_handbook_english.pdf#page=77$/);
});
