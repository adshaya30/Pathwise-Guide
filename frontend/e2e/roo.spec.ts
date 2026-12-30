import { test, expect } from '@playwright/test';

for (const width of [375, 768, 1024, 1440]) {
  test('PathWise portal layouts at ' + width + 'px', async ({ page }, testInfo) => {
    await page.setViewportSize({ width, height: 960 });
    let role = 'USER';
    await page.route('**/backend-api/**', async route => {
      const path = new URL(route.request().url()).pathname;
      if (path.endsWith('/auth/me')) {
        const user = { id: '1', email: 'test@example.test', fullName: 'Test', role, emailVerified: true, accountLocked: false };
        return route.fulfill({ json: { success: true, data: { user } } });
      }
      if (path.endsWith('/admin/dashboard')) return route.fulfill({ json: { recentDocuments: [] } });
      return route.fulfill({ status: 204 });
    });
    for (const [path, selector] of [
      ['/', '.pw-hero-art'],
      ['/before-al', '.pw-choice'],
      ['/after-al/dashboard', '.pw-campus h2'],
      ['/after-al/results', '.pw-results form'],
      ['/admin', '.pw-modules'],
    ]) {
      if (path === '/admin') role = 'ADMIN';
      await page.goto(path);
      await expect(page.locator(selector).first()).toBeVisible();
      if (path === '/') {
        await expect(page.locator('.pw-hero h1')).toHaveText('Find Your University Path');
        await expect(page.locator('.pw-hero button')).toHaveCount(2);
        for (const [selector, max] of [['.pw-hero h1', 64], ['.pw-hero-copy > p', 18], ['#how-it-works h2', 34]] as const) {
          const size = await page.locator(selector).first().evaluate(el => parseFloat(getComputedStyle(el).fontSize));
          expect(size).toBeLessThanOrEqual(max);
        }
        if (width === 375 || width === 1440) {
          await testInfo.attach('landing-type-' + width, { body: await page.screenshot({ animations: 'disabled' }), contentType: 'image/png' });
        }
        await expect(page.locator('#how-it-works button')).toHaveCount(4);
        await expect(page.locator('#how-it-works h2')).toHaveText('How PathWise Works');
        await expect(page.locator('#journey button')).toHaveCount(2);
        await expect(page.locator('#ai-assistant button')).toBeVisible();
        const hint = page.locator('.pw-cutoff-hint');
        await expect(hint).toBeVisible();
        const filters = page.locator('#cutoff-explorer select');
        await filters.nth(0).selectOption({ index: 1 });
        await expect(hint).toBeVisible();
        await expect(filters).toHaveCount(2);
        await filters.nth(1).selectOption({ index: 1 });
        await expect(hint).toBeVisible();
        await expect(filters).toHaveCount(5);
        await filters.nth(2).selectOption('Combined Mathematics');
        await filters.nth(3).selectOption('Physics');
        await filters.nth(4).selectOption('Chemistry');
        await page.locator('#cutoff-explorer input').fill('1.7453');
        await expect(hint).toBeHidden();
        await filters.nth(0).selectOption({ index: 0 });
        await expect(hint).toBeVisible();
      }
      if (path === '/before-al') {
        await expect(page.locator('.pw-choice img')).toHaveCount(3);
        await page.locator('.pw-choice img').evaluateAll(images =>
          Promise.all(images.map(image => (image as HTMLImageElement).decode())));
      }
      if (path === '/after-al/dashboard') {
        const globe = page.locator('header .pw-language > button');
        await expect(globe).toHaveText('');
        await expect(globe.locator('svg')).toHaveCount(1);
        await globe.click();
        await expect(page.locator('header .pw-language button[lang]')).toHaveCount(3);
        await globe.click();
        await expect(page.locator('header .pw-profile-initials')).toHaveCSS('background-color', 'rgb(0, 69, 46)');
        await expect(page.locator('.pw-campus button')).toHaveCSS('background-color', 'rgb(0, 69, 46)');
        if (width === 375 || width === 1440) {
          await testInfo.attach('dashboard-' + width, { body: await page.screenshot({ animations: 'disabled' }), contentType: 'image/png' });
        }
      }
      if (path === '/after-al/results') {
        const year = page.locator('.pw-results input[name="examYear"]');
        await expect(year).toHaveValue('2025/26');
        await expect(year).not.toBeEditable();
        await expect(page.locator('.pw-results select option[value="2025/26"]')).toHaveCount(0);
        await expect(page.locator('.pw-campus')).toHaveCount(0);
        await expect(page.locator('form button[type=submit]')).toBeVisible();
        const fields = page.locator('.pw-results input[role="combobox"]');
        await expect(fields).toHaveCount(3);
        for (const input of await fields.all()) {
          await expect(input).toHaveCSS('border-top-width', '1px');
          await expect(input).toHaveCSS('border-top-color', 'rgb(96, 114, 104)');
        }
        const subject = fields.first();
        await subject.click();
        const options = page.locator('.pw-results [role="listbox"] [role="option"]');
        await options.nth(1).hover();
        await expect(options.nth(1)).toHaveCSS('background-color', 'rgb(255, 228, 160)');
        await subject.press('ArrowDown');
        await expect(options.nth(2)).toHaveCSS('background-color', 'rgb(255, 228, 160)');
        const name = await options.nth(2).innerText();
        await subject.fill(name);
        const selected = page.locator('.pw-results [role="option"][aria-selected="true"]');
        await expect(selected).toHaveCSS('background-color', 'rgb(0, 69, 46)');
        await selected.click();
        await expect(subject).toHaveValue(name);
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth), path).toBeLessThanOrEqual(width + 2);
      expect(await page.locator(selector).first().evaluate(el => el.getBoundingClientRect().right), path).toBeLessThanOrEqual(width + 2);
    }
  });
}

for (const width of [375, 1440]) {
  test('Account screens use the PathWise theme at ' + width + 'px', async ({ page }) => {
    await page.setViewportSize({ width, height: 850 });
    await page.route('**/backend-api/**', route => route.fulfill({ status: 204 }));
    for (const path of ['/login', '/register', '/forgot-password', '/reset-password']) {
      await page.goto(path);
      await expect(page.locator('.pw-auth .pw-brand')).toHaveText('PathWise');
      await expect(page.locator('.pw-auth h1')).toBeVisible();
      await expect(page.locator('.pw-auth')).toHaveCSS('background-color', 'rgb(255, 243, 223)');
      await expect(page.locator('.pw-auth form button.bg-deep-blue').first())
        .toHaveCSS('background-color', 'rgb(0, 69, 46)');
      expect(await page.evaluate(() => document.documentElement.scrollWidth), path).toBeLessThanOrEqual(width + 2);
    }
  });
}

for (const width of [375, 1440]) {
  test('Landing language globe at ' + width + 'px', async ({ page }) => {
    await page.setViewportSize({ width, height: 850 });
    await page.goto('/');
    const picker = page.locator('header .pw-language');
    const globe = page.locator('header .pw-language > button');
    await expect(globe).toHaveAccessibleName('Change Language');
    await expect(globe).toHaveText('');
    await globe.click();
    await expect(picker.locator('button[lang]')).toHaveText(['English', 'தமிழ்', 'සිංහල']);
    await expect(picker.locator('button[lang="ta"]')).toBeInViewport({ ratio: 1 });
    await page.keyboard.press('Escape');
    await expect(globe).toBeFocused();
    await expect(globe).toHaveAttribute('aria-expanded', 'false');
    for (const code of ['ta', 'si', 'en']) {
      await globe.click();
      await picker.locator('button[lang="' + code + '"]').click();
      await expect(globe).toHaveAttribute('aria-expanded', 'false');
      await globe.click();
      await expect(picker.locator('[aria-pressed="true"]')).toHaveAttribute('lang', code);
      await page.keyboard.press('Escape');
    }
  });
}

test('Portal language stays consistent across late preferences, reloads and catalog queries', async ({ page }) => {
  let release!: () => void;
  const delayed = new Promise<void>(resolve => { release = resolve; });
  const requests: string[] = [];
  await page.route('**/backend-api/**', async route => {
    const url = new URL(route.request().url());
    const path = url.pathname;
    if (path.endsWith('/auth/me')) {
      const user = { id: '1', email: 'test@example.test', fullName: 'Test', role: 'USER', emailVerified: true, accountLocked: false };
      return route.fulfill({ json: { success: true, data: { user } } });
    }
    if (path.endsWith('/user/preference')) {
      await delayed;
      return route.fulfill({ json: { preferredLanguage: 'si' } });
    }
    if (path.endsWith('/after-al/results')) return route.fulfill({ json: { zScore: 1.74, district: 'Colombo', examYear: 2025, stream: 'Physical Science', subject1: 'Physics', subject1Grade: 'B' } });
    if (path.endsWith('/after-al/universities')) {
      requests.push(url.searchParams.get('language') || '');
      return route.fulfill({ json: { universities: [] } });
    }
    if (path.endsWith('/after-al/cutoffs')) return route.fulfill({ json: [] });
    return route.fulfill({ status: 204 });
  });
  const preference = page.waitForRequest(/\/user\/preference/);
  await page.goto('/after-al/dashboard');
  await preference;
  const picker = page.locator('header .pw-language');
  const check = async (code: string, nav: string, heading: string) => {
    await expect(page.locator('html')).toHaveAttribute('lang', code);
    await expect(page.locator('header [aria-current="page"]')).toHaveText(nav);
    await expect(page.locator('aside')).toContainText(nav);
    await expect(page.locator('.pw-campus h2')).toHaveText(heading);
    await expect.poll(() => requests[requests.length - 1]).toBe(code);
  };
  for (const [code, nav, heading] of [
    ['ta', 'முகப்புப் பலகை', 'உங்களுக்கான பல்கலைக்கழக வாய்ப்புகள்'],
    ['en', 'Dashboard', 'Your University Options'],
    ['si', 'පාලක පුවරුව', 'ඔබට ඇති විශ්වවිද්‍යාල විකල්ප'],
  ]) {
    await picker.locator(':scope > button').click();
    await picker.locator('button[lang="' + code + '"]').click();
    release();
    await check(code, nav, heading);
    await page.reload();
    await check(code, nav, heading);
  }
});

test('Landing effects run once and respect reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  const trail = page.locator('.pw-trail');
  await expect(trail).toHaveCSS('animation-name', 'pw-travel');
  const reader = page.locator('.pw-reader');
  await reader.scrollIntoViewIfNeeded();
  await expect(reader).toHaveClass(/pw-entered/);
  await expect(reader.locator('circle').first()).toHaveCSS('animation-name', 'pw-glow');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(trail).toHaveCSS('animation-name', 'none');
  await expect(reader.locator('circle').first()).toHaveCSS('animation-name', 'none');
  await expect(page.locator('.pw-card').first()).toHaveCSS('opacity', '1');
});

test('AI illustration stays clear of copy and aligns to the banner bottom', async ({ page }) => {
  await page.goto('/');
  const banner = page.locator('#ai-assistant');
  await banner.scrollIntoViewIfNeeded();
  await page.evaluate(() => document.fonts.ready.then(() => true));
  for (const width of [320, 375, 470, 587, 700, 701, 768, 1440]) {
    await page.setViewportSize({ width, height: 850 });
    const layout = await banner.evaluate(root => {
      const art = root.querySelector('svg.pw-reader-art')!.getBoundingClientRect();
      const copy = root.querySelector('.pw-reader-copy')!.getBoundingClientRect();
      return {
        visible: art.width > 0 && art.height > 0,
        gap: Math.abs(root.getBoundingClientRect().bottom - art.bottom),
        below: art.top >= copy.bottom - 1,
        beside: art.left >= copy.right - 1,
      };
    });
    expect(layout.visible, String(width)).toBe(true);
    expect(layout.gap, String(width)).toBeLessThanOrEqual(1);
    expect(width <= 700 ? layout.below : layout.beside, String(width)).toBe(true);
  }
});

for (const width of [375, 768, 1440, 1920]) {
  test('Subject picker keeps three choices and resets at ' + width + 'px', async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.route('**/backend-api/**', route => {
      const path = new URL(route.request().url()).pathname;
      if (path.endsWith('/auth/me')) {
        const user = { id: '1', email: 'test@example.test', fullName: 'Test', role: 'USER', emailVerified: true, accountLocked: false };
        return route.fulfill({ json: { success: true, data: { user } } });
      }
      if (path.endsWith('/academic/streams')) return route.fulfill({ json: [
        { id: 1, name: 'Biological Science Stream', description: 'Biology, Chemistry, Physics, Agricultural Science' },
      ] });
      return route.fulfill({ json: [] });
    });
    await page.goto('/before-al/interests');
    const grid = page.locator('.pw-subject-grid');
    const search = page.locator('.pw-subject-search input');
    const columns = () => grid.evaluate(el => getComputedStyle(el).gridTemplateColumns.split(' ').length);
    const expectedColumns = width === 375 ? 1 : width === 768 ? 2 : 3;
    await expect.poll(columns).toBe(expectedColumns);
    await grid.getByRole('button', { name: 'Biology' }).click();
    await search.fill('chem');
    await expect(grid.getByRole('button')).toHaveCount(1);
    await grid.getByRole('button').press('Enter');
    await expect(page.locator('.pw-picked button')).toHaveCount(2);
    await page.locator('.pw-subject-search button').click();
    await grid.getByRole('button', { name: 'Physics' }).click();
    await expect(page.locator('.pw-stream-matches')).toBeVisible();
    await expect.poll(columns).toBe(expectedColumns);
    await grid.getByRole('button', { name: 'Agricultural Science' }).click();
    await expect(grid.locator('[aria-pressed="true"]')).toHaveCount(3);
    await expect(grid.getByRole('button', { name: 'Biology' })).toHaveAttribute('aria-pressed', 'false');
    const picker = page.locator('.pw-interests');
    expect(await picker.evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
    await page.locator('.pw-subject-reset').click();
    await expect(grid.locator('[aria-pressed="true"]')).toHaveCount(0);
    await expect(page.locator('.pw-stream-matches')).toHaveCount(0);
  });
}

for (const width of [375, 1440]) {
  test('Student can switch portals in both directions at ' + width + 'px', async ({ page }) => {
    await page.setViewportSize({ width, height: 840 });
    await page.route('**/backend-api/**', route => {
      if (new URL(route.request().url()).pathname.endsWith('/auth/me')) {
        const user = { id: '1', email: 'test@example.test', role: 'USER', emailVerified: true, accountLocked: false };
        return route.fulfill({ json: { success: true, data: { user } } });
      }
      return route.fulfill({ status: 204 });
    });
    const openDrawer = async () => {
      if (width < 1024) await page.getByRole('button', { name: 'Open menu' }).click();
    };
    await page.goto('/after-al/dashboard');
    await page.evaluate(() => localStorage.setItem('pathwise_education_stage', 'al'));
    await openDrawer();
    await page.getByRole('link', { name: 'Switch to Before A/L Portal' }).click();
    await expect(page).toHaveURL(/\/before-al$/);
    await expect(page.locator('.pw-choice img')).toHaveCount(3);
    const after = page.getByRole('link', { name: 'Switch to After A/L Portal' });
    await expect(after).toBeInViewport({ ratio: 1 });
    await after.click();
    await expect(page.locator('.pw-results form')).toBeVisible();
    await page.goto('/before-al/dashboard');
    await openDrawer();
    await after.click();
    await expect(page).toHaveURL(/\/after-al\/results$/);
    expect(await page.evaluate(() => localStorage.getItem('pathwise_education_stage'))).toBe('al');
  });
}

test('Phone header stays on one row and both account actions fit', async ({ page }, testInfo) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const toggle = page.locator('.pw-menu-toggle');
  const menu = page.locator('#landing-menu');
  const globe = page.locator('header .pw-language > button');
  for (const width of [320, 360, 390, 430, 768]) {
    await page.setViewportSize({ width, height: 740 });
    await expect(toggle).toBeVisible();
    await expect(menu).toBeHidden();
    const bar = page.locator('.pw-home > header');
    expect(await bar.evaluate(el => el.clientHeight)).toBeLessThanOrEqual(68);
    for (const item of [globe, toggle, bar.locator('.pw-brand'), page.locator('.pw-hero button').last(), page.locator('.pw-chat')]) {
      await expect(item).toBeInViewport({ ratio: 1 });
    }
    await toggle.click();
    await expect(menu).toBeInViewport({ ratio: 1 });
    await expect(menu.locator('a[href="/login"]')).toBeVisible();
    await expect(menu.locator('a[href="/register"]')).toBeVisible();
    await expect(menu.locator('a[href^="#"]')).toHaveCount(4);
    await page.keyboard.press('Escape');
    await expect(toggle).toBeFocused();
    await expect(menu).toBeHidden();
    await globe.click();
    await expect(page.locator('header .pw-language button[lang="ta"]')).toBeInViewport({ ratio: 1 });
    await page.keyboard.press('Escape');
    for (const selector of ['html', '.pw-hero-copy', '.pw-footer']) {
      expect(await page.locator(selector).evaluate(el => el.scrollWidth - el.clientWidth), width + selector).toBeLessThanOrEqual(1);
    }
    if (width === 390) await testInfo.attach('phone-header', { body: await page.screenshot(), contentType: 'image/png' });
  }
  await toggle.click();
  await menu.locator('a[href="#journey"]').click();
  await expect(menu).toBeHidden();
  await expect(page.locator('#journey')).toBeInViewport();
});

test('Landing sections align and the advisor fits the viewport', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  for (const width of [375, 768, 1440, 1920]) {
    await page.setViewportSize({ width, height: 860 });
    const footerEdge = width >= 768 ? '.pw-footer' : '.pw-footer-links';
    // Wait for responsive gutters to settle after resizing across breakpoints.
    await expect(async () => {
      const edges = await page.locator('header .pw-container, .pw-steps, .pw-filters, .pw-journeys, .pw-reader, ' + footerEdge)
        .evaluateAll(nodes => nodes.map(node => {
          const rect = node.getBoundingClientRect();
          const style = getComputedStyle(node);
          return [rect.left + parseFloat(style.paddingLeft), rect.right - parseFloat(style.paddingRight)];
        }));
      expect(edges).toHaveLength(6);
      for (const [left, right] of edges) {
        expect(Math.abs(left - edges[0][0]), String(width)).toBeLessThanOrEqual(2);
        expect(Math.abs(right - edges[0][1]), String(width)).toBeLessThanOrEqual(2);
      }
    }).toPass({ timeout: 3000 });
    const footer = page.locator('.pw-footer');
    await expect(footer).toBeVisible();
    expect(await footer.evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
    await expect(page.locator('.pw-steps .lucide-list-checks')).toBeVisible();
    await page.locator('.pw-chat').click();
    await expect(page.locator('.pw-advisor-panel')).toBeInViewport({ ratio: 1 });
    await expect(page.locator('.pw-advisor-head')).toHaveCSS('background-color', 'rgb(0, 69, 46)');
    await expect(page.locator('.pw-advisor-face img').first()).toHaveAttribute('src', '/roo/roo.webp');
    await page.getByTitle('Close chat').click();
  }
  await page.locator('footer a[href="#cutoff-explorer"]').click();
  await expect(page.locator('#cutoff-explorer h2')).toBeInViewport();
  await page.locator('.pw-footer-base a').click();
  await expect(page.locator('.pw-hero h1')).toBeInViewport();
});

for (const [portal, width] of [['before-al', 375], ['after-al', 1440]] as const) {
  test('Roo chat in ' + portal, async ({ page }, testInfo) => {
    await page.setViewportSize({ width, height: 900 });
    await page.route('**/backend-api/**', async route => {
      const path = new URL(route.request().url()).pathname;
      if (path.endsWith('/auth/me')) {
        const user = { id: '1', email: 'test@example.test', fullName: 'Test', role: "USER", emailVerified: true, accountLocked: false };
        return route.fulfill({ json: { success: true, data: { user } } });
      }
      if (path.endsWith('/auth/csrf')) {
        return route.fulfill({ json: { headerName: 'X-CSRF-TOKEN', token: 'test-csrf' } });
      }
      if (path.endsWith('/advisor/chat')) {
        return route.fulfill({ json: {
          answer: 'Check the subject requirements first. [UGC Handbook Page 12]\n- **Course A** — review grades\n- Course B — check aptitude test\n---\nAdditional course details.',
          citedPages: [12], citedSections: [], structuredMatchesCount: 0, ragChunksCount: 1,
        } });
      }
      return route.fulfill({ status: 204 });
    });
    await page.goto('/' + portal + '/ai');
    const chat = page.locator('.pw-ai');
    await expect(chat.locator('.pw-ai-avatar')).toBeVisible();
    const history = chat.locator('aside');
    if (width < 768) await chat.getByTitle('Open chat history').click();
    await expect(history).toHaveCSS('background-color', 'rgb(0, 69, 46)');
    await chat.getByTitle('Close history sidebar').click();
    await expect(history).toHaveCSS('width', '0px');
    await expect(chat.locator('.pw-ai-prompt').first()).toBeVisible();
    await chat.locator('input').fill('A/L');
    await expect(chat.getByTitle('Send question')).toBeEnabled();
    await expect(chat.getByTitle('Send question')).toHaveCSS('background-color', 'rgb(255, 189, 34)');
    if (width >= 768) await chat.getByTitle('Open chat history').click();
    // Resize the same conversation, including a landscape phone and both sides of md.
    for (const [w, h] of [[1440, 900], [768, 820], [767, 820], [320, 568], [667, 320], [1024, 768], [width, 900]]) {
      await page.setViewportSize({ width: w, height: h });
      if (w < 768) await expect(history).toBeHidden();
      else await expect(history).toBeVisible();
      await expect(chat.locator('input')).toHaveValue('A/L');
      await expect(chat.getByTitle('Send question')).toBeInViewport({ ratio: 1 });
      await expect(chat).toBeInViewport({ ratio: 1 });
      await expect.poll(() => chat.locator('.pw-ai-thread').evaluate(el => el.scrollWidth - el.clientWidth)).toBe(0);
      if (w === 667) {
        await chat.getByTitle('Open chat history').click();
        await expect(history).toBeVisible();
      }
    }
    await chat.getByTitle('Send question').click();
    await expect(chat.getByText(/Check the subject requirements first/)).toBeVisible();
    await expect(chat.locator('li').filter({ hasText: 'Course A' })).toBeVisible();
    const extra = chat.getByText('Additional course details.');
    await expect(extra).toBeHidden();
    await chat.getByRole('button', { name: 'Show more', exact: true }).click();
    await expect(extra).toBeVisible();
    await chat.getByRole('button', { name: 'Show less', exact: true }).click();
    await expect(extra).toBeHidden();
    await expect(chat.getByText(/UGC Handbook Page 12/)).toBeVisible();
    await testInfo.attach(portal, { body: await chat.screenshot({ animations: 'disabled' }), contentType: 'image/png' });
  });
}

test('Missing district cutoff stays under review while real zero cutoffs stay numeric', async ({ page }) => {
  const courses = [
    { uniCode: 'M1', courseName: 'Medicine Missing Cutoff', universityName: 'University of Colombo', cutoffZScore: null, zScoreDifference: null, eligibilityStatus: 'ELIGIBLE', prerequisitesMet: 'Minimum Eligibility met' },
    { uniCode: 'Z1', courseName: 'Real Zero Cutoff', universityName: 'University of Colombo', cutoffZScore: 0, zScoreDifference: 0.2315, eligibilityStatus: 'ELIGIBLE' },
    { uniCode: 'N1', courseName: 'Negative Cutoff', universityName: 'University of Colombo', cutoffZScore: -0.1, eligibilityStatus: 'ELIGIBLE' },
  ];
  await page.route('**/backend-api/**', route => {
    const path = new URL(route.request().url()).pathname;
    if (path.endsWith('/auth/me')) {
      const user = { id: '1', email: 'test@example.test', fullName: 'Test', role: 'USER', emailVerified: true, accountLocked: false };
      return route.fulfill({ json: { success: true, data: { user } } });
    }
    if (path.endsWith('/after-al/results')) return route.fulfill({ json: { cgtMarks: 68, zScore: 0.2315, district: 'Colombo', examYear: 2025, stream: 'Biological Science', subject1: 'Biology', subject1Grade: 'C', subject2: 'Chemistry', subject2Grade: 'C', subject3: 'Physics', subject3Grade: 'S' } });
    if (path.endsWith('/after-al/universities')) return route.fulfill({ json: { universities: [{ code: 'UOC', name: 'University of Colombo', courses }] } });
    if (path.endsWith('/after-al/cutoffs')) return route.fulfill({ json: [] });
    return route.fulfill({ status: 204 });
  });
  await page.goto('/after-al/eligibility');
  const main = page.locator('#portal-main');
  await main.getByRole('button', { name: 'Needs Review (1)', exact: true }).click();
  await expect(main.getByText('Medicine Missing Cutoff', { exact: false })).toBeVisible();
  await expect(main.getByText('District cutoff unavailable. Check published UGC requirements.', { exact: true })).toBeVisible();
  await expect(main.getByText('N/A', { exact: true })).toBeVisible();
  await expect(main.getByText('+0.2315', { exact: true })).toHaveCount(0);
  await expect(main.getByText('0.0000', { exact: true })).toHaveCount(0);
  await main.getByRole('button', { name: 'All (3)', exact: true }).click();
  await expect(main.getByText('0.0000', { exact: true })).toBeVisible();
  await expect(main.getByText('-0.1000', { exact: true })).toBeVisible();
});

test('Eligibility pagination keeps the portal palette across page changes', async ({ page }, testInfo) => {
  let cgtMarks: number | undefined = 68;
  const courses = Array.from({ length: 95 }, (_, i) => ({
    uniCode: 'T' + i, courseName: i === 50 ? 'Information Communication Technology' : 'Course ' + i, universityName: 'University of Colombo',
    ...(i < 2 ? {
      eligibilityStatus: 'NEEDS_REVIEW', hasAptitudeTest: i === 1, olRequirementsMet: i === 1,
      prerequisitesMet: i === 0 ? 'Enter your O/L grades for English.' : 'An aptitude or practical test is required.',
    } : { eligibilityStatus: i < 50 ? 'ELIGIBLE' : 'NOT_ELIGIBLE' }),
    cutoffZScore: i < 50 ? 1.5 : 1.9, proposedIntake: 75, mediumOfInstruction: 'English',
  }));
  await page.route('**/backend-api/**', route => {
    const path = new URL(route.request().url()).pathname;
    if (path.endsWith('/auth/me')) {
      const user = { id: '1', email: 'test@example.test', fullName: 'Test', role: 'USER', emailVerified: true, accountLocked: false };
      return route.fulfill({ json: { success: true, data: { user } } });
    }
    if (path.endsWith('/after-al/results')) return route.fulfill({ json: { cgtMarks, zScore: 1.74, district: 'Colombo', examYear: 2025, stream: 'Physical Science', subject1: 'Combined Mathematics', subject1Grade: 'A', subject2: 'Physics', subject2Grade: 'B', subject3: 'Chemistry', subject3Grade: 'B' } });
    if (path.endsWith('/after-al/cutoffs')) return route.fulfill({ json: [{ degree: 'Course 0', university: 'University of Colombo', district: 'Colombo', academicYear: '2025/2026', zScore: 1.9321 }] });
    if (path.endsWith('/after-al/universities')) return route.fulfill({ json: { universities: [{ code: 'UOC', name: 'University of Colombo', courses }] } });
    return route.fulfill({ status: 204 });
  });
  await page.goto('/after-al/eligibility');
  const pager = page.locator('.pw-pagination');
  const active = pager.locator('[aria-current="page"]');
  await expect(active).toHaveText('1');
  const main = page.locator('#portal-main');
  await main.getByRole('button', { name: 'Needs Review (2)', exact: true }).click();
  await expect(main.getByText('Enter your O/L grades for English.', { exact: true })).toBeVisible();
  await expect(main.getByText('An aptitude or practical test is required.', { exact: true })).toBeVisible();
  await expect(main.getByText('Needs Review', { exact: true })).toHaveCount(2);
  await main.getByRole('button', { name: 'All (95)', exact: true }).click();
  await expect(active).toHaveText('1');
  await expect(main.getByText(/UGC · Code:|Intake: 75|^English$/)).toHaveCount(0);
  await expect(page.locator('.pw-rail a[href="/after-al/eligibility"]').first()).not.toContainText('50');
  await expect(page.locator('header nav[aria-label="Breadcrumb"]')).toHaveCSS('font-size', '18px');
  await expect(main.locator('h3').first()).toHaveCSS('font-family', /Plus Jakarta Sans/);
  for (const width of [1440, 375]) {
    await page.setViewportSize({ width, height: 850 });
    await pager.getByLabel('Next Page').click();
    await expect(active).toHaveCSS('background-color', 'rgb(0, 69, 46)');
    await expect(active).toHaveCSS('color', 'rgb(255, 243, 223)');
    expect(await pager.evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
    await testInfo.attach('eligibility-' + width, { body: await pager.screenshot(), contentType: 'image/png' });
  }
  await expect(active).toHaveText('3');
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/after-al/dashboard');
  await expect(main.locator('.pw-campus h2')).toHaveText('Your University Options');
  await expect(main.getByText('CGT: 68/100', { exact: true })).toBeVisible();
  await expect(main.locator('.pw-campus button')).toHaveCount(2);
  await expect.poll(() => main.locator('.pw-campus').evaluate(el => getComputedStyle(el, '::before').backgroundImage)).toContain('results.webp');
  for (const width of [375, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    const rows = main.locator('.pw-dashboard-row');
    await expect(rows).toHaveCount(2);
    await expect(main.locator('.pw-snapshot-course')).toHaveCount(3);
    await expect.poll(() => rows.evaluateAll((nodes, desktop) => nodes.every(row => {
      const [left, right] = Array.from(row.children, el => el.getBoundingClientRect());
      const aligned = desktop
        ? Math.abs(left.bottom - right.bottom) < 1 && Math.abs(left.top - right.top) < 1
        : right.top >= left.bottom;
      return aligned && row.scrollWidth <= row.clientWidth + 1;
    }), width === 1440)).toBe(true);
    const edges = await main.locator('.pw-al-overview > *').evaluateAll(nodes => nodes.map(node => {
      const { left, right } = node.getBoundingClientRect();
      return [left, right];
    }));
    for (const [left, right] of edges) {
      expect(Math.abs(left - edges[0][0])).toBeLessThan(1);
      expect(Math.abs(right - edges[0][1])).toBeLessThan(1);
    }
    await testInfo.attach('overview-' + width, { body: await page.screenshot({ animations: 'disabled' }), contentType: 'image/png' });
    const scores = await main.locator('.pw-snapshot-course').evaluateAll(nodes => nodes.map(row => {
      const [name, score] = Array.from(row.children, el => el.getBoundingClientRect());
      return [score.right, score.top - name.top];
    }));
    for (const [right, delta] of scores) {
      expect(Math.abs(right - scores[0][0])).toBeLessThan(1);
      expect(Math.abs(delta)).toBeLessThan(1);
    }
    if (width === 1440) {
      const positions = await main.locator('.pw-stat strong').evaluateAll(nodes => nodes.map(n => n.getBoundingClientRect().top));
      expect(positions).toHaveLength(4);
      expect(Math.max(...positions) - Math.min(...positions)).toBeLessThan(1);
      const heights = await main.locator('.pw-grade-list > div, .pw-compare-slots > div')
        .evaluateAll(nodes => nodes.map(el => el.getBoundingClientRect().height));
      expect(heights).toHaveLength(5);
      expect(Math.max(...heights)).toBeLessThan(110);
      for (const index of [0, 1]) {
        await testInfo.attach('dashboard-row-' + index, { body: await rows.nth(index).screenshot(), contentType: 'image/png' });
      }
    }
  }
  for (const marks of [0, undefined]) {
    cgtMarks = marks;
    await page.reload();
    await expect(main.getByText(marks === 0 ? 'CGT: 0/100' : 'CGT: —', { exact: true })).toBeVisible();
  }
  await main.getByRole('button', { name: 'Update A/L Results', exact: true }).first().click();
  await expect(main.locator('.pw-results form')).toBeVisible();
  await expect(page).toHaveURL(/\/after-al\/results$/);
  await expect(main.locator('.pw-campus')).toBeHidden();
  await expect(main.locator('.pw-results .pw-campus')).toHaveCount(0);
  await testInfo.attach('results-after-navigation', { body: await page.screenshot({ animations: 'disabled' }), contentType: 'image/png' });
  for (const route of ['courses', 'compare', 'zscore']) {
    await page.goto('/after-al/' + route);
    const content = main.locator(route === 'courses' ? 'h3' : 'table').first();
    await expect(content).toBeVisible();
    await expect(content).toHaveCSS('font-family', /Plus Jakarta Sans/);
    if (route === 'courses') {
      await expect(main.getByText('Needs Review', { exact: true }).first()).toBeVisible();
      await expect(main.getByText(/You meet the checked requirements/)).toBeVisible();
      await expect(main.getByText(/Enter missing O\/L grades/)).toBeVisible();
      await expect(main.getByText(/At least one academic requirement/)).toBeVisible();
      await expect(main).not.toContainText(/borderline/i);
    }
    if (route === 'zscore') await expect(main.getByText('1.9321')).toHaveCSS('color', 'rgb(0, 69, 46)');
    await testInfo.attach(route, { body: await page.screenshot({ animations: 'disabled' }), contentType: 'image/png' });
  }
});

test('Dashboard loading uses the campus banner and the same card widths', async ({ page }, testInfo) => {
  let release!: () => void;
  const pending = new Promise<void>(resolve => { release = resolve; });
  await page.route('**/backend-api/**', async route => {
    const path = new URL(route.request().url()).pathname;
    if (path.endsWith('/auth/me')) {
      const user = { id: '1', email: 'test@example.test', fullName: 'Test', role: 'USER', emailVerified: true, accountLocked: false };
      return route.fulfill({ json: { success: true, data: { user } } });
    }
    if (path.endsWith('/after-al/results')) await pending;
    return route.fulfill({ status: 204 });
  });
  await page.goto('/after-al/dashboard', { waitUntil: 'domcontentloaded' });
  const loading = page.locator('.pw-dashboard-loading');
  try {
    await expect(loading.locator('.pw-roo')).toBeVisible();
    for (const width of [375, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      const banner = loading.locator('.pw-campus');
      await expect(banner).toHaveCSS('background-image', 'none');
      await expect(banner).toHaveCSS('background-color', 'rgb(255, 241, 217)');
      expect(await banner.evaluate(el => getComputedStyle(el, '::before').backgroundImage)).toContain('results.webp');
      expect(await loading.locator('.pw-dashboard-stats').evaluate(el => el.offsetWidth)).toBe(await banner.evaluate(el => el.offsetWidth));
      expect(await loading.locator('.pw-dashboard-row').evaluateAll(rows => rows.every(row => row.scrollWidth <= row.clientWidth + 1))).toBe(true);
      expect(await banner.evaluate(el => el.getBoundingClientRect().right)).toBeLessThanOrEqual(width + 1);
      await testInfo.attach('loading-' + width, { body: await page.screenshot({ animations: 'disabled' }), contentType: 'image/png' });
    }
  } finally {
    release();
  }
  await expect(loading).toBeHidden();
  await expect(page.locator('.pw-campus h2')).toBeVisible();
});

test('Before A/L career cards match the student theme and open the chosen pathway', async ({ page }, testInfo) => {
  const careers = ['Medicine', 'Engineering', 'Computer Science', 'Software Engineering', 'Management', 'Law',
    'Architecture', 'Dental Surgery', 'Biological Science', 'Agriculture', 'Physical Science', 'Quantity Surveying',
    'Accountancy', 'Accounting', 'Business Information Systems', 'Nursing', 'Pharmacy', 'Information Technology', 'History'];
  await page.route('**/backend-api/**', route => {
    const path = new URL(route.request().url()).pathname;
    if (path.endsWith('/auth/me')) {
      const user = { id: '1', email: 'test@example.test', fullName: 'Test', role: 'USER', emailVerified: true, accountLocked: false };
      return route.fulfill({ json: { success: true, data: { user } } });
    }
    if (path.endsWith('/academic/courses')) return route.fulfill({ json: careers.map((name, i) => ({ id: i + 1, name, code: 'T' + i })) });
    return route.fulfill({ json: [] });
  });
  await page.goto('/before-al/career');
  const cards = page.locator('.pw-career-grid button');
  const search = page.locator('.pw-career input');
  await expect(cards).toHaveCount(18);
  await expect(cards.first()).toHaveCSS('font-family', /Plus Jakarta Sans/);
  for (const width of [375, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await cards.first().hover();
    await expect(cards.first()).toHaveCSS('background-color', 'rgb(255, 240, 199)');
    await expect(cards.nth(1)).toHaveCSS('background-color', 'rgb(255, 251, 240)');
    expect(await page.locator('.pw-career').evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
    await testInfo.attach('careers-' + width, { body: await page.screenshot({ animations: 'disabled' }), contentType: 'image/png' });
  }
  await page.locator('.pw-career button[aria-expanded]').click();
  await expect(cards).toHaveCount(19);
  await search.fill('Software Engineering');
  await expect(cards).toHaveCount(1);
  await cards.first().press('Enter');
  await expect(page).toHaveURL(/streams-and-subjects\?courseCode=T3/);
});

test('Course and campus bookmarks stay independent after reload and removal', async ({ page }) => {
  const saved = new Set<string>();
  await page.route('**/backend-api/**', route => {
    const request = route.request();
    const path = new URL(request.url()).pathname;
    if (path.endsWith('/auth/me')) {
      const user = { id: '1', email: 'test@example.test', fullName: 'Test', role: 'USER', emailVerified: true, accountLocked: false };
      return route.fulfill({ json: { success: true, data: { user } } });
    }
    if (path.endsWith('/csrf')) return route.fulfill({ json: { headerName: 'X-CSRF-TOKEN', token: 'fixture' } });
    if (path.endsWith('/academic/courses')) return route.fulfill({ json: [
      { id: 1, code: '001', name: 'Software Engineering', streamName: 'Physical Science', minimumEligibility: 'Three passes' },
    ] });
    if (path.endsWith('/academic/uni-codes')) return route.fulfill({ json: ['001A', '001B'].map(code => ({
      id: code, code, courseId: 1, courseName: 'Software Engineering', universityName: 'Campus ' + code, intake: 10, aptitudeTest: false,
    })) });
    if (path.endsWith('/saved-courses')) {
      if (request.method() === 'POST') {
        const { uniCode } = request.postDataJSON();
        saved.add(uniCode);
        return route.fulfill({ json: { uniCode } });
      }
      return route.fulfill({ json: [...saved].map(uniCode => ({ uniCode })) });
    }
    if (path.includes('/saved-courses/') && request.method() === 'DELETE') {
      saved.delete(path.split('/').pop()!);
      return route.fulfill({ status: 204 });
    }
    return route.fulfill({ json: [] });
  });
  await page.goto('/before-al/universities?courseCode=001');
  const header = page.locator('.pw-degree-header button[aria-pressed]');
  const campus = (code: string) => page.locator('tr').filter({ hasText: code }).locator('button[aria-pressed]');
  await header.click();
  await expect(header).toHaveAttribute('aria-pressed', 'true');
  expect([...saved]).toEqual(['001']);
  await expect(campus('001A')).toHaveAttribute('aria-pressed', 'false');
  await expect(campus('001B')).toHaveAttribute('aria-pressed', 'false');
  await campus('001B').click();
  await expect(campus('001B')).toHaveAttribute('aria-pressed', 'true');
  await header.click();
  await expect(header).toHaveAttribute('aria-pressed', 'false');
  expect([...saved]).toEqual(['001B']);
  await page.reload();
  await expect(campus('001B')).toHaveAttribute('aria-pressed', 'true');
  await expect(header).toHaveAttribute('aria-pressed', 'false');
  await expect(campus('001A')).toHaveAttribute('aria-pressed', 'false');
  await page.goto('/before-al/saved-courses');
  await expect(page.getByText(/Campus 001B/)).toBeVisible();
  await page.getByRole('button', { name: 'Remove from saved courses' }).click();
  await expect(page.getByText(/Campus 001B/)).toHaveCount(0);
  expect(saved.size).toBe(0);
});

test('Before A/L keeps PathWise colours across dashboard, courses and university details', async ({ page }, testInfo) => {
  await page.route('**/backend-api/**', route => {
    const path = new URL(route.request().url()).pathname;
    if (path.endsWith('/auth/me')) {
      const user = { id: '1', email: 'test@example.test', fullName: 'Test', role: 'USER', emailVerified: true, accountLocked: false };
      return route.fulfill({ json: { success: true, data: { user } } });
    }
    if (path.endsWith('/academic/courses')) return route.fulfill({ json: [
      { id: 1, code: '001', name: 'Software Engineering', streamName: 'Physical Science', minimumEligibility: 'Three passes' },
    ] });
    return route.fulfill({ json: [] });
  });
  for (const [route, selector, colour] of [
    ['dashboard', '.pw-plan-hero', 'rgb(0, 69, 46)'],
    ['course', '.pw-career-grid button', 'rgb(255, 251, 240)'],
    ['universities?courseCode=001', '.pw-degree-header', 'rgb(0, 69, 46)'],
  ]) {
    await page.mouse.move(0, 0);
    await page.goto('/before-al/' + route);
    const panel = page.locator(selector).first();
    await expect(panel).toHaveCSS('background-color', colour);
    await expect(panel).toHaveCSS('background-image', 'none');
    for (const width of [375, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      expect(await panel.evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
      await testInfo.attach(route.split('?')[0] + '-' + width, { body: await page.screenshot({ animations: 'disabled' }), contentType: 'image/png' });
    }
  }
});

test('Registration explains a conflict and offers only the two A/L stages', async ({ page }) => {
  const user = { email: 'test@example.test', role: 'USER', id: '1' };
  await page.route('**/backend-api/**', route => {
    const path = new URL(route.request().url()).pathname;
    if (path.endsWith('/csrf')) return route.fulfill({ json: { headerName: 'X-CSRF-TOKEN', token: 'fixture' } });
    if (path.endsWith('/register') && route.request().postDataJSON().email === user.email)
      return route.fulfill({ status: 409, json: { success: false, message: 'Unable to register this account' } });
    if (path.endsWith('/me')) return route.fulfill({ status: 401, json: {} });
    return route.fulfill({ json: { success: true, data: { user } } });
  });
  await page.goto('/register');
  const form = page.locator('form');
  await expect(form.locator('input[type=text]')).toHaveCount(0);
  await expect(form.locator('input[type=email]')).toHaveCount(1);
  await expect(form.locator('input[type=password]')).toHaveCount(1);
  const email = form.locator('input[type=email]');
  await email.fill(user.email);
  await expect(page.getByRole('button', { name: /google/i })).toHaveCount(0);
  await form.locator('input[type=password]').first().fill('password');
  await expect(form.locator('.grid-cols-4 > div').first()).toHaveCSS('background-color', 'rgb(0, 69, 46)');
  await form.locator('input[type=password]').fill('TestOnly123!');
  const submit = form.locator('button[type=submit]');
  await submit.click();
  await expect(form.getByText(/This email is already in use/)).toBeVisible();
  await expect(form.locator('a[href="/login"]')).toBeVisible();
  await email.fill('new@example.test');
  await submit.click();
  for (let i = 0; i < 6; i++) await page.locator('#step2-otp-input-' + i).fill(String(i));
  await submit.click();
  await expect(page.getByRole('button', { name: /Before A\/L \(O\/L Completed\)/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /After A\/L \(A\/L Completed\)/ })).toBeVisible();
  await expect(page.getByText("I'm still exploring")).toHaveCount(0);
});

test('Admin login verifies a six-digit code and respects resend and expiry', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 });
  const user = { id: '1', email: 'admin@example.test', role: 'ADMIN', emailVerified: true };
  let sent = 0;
  let verified = false;
  await page.route('**/backend-api/**', route => {
    const path = new URL(route.request().url()).pathname;
    if (path.endsWith('/csrf')) return route.fulfill({ json: { headerName: 'X-CSRF-TOKEN', token: 'fixture' } });
    if (path.endsWith('/me')) return verified
      ? route.fulfill({ json: { success: true, data: { user } } })
      : route.fulfill({ status: 401, json: {} });
    if (path.endsWith('/login')) {
      const { otp } = route.request().postDataJSON();
      if (!otp) {
        sent++;
        return route.fulfill({ status: 428, json: { success: false, message: 'ADMIN_OTP_REQUIRED',
          challenge: { sent: true, expiresIn: sent === 1 ? 2 : 300, resendIn: 1 } } });
      }
      if (otp !== '012345') return route.fulfill({ status: 401, json: { success: false, message: 'Invalid credentials' } });
      verified = true;
      return route.fulfill({ json: { success: true, data: { user } } });
    }
    return route.fulfill({ json: [] });
  });
  await page.goto('/login');
  await page.locator('input[type=email]').fill(user.email);
  await page.locator('input[type=password]').fill('TestOnly123!');
  await page.locator('button[type=submit]').click();
  const code = page.locator('input[autocomplete="one-time-code"]');
  const verify = page.getByRole('button', { name: 'Verify OTP' });
  const resend = page.getByRole('button', { name: /Resend OTP/ });
  await expect(code).toBeAttached();
  await expect(page.locator('input[type=password]')).toHaveCount(0);
  await expect(resend).toBeDisabled();
  await expect(page.getByText(/Code expired/)).toBeVisible();
  await expect(verify).toBeDisabled();
  await resend.click();
  await expect(page.getByText(/Code expires in/)).toBeVisible();
  expect(sent).toBe(2);
  await code.fill('123');
  await expect(verify).toBeDisabled();
  await code.fill('111111');
  await verify.click();
  await expect(page.getByText(/Invalid or expired code/)).toBeVisible();
  await code.fill('012345');
  await verify.click();
  await expect(page).toHaveURL(/\/admin\/documents/);
});

test('Sign-in shows one success notification', async ({ page }) => {
  const user = { email: 'test@example.test', role: 'USER', id: '1', emailVerified: true };
  await page.route('**/backend-api/**', route => {
    const path = new URL(route.request().url()).pathname;
    if (path.endsWith('/csrf')) return route.fulfill({ json: { headerName: 'X-CSRF-TOKEN', token: 'fixture' } });
    if (path.endsWith('/login')) return route.fulfill({ json: { success: true, data: { user } } });
    if (path.endsWith('/me')) return route.fulfill({ status: 401, json: {} });
    return route.fulfill({ json: [] });
  });
  await page.goto('/login?redirect=/before-al');
  await page.locator('input[type=email]').fill(user.email);
  await expect(page.getByRole('button', { name: /google/i })).toHaveCount(0);
  await page.locator('input[type=password]').fill('TestOnly123!');
  await page.locator('button[type=submit]').click();
  await expect(page.locator('.pw-before')).toBeVisible();
  await expect(page.locator('[role=alert], [data-sonner-toast]')).toHaveCount(1);
});

test('Cut-offs require three distinct stream subjects and reset them on stream changes', async ({ page }) => {
  const base = { academicYear: '2025/26', district: 'JAFFNA', university: 'University of Colombo',
    degree: 'Software Engineering', streamName: 'Physical Science Stream', zScore: 1.2 };
  await page.route('**/backend-api/**', route => {
    const url = new URL(route.request().url());
    if (!url.pathname.endsWith('/after-al/cutoffs')) return route.fulfill({status: 204});
    expect(url.searchParams.get('district')).toBe('Jaffna');
    expect(url.searchParams.has('academicYear')).toBeFalsy();
    return route.fulfill({json: [
      { ...base, id: 1 }, { ...base, id: 2, degree: 'Physics', academicYear: '2024/25' },
      { ...base, id: 3, degree: 'Engineering', district: 'KANDY' },
      { ...base, id: 4, degree: 'General Studies', streamName: 'Other Stream', zScore: 0 },
      { ...base, id: 5, degree: 'Architecture', academicYear: '2025/2026', zScore: 1.6 },
      { ...base, id: 6, degree: 'Future Intake', academicYear: '2026/27', zScore: 1.7 },
    ]});
  });
  await page.goto('/');
  const section = page.locator('#cutoff-explorer');
  const stream = section.locator('select').nth(1);
  await section.locator('select').first().selectOption('Jaffna');
  await stream.selectOption('Physical Science');
  const score = section.locator('input');
  await score.fill('1.12345');
  await expect(score).toHaveAttribute('aria-invalid', 'true');
  await expect(section.locator('table')).toHaveCount(0);
  await score.fill('1.2000');
  const subjects = section.locator('select').filter({has: page.locator('option[value="Physics"]')});
  await expect(subjects).toHaveCount(3);
  // Handbook p.77 permits Biology as the third Physical Science subject.
  await expect(subjects.first().locator('option[value="Biology"]')).toHaveCount(1);
  await expect(subjects.first().locator('option[value="Engineering Technology"]')).toHaveCount(0);
  await subjects.nth(0).selectOption('Combined Mathematics');
  await expect(subjects.nth(1).locator('option[value="Combined Mathematics"]')).toBeDisabled();
  await subjects.nth(1).selectOption('Physics');
  await expect(section.locator('.pw-cutoff-hint')).toBeVisible();
  await expect(section.locator('table')).toHaveCount(0);
  await subjects.nth(2).selectOption('Chemistry');
  await expect(section.locator('tbody tr')).toHaveCount(2);
  await expect(section.getByText('Meets cut-off', {exact:true})).toHaveCount(1);
  await expect(section.getByText('Below Cut-off', {exact:true})).toHaveCount(1);
  await stream.selectOption('Other Stream');
  await expect(section.locator('table')).toHaveCount(0);
  for (let i = 0; i < 3; i++) await expect(subjects.nth(i)).toHaveValue('');
  await subjects.nth(0).selectOption('Biology');
  await subjects.nth(1).selectOption('Economics');
  await subjects.nth(2).selectOption('Geography');
  await score.fill('0');
  await expect(section.locator('tbody tr')).toHaveCount(1);
  await expect(section.getByText('Meets cut-off', {exact:true})).toBeVisible();
  await score.clear();
  await expect(section.locator('table')).toHaveCount(0);
});

test('Mobile notifications persist read state and admin preview requires publication', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 820 });
  let admin = false;
  const seen = new Set<string>();
  const published: Record<string, string>[] = [];
  await page.route('**/backend-api/**', route => {
    const request = route.request();
    const path = new URL(request.url()).pathname;
    if (path.endsWith('/auth/me')) {
      const user = { id: '1', email: 'test@example.test', fullName: 'Test', role: admin ? 'ADMIN' : 'USER', emailVerified: true, accountLocked: false };
      return route.fulfill({ json: { success: true, data: { user } } });
    }
    if (path.endsWith('/csrf')) return route.fulfill({ json: { headerName: 'X-CSRF-TOKEN', token: 'fixture' } });
    if (path.endsWith('/user/notifications')) return route.fulfill({ json: ['a','b'].map(id => ({
      id, title: 'Notice ' + id, body: 'Read this', destination: 'NONE', published_at: '2026-01-01', read_at: seen.has(id) ? '2026-01-02' : null,
    })) });
    if (path.endsWith('/notifications/read')) {
      request.postDataJSON().ids.forEach((id: string) => seen.add(id));
      return route.fulfill({ status: 204 });
    }
    if (path.endsWith('/admin/announcements')) {
      if (request.method() === 'POST') published.push(request.postDataJSON());
      return route.fulfill({ json: published });
    }
    return route.fulfill({ status: 204 });
  });
  await page.goto('/after-al/dashboard');
  const bell = page.getByRole('button', { name: 'Notifications' });
  await expect(bell).toContainText('2');
  await bell.click();
  await expect(page.getByRole('region', { name: 'Notifications', exact: true })).toBeInViewport({ ratio: 1 });
  await page.getByText('Notice a').click();
  await expect(bell).toContainText('1');
  await page.getByText('Mark all as read').click();
  await expect(bell).toHaveText('');
  await page.reload();
  await bell.click();
  await expect(page.getByText('Notice b')).toBeVisible();
  await expect(bell).toHaveText('');
  admin = true;
  await page.goto('/admin/announcements');
  await page.getByLabel('English title').fill('Study update');
  await page.getByLabel('English message').fill('Read the latest notice');
  await page.getByRole('button', { name: 'Preview' }).click();
  expect(published).toHaveLength(0);
  await page.getByRole('button', { name: 'Publish announcement' }).click();
  await expect(page.getByText('Announcement published.')).toBeVisible();
  expect(published).toHaveLength(1);
});

test('Admin bookmarks require login and return admins to the dashboard', async ({ page }) => {
  let signedIn = false;
  await page.route('**/backend-api/**', route => {
    const path = new URL(route.request().url()).pathname;
    if (path.endsWith('/auth/me') && !signedIn) return route.fulfill({ status: 401, json: {} });
    if (path.endsWith('/login')) signedIn = true;
    if (path.endsWith('/auth/me') || path.endsWith('/login')) {
      const user = { id: '1', email: 'admin@example.test', role: 'ADMIN', emailVerified: true };
      return route.fulfill({ json: { success: true, data: { user } } });
    }
    if (path.endsWith('/csrf')) return route.fulfill({ json: { headerName: 'X-CSRF-TOKEN', token: 'fixture' } });
    if (path.endsWith('/admin/dashboard')) return route.fulfill({ json: { recentDocuments: [] } });
    return route.fulfill({ json: [] });
  });
  await page.goto('/admin/dashboard');
  await expect(page).toHaveURL(/\/login\?redirect=%2Fadmin$/);
  await page.locator('input[type=email]').fill('admin@example.test');
  await page.locator('input[type=password]').fill('TestOnly123!');
  await page.locator('button[type=submit]').click();
  await expect(page).toHaveURL(/\/admin$/);
  await expect(page.locator('.pw-modules')).toBeVisible();
  for (const section of ['users', 'universities']) {
    await page.goto('/admin/' + section);
    await expect(page).toHaveURL(/\/admin$/);
  }
});


for (const stage of ['al', 'ol'] as const) {
  test('Student registration opens the selected ' + stage + ' dashboard without OTP or another login page', async ({ page }) => {
    const user = { email: 'new@example.test', role: 'USER', id: '1', emailVerified: false, accountLocked: false };
    const otpRequests: string[] = [];
    let registrations = 0;
    let logins = 0;
    let signedIn = false;
    await page.route('**/backend-api/**', route => {
      const path = new URL(route.request().url()).pathname;
      if (path.endsWith('/csrf')) return route.fulfill({ json: { headerName: 'X-CSRF-TOKEN', token: 'fixture' } });
      if (path.endsWith('/register')) {
        registrations++;
        expect(route.request().postDataJSON()).toEqual({ email: user.email, password: 'TestOnly123!' });
        return route.fulfill({ json: { success: true, data: { user, verificationRequired: false } } });
      }
      if (path.endsWith('/verify-otp') || path.endsWith('/resend-otp')) otpRequests.push(path);
      if (path.endsWith('/login')) {
        logins++;
        const { email, password } = route.request().postDataJSON();
        expect({ email, password }).toEqual({ email: user.email, password: 'TestOnly123!' });
        // A temporary login failure must not cause a second account creation.
        if (stage === 'ol' && logins === 1) return route.fulfill({ status: 503, json: { success: false } });
        signedIn = true;
        return route.fulfill({ json: { success: true, data: { user } } });
      }
      if (path.endsWith('/me')) return signedIn
        ? route.fulfill({ json: { success: true, data: { user } } })
        : route.fulfill({ status: 401, json: {} });
      if (path.endsWith('/after-al/results')) return route.fulfill({ status: 204 });
      return route.fulfill({ json: [] });
    });
    // The selected stage must win over any original navigation intent.
    await page.goto('/register?redirect=' + encodeURIComponent(stage === 'al' ? '/before-al' : '/after-al/results'));
    const form = page.locator('form');
    await expect(form.locator('input[type=text]')).toHaveCount(0);
    await expect(form.locator('input[type=email]')).toHaveCount(1);
    await expect(form.locator('input[type=password]')).toHaveCount(1);
    await form.locator('input[type=email]').fill(user.email);
    await form.locator('input[type=password]').fill('TestOnly123!');
    await form.locator('button[type=submit]').click();
    await expect(page.getByText('Step 2 of 2')).toBeVisible();
    await expect(page.locator('#step2-otp-input-0')).toHaveCount(0);
    const dashboard = page.getByRole('button', { name: stage === 'al' ? /After A\/L \(A\/L Completed\)/ : /Before A\/L \(O\/L Completed\)/ });
    await dashboard.click();
    if (stage === 'ol') {
      await expect(page.getByRole('alert').filter({ hasText: 'Your account is ready' })).toBeVisible();
      await dashboard.click();
    }
    await expect(page).toHaveURL(stage === 'al' ? /\/after-al\/dashboard$/ : /\/before-al\/dashboard$/);
    await expect(page.getByText("You're all set!")).toHaveCount(0);
    await expect(page.getByRole('heading', { name: 'Create your account' })).toHaveCount(0);
    expect(await page.evaluate(() => localStorage.getItem('pathwise_education_stage'))).toBe(stage);
    expect(registrations).toBe(1);
    expect(logins).toBe(stage === 'ol' ? 2 : 1);
    expect(otpRequests).toEqual([]);
  });
}
