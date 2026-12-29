import {test, expect} from '@playwright/test';

test('student can opt in and sign in while the initial session check is pending', async ({page}) => {
  let release!: () => void;
  const gate = new Promise<void>(resolve => { release = resolve; });
  let logins = 0;
  await page.route('**/backend-api/**', async route => {
    const path = new URL(route.request().url()).pathname;
    if (path.endsWith('/auth/me')) {
      await gate;
      return route.fulfill({status:401, json:{}});
    }
    if (path.endsWith('/auth/csrf')) return route.fulfill({json:{token:'test',headerName:'X-Test'}});
    if (path.endsWith('/auth/login')) {
      logins++;
      expect(route.request().postDataJSON().rememberMe).toBe(true);
      release();
      return route.fulfill({json:{success:true,data:{user:{id:'1',role:'USER',email:'student@example.test'}}}});
    }
    return route.fulfill({json:[]});
  });
  try {
    await page.goto('/login?redirect=/before-al');
    const remember = page.getByRole('checkbox');
    await expect(remember).not.toBeChecked();
    await remember.check();
    await page.locator('input[type=email]').fill('student@example.test');
    await page.locator('input[type=password]').fill('SampleTest123!');
    await page.locator('button[type=submit]').click({timeout:10000});
    await expect(page.locator('.pw-before')).toBeVisible();
    expect(logins).toBe(1);
  } finally { release(); }
});
