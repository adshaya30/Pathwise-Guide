import { expect, test } from '@playwright/test';

test('Globe guidance changes language, remembers progress and replays on demand', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const writes: string[] = [];
  const pending = new Set(['language', 'dashboard', 'results']);
  await page.route('**/backend-api/**', (route) => {
    const req = route.request();
    const path = new URL(req.url()).pathname;
    if (path.endsWith('/auth/me')) {
      const user = {
        id: 'tips-student',
        role: 'USER',
        pendingGuides: [...pending],
        email: 'tips@example.test',
        emailVerified: true,
        accountLocked: false,
      };
      return route.fulfill({ json: { success: true, data: { user } } });
    }
    if (path.endsWith('/auth/csrf'))
      return route.fulfill({ json: { headerName: 'X-Test', token: 'example' } });
    if (path.includes('/user/guides/')) {
      expect(req.method()).toBe('POST');
      return route.fulfill({ json: { show: pending.delete(path.split('/').pop()!) } });
    }
    if (path.endsWith('/user/language') && req.method() === 'PUT')
      writes.push(req.postDataJSON().preferredLanguage);
    return route.fulfill({ status: 204 });
  });
  await page.goto('/after-al/dashboard');
  const language = page.locator('[data-guide="language"]');
  await expect(language).toBeVisible();
  await language.locator('button[lang="ta"]').click();
  await expect(page.locator('[data-guide="dashboard"]')).toContainText('பட்டியலைப் பார்');
  await expect.poll(() => writes).toEqual(['ta']);
  expect(pending.has('dashboard')).toBe(true);
  await page.locator('[data-guide="dashboard"]').getByText('சரி', {exact:true}).click();
  await expect.poll(() => pending.has('dashboard')).toBe(false);
  await page.reload();
  await expect(page.locator('.pw-campus h2').first()).toBeVisible();
  await expect(page.locator('[data-guide]')).toHaveCount(0);
  await page.locator('header [aria-label="User profile"]').click();
  await page.getByText('வழிகாட்டியை மீண்டும் காட்டு').click();
  await expect(language).toBeVisible();
  await page.locator('header .pw-language > button').click();
  await page.locator('header .pw-language button[lang="si"]').click();
  await expect(page.locator('[data-guide="dashboard"]')).toContainText('මෙනුව බලන්න');
  await page.keyboard.press('Escape');
  await expect(page.locator('[data-guide]')).toHaveCount(0);
  await page.goto('/after-al/results');
  await expect(page.locator('[data-guide="results"]')).toHaveAttribute('data-field','stream');
  await expect(page.locator('main input[value="1.8420"]')).toHaveCount(0);
});

test('An existing account gets manual replay only, including on a fresh browser', async ({ page }) => {
  const claims: string[] = [];
  await page.route('**/backend-api/**', (route) => {
    const path = new URL(route.request().url()).pathname;
    if (path.endsWith('/auth/me')) {
      const user = {
        id: 'existing',
        role: 'USER',
        email: 'existing@example.test',
        emailVerified: true,
        pendingGuides: [],
      };
      return route.fulfill({ json: { success: true, data: { user } } });
    }
    if (path.includes('/user/guides/')) claims.push(path);
    return route.fulfill({ status: 204 });
  });
  await page.goto('/after-al/dashboard');
  await expect(page.locator('.pw-campus h2').first()).toBeVisible();
  await expect(page.locator('[data-guide]')).toHaveCount(0);
  await page.locator('header [aria-label="User profile"]').click();
  await page.getByText('Replay tips').click();
  await expect(page.locator('[data-guide="language"]')).toBeVisible();
  expect(claims).toEqual([]);
});

for (const width of [360,1536]) {
  test('Eligibility tip points to the filter and survives an interrupted visit at '+width, async ({page}) => {
    await page.setViewportSize({width,height:800});
    const claims:string[] = [];
    await page.route('**/backend-api/**',route=>{
      const path = new URL(route.request().url()).pathname;
      if(path.endsWith('/auth/me')) return route.fulfill({json:{success:true,data:{user:{
        id:'new-student',role:'USER',pendingGuides:claims.length ? [] : ['eligibility']
      }}}});
      if(path.endsWith('/auth/csrf')) return route.fulfill({json:{headerName:'X-Test',token:'test'}});
      if(path.includes('/user/guides/')) {
        claims.push(path);
        return route.fulfill({json:{show:true}});
      }
      if(path.endsWith('/after-al/results')) return route.fulfill({json:{id:'s',zScore:1.7832,district:'Ampara',stream:'Physical Science'}});
      if(path.endsWith('/after-al/universities')) return route.fulfill({json:{universities:[{
        code:'UOJ',name:'University of Jaffna',courses:[{uniCode:'013A',courseName:'Physical Science',
          universityName:'University of Jaffna',cutoffZScore:0.9752,eligibilityStatus:'ELIGIBLE'}]
      }]}});
      return route.fulfill({json:[]});
    });
    await page.goto('/after-al/eligibility');
    const tip=page.locator('[data-guide="eligibility"]');
    await expect(tip).toBeVisible();
    await page.reload();
    const target=page.locator('[data-tip-target=eligible]');
    await expect(target).toBeVisible();
    await expect(tip).toHaveAttribute('data-side','above');
    await expect(page.locator('[data-tip-ring]')).toHaveCSS('border-top-width','3px');
    await expect(tip.getByText('Got it')).toHaveCSS('background-color','rgb(255, 202, 70)');
    await expect(tip).toHaveCSS('position','fixed');
    await expect(tip).toHaveCSS('background-color','rgb(0, 70, 56)');
    await page.waitForTimeout(350);
    const t=(await tip.boundingBox())!, b=(await target.boundingBox())!;
    expect(t.x).toBeGreaterThanOrEqual(0);
    expect(t.x+t.width).toBeLessThanOrEqual(width);
    expect(Math.abs(b.y-t.y-t.height-17)).toBeLessThan(2);
    expect(claims).toEqual([]);
    await test.info().attach('tip-'+width,{body:await page.screenshot(),contentType:'image/png'});
    await target.click();
    await expect(tip).toHaveCount(0);
    await expect.poll(()=>claims).toEqual(['/backend-api/user/guides/eligibility']);
    await page.reload();
    await expect(target).toBeVisible();
    await expect(tip).toHaveCount(0);
  });
}

for (const stage of ['al','ol']) {
  test('Fresh '+stage+' signup opens the language tip without a server round trip', async ({ page }) => {
    const user = {id:'signup-'+stage,role:'USER',email:'student@example.test',emailVerified:false,
      pendingGuides:['language','before','dashboard']};
    let signedIn = false;
    const claims: string[] = [];
    await page.route('**/backend-api/**', route => {
      const path = new URL(route.request().url()).pathname;
      if (path.endsWith('/csrf')) return route.fulfill({json:{headerName:'X-Test',token:'test'}});
      if (path.endsWith('/register')) return route.fulfill({json:{success:true,data:{user,verificationRequired:false}}});
      if (path.endsWith('/login')) signedIn = true;
      if (path.endsWith('/me') || path.endsWith('/login')) return signedIn
        ? route.fulfill({json:{success:true,data:{user}}}) : route.fulfill({status:401,json:{}});
      if (path.includes('/user/guides/')) {
        claims.push(path.split('/').pop()!);
        return route.fulfill({status:503,json:{}});
      }
      return route.fulfill({status:204});
    });
    if(stage==='ol') await page.setViewportSize({width:360,height:740});
    await page.goto('/register');
    await page.locator('form input[type=email]').fill(user.email);
    await page.locator('form input[type=password]').fill('Fixture123!');
    await page.locator('form button[type=submit]').click();
    await page.getByRole('button',{name:stage==='al'?/After A\/L \(A\/L Completed\)/:/Before A\/L \(O\/L Completed\)/}).click();
    const language=page.locator('[data-guide="language"]');
    await expect(language).toBeVisible();
    await expect(language).toHaveAttribute('data-side','below');
    expect(claims).toEqual([]);
    await expect(page.getByText('Welcome to PathWise!', {exact:true})).toHaveCount(0);
    await expect(page.getByText('Account created successfully!', {exact:true})).toHaveCount(0);
    await expect(page.locator('header .pw-language > button')).toBeVisible();
    await page.waitForTimeout(340);
    await test.info().attach('globe-'+stage,{body:await page.screenshot(),contentType:'image/png'});
    await language.locator('button[lang=en]').click();
    const second = stage === 'al' ? 'dashboard' : 'before';
    await expect(page.locator('[data-guide="'+second+'"]')).toBeVisible();
    await expect.poll(()=>claims).toEqual(['language']);
  });
}
