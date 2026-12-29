import { test, expect } from '@playwright/test';

test('Recovery carries the email without putting it in the URL and submits a reset code', async ({page})=>{
  const email='sample@example.test';
  let requested=false;
  await page.route('**/backend-api/**', route=>{
    const req=route.request();
    const path=new URL(req.url()).pathname;
    if(path.endsWith('/auth/csrf'))return route.fulfill({json:{headerName:'X-Test',token:'example'}});
    if(path.endsWith('/auth/forgot-password')){
      requested=req.postDataJSON().email===email;
      return route.fulfill({json:{success:true,message:'If eligible, check your email.'}});
    }
    if(path.endsWith('/auth/reset-password')){
      expect(req.postDataJSON()).toMatchObject({email,otp:'123456'});
      return route.fulfill({json:{success:true,message:'Updated'}});
    }
    return route.fulfill({status:401,json:{success:false}});
  });
  await page.goto('/forgot-password');
  await page.locator('form:visible input[type=email]').fill(email);
  await page.locator('form:visible button[type=submit]').click();
  await expect(page).toHaveURL(/\/reset-password$/);
  expect(requested).toBe(true);
  await expect(page.locator('form:visible input[type=email]')).toHaveValue(email);
  await page.getByPlaceholder('123456').fill('123456');
  for(const input of await page.locator('form:visible input[type=password]').all())await input.fill('TestOnly123!');
  await page.locator('form:visible button[type=submit]').click();
  await expect(page).toHaveURL(/\/login$/, {timeout:10000});
});

for (const routePath of ['/after-al/ai','/before-al/pathwise-ai']) {
  test('Handbook links use only designated PDF pages on '+routePath, async ({page})=>{
    await page.route('**/backend-api/**', route=>{
      const path=new URL(route.request().url()).pathname;
      if(path.endsWith('/auth/me'))return route.fulfill({json:{success:true,data:{user:{
        id:'test',role:'USER',email:'test@example.test',emailVerified:true,accountLocked:false
      }}}});
      if(path.endsWith('/advisor/chat'))return route.fulfill({json:{
        answer:'Sample response [UGC Handbook Page 77]',citedPages:[77,78],linkedPages:[77,88],
        structuredMatchesCount:0,ragChunksCount:2
      }});
      if(path.endsWith('/auth/csrf'))return route.fulfill({json:{headerName:'X-Test',token:'example'}});
      return route.fulfill({status:204});
    });
    await page.goto(routePath);
    const input=page.locator('main form:visible input[type=text]').last();
    await input.fill('Computer Science subjects?');
    await input.press('Enter');
    await expect(page.locator('a[href*="student_handbook_english.pdf"]')).toHaveCount(1);
    await expect(page.locator('a[href$="#page=77"]')).toBeVisible();
  });
}
