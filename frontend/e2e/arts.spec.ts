import { test, expect } from '@playwright/test';
import { artsIssue, artsSubjects } from '../utils/arts';

test('Arts exceptions and basket limits apply regardless of order', () => {
  expect(new Set(artsSubjects).size).toBe(51);
  for (const trio of [
    ['Tamil','English','Sinhala'], ['Tamil','Pali','Sanskrit'], ['Korean','Hindi','Islam'],
    ['Tamil','French','Music (Carnatic)'], ['Art','Dance (Bharatha)','History'],
    ['Political Science','History','Economics'],
  ]) expect(artsIssue(trio)).toBe('');
  for (const trio of [
    ['French','Japanese','German'], ['Arabic','Pali','Sanskrit'], ['Hinduism','Hindu Civilization','History'],
    ['Music (Carnatic)','Music (Western)','Economics'], ['Dance (Bharatha)','Dance (Sinhala)','History'],
    ['Art','Tamil','Hinduism'], ['Buddhism','Christianity','Islam'], ['Accounting','Business Statistics','History'],
  ]) expect(artsIssue(trio.reverse())).not.toBe('');
});

test('Arts explorer blocks a third foreign language and permits two languages with religion', async ({page}) => {
  await page.route('**/backend-api/**', r => r.fulfill({status:401,json:{}}));
  await page.goto('/');
  const options = page.locator('#cutoff-explorer select');
  await options.nth(1).selectOption('Arts');
  await expect(options.nth(2).locator('option')).toHaveCount(52);
  await options.nth(2).selectOption('French');
  await options.nth(3).selectOption('Japanese');
  await expect(options.nth(4).locator('option[value=German]')).toBeDisabled();
  await options.nth(4).selectOption('Hinduism');
  await expect(page.getByText(/Valid general Arts combination/)).toBeVisible();
});

test.beforeEach(async ({page},info) => {
  if (!info.title.startsWith('Student')) return;
  await page.route('**/backend-api/**', route => {
    const path = new URL(route.request().url()).pathname;
    if (path.endsWith('/auth/me')) return route.fulfill({json:{success:true,data:{user:{
      id:'sample',email:'test@example.test',role:'USER',emailVerified:false,accountLocked:false
    }}}});
    if (path.endsWith('/academic/streams')) return route.fulfill({json:[{name:'Arts Stream',id:'1',code:'ARTS',description:'Tamil, History'}]});
    if (path.endsWith('/academic/courses')) return route.fulfill({json:['Music','Dance'].map((name,i) =>
      ({name,code:i?'069':'068',id:String(i),streamName:'Arts',minimumEligibility:'Three passes'}))});
    if (path.endsWith('/after-al/results')) return route.fulfill({status:204});
    return route.fulfill({json:[]});
  });
});

test('Student selecting Arts before A/L sees compatible music pathways', async ({page}) => {
  await page.goto('/before-al/streams-and-subjects?explore=1');
  const button = (name:string) => page.getByRole('button',{name,exact:true});
  await button('Arts Stream').click();
  await button('Music (Carnatic)').click();
  await expect(button('Music (Western)')).toBeDisabled();
  await button('Tamil').click();
  await button('History').click();
  await page.getByRole('button',{name:/View Courses/}).click();
  await expect(page).toHaveURL(/before-al\/course\?/);
  await expect(page.getByText('Music',{exact:true}).first()).toBeVisible();
  await expect(page.getByText('Dance',{exact:true})).toHaveCount(0);
});

test('Student entering Arts results cannot pair a religion with its civilization', async ({page}) => {
  await page.goto('/after-al/results');
  await page.locator('select').filter({has:page.locator('option[value=Arts]')}).first().selectOption('Arts');
  const fields = page.locator('input[role=combobox]');
  await fields.nth(0).click();
  await page.getByRole('option',{name:'Hinduism',exact:true}).click();
  await fields.nth(1).click();
  await expect(page.getByRole('option',{name:'Hindu Civilization',exact:true})).toHaveCount(0);
  await page.getByRole('option',{name:'Tamil',exact:true}).click();
  await fields.nth(2).click();
  await page.getByRole('option',{name:'History',exact:true}).click();
  await expect(page.getByText(/Valid general Arts combination/)).toBeVisible();
});
