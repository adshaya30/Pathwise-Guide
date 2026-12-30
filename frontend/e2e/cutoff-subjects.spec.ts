import { checkStreamOnResultsSheet, resultChoices, STREAM_SUBJECTS_MAP } from '../constants/streams';
import { test, expect } from '@playwright/test';
import { matchesSubjects } from '../utils/cutoffSubjects';

const ict = 'Information & Communication Technology (ICT)';
test('Technology requirements distinguish three programmes and both ICT routes', () => {
  const et = 'Engineering Technology', bst = 'Bio-systems Technology', sft = 'Science for Technology';
  const tech = (stream: string, third: string) => matchesSubjects(stream, stream, 'Technology', [et, sft, third]);
  expect(tech('Information Communication Technology', ict)).toBe(true);
  expect(tech('Information Communication Technology', 'Economics')).toBe(false);
  expect(tech(et, 'Economics')).toBe(true);
  expect(tech('Biosystems Technology', ict)).toBe(false);
  expect(matchesSubjects('ICT', 'Information Communication Technology', 'Technology', [ict, bst, sft])).toBe(true);
  expect(matchesSubjects('Information and Communication Technology (ICT)', 'Other Streams', 'Commerce',
    [ict, 'Accounting', 'Economics'])).toBe(true);
});

test('Changing only the third subject refreshes indigenous and medical results', async ({ page }) => {
  await page.route('**/backend-api/**', route => {
    if (!route.request().url().includes('/after-al/cutoffs')) return route.fulfill({status:204});
    const courses = ['Siddha Medicine and Surgery','Ayurveda Medicine and Surgery','Unani Medicine and Surgery',
      'Pharmacy','Biological Science'];
    return route.fulfill({json:courses.map((degree,id)=>({degree,id,district:'Jaffna',university:'Example University',
      academicYear:'2025/2026',streamName:id<3?'Indigenous Medicine':'Biological Science',zScore:1.25}))});
  });
  await page.goto('/');
  const panel = page.locator('#cutoff-explorer');
  const selects = panel.locator('select');
  for (const [i, value] of ['Jaffna','Biological Science','Biology','Chemistry','Physics'].entries())
    await selects.nth(i).selectOption(value);
  await panel.locator('input').fill('1.25');
  await expect(panel.locator('tbody tr')).toHaveCount(5);
  await selects.nth(4).selectOption('Agricultural Science');
  await expect(panel.locator('tbody tr')).toHaveCount(1);
  await expect(panel.locator('tbody')).toContainText('Biological Science');
  await selects.nth(4).selectOption('Physics');
  await expect(panel.locator('tbody tr')).toHaveCount(5);
});

test('Commerce choices and physical science electives affect the course list', () => {
  const subjects = ['Accounting', 'Economics', ict];
  const matches = (degree: string, group: string[]) => matchesSubjects(degree, 'Commerce', 'Commerce', group);
  expect(matches('Accounting Information Systems', subjects)).toBe(true);
  expect(matches('Accounting Information Systems', ['Accounting', 'Economics', 'Business Studies'])).toBe(false);
  expect(matches('Banking and Insurance', ['Accounting','Business Studies',ict])).toBe(false);
  expect(matches('Management', ['Accounting','Business Statistics',ict])).toBe(false);
  const physical = ['Combined Mathematics', 'Physics', ict];
  expect(matchesSubjects('Engineering', 'Physical Science', 'Physical Science', physical)).toBe(false);
  expect(matchesSubjects('Software Engineering', 'Other Streams', 'Physical Science', physical)).toBe(true);
});

test('Agriculture, physical and biological alternatives stay course-specific', () => {
  const bio = (course:string, trio:string[]) => matchesSubjects(course,'Biological Science','Biological Science',trio);
  expect(bio('Agriculture',['Agricultural Science','Mathematics','Chemistry'])).toBe(true);
  expect(bio('Agriculture',['Biology','Chemistry','Food Technology'])).toBe(false);
  expect(bio('Green Technology',['Biology','Chemistry','Food Technology'])).toBe(true);
  expect(bio('Biological Science',['Biology','Chemistry',ict])).toBe(false);
  expect(matchesSubjects('Physical Science','Physical Science','Physical Science',['Combined Mathematics','Physics','Biology'])).toBe(true);
  expect(matchesSubjects('Physical Science','Physical Science','Physical Science',['Combined Mathematics','Physics','Mathematics'])).toBe(false);
});

test('Flag ambiguous trios without dropping alternatives', () => {
  expect(checkStreamOnResultsSheet('Technology',['Engineering Technology','Bio-systems Technology',ict])).toBe(true);
  expect(checkStreamOnResultsSheet('Commerce',['English','French','Geography'])).toBe(true);
  expect(checkStreamOnResultsSheet('Biological Science',['Agricultural Science','Chemistry','Mathematics'])).toBe(false);
  expect(checkStreamOnResultsSheet('Physical Science',['Physics','Chemistry',ict])).toBe(false);
  const list=resultChoices('Biological Science',STREAM_SUBJECTS_MAP['Biological Science'],['Chemistry','Agricultural Science']);
  expect(list.slice(0,3)).toContain('Mathematics');
  expect(list).not.toContain('Chemistry');
  expect(list).toContain('Food Technology');
});
