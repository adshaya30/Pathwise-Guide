import { test } from '@playwright/test';
import assert from 'node:assert/strict';
import { matchesSubjects, matchesCourseStream } from '../utils/pathwayMatching';

test('all interests must match complete subject names', () => {
  const selected = ['Combined Mathematics', 'Physics', 'Chemistry'];
  assert.ok(matchesSubjects('Physics, chemistry, Combined Mathematics, ICT', selected));
  assert.ok(!matchesSubjects('Economics, Combined Mathematics, Accounting', selected));
  assert.ok(!matchesSubjects('Biology, Chemistry, Physics, Mathematics', selected));
  assert.ok(!matchesSubjects('Combined Mathematics', ['Mathematics']));
  assert.ok(!matchesSubjects('', []));
});

test('other streams is not a wildcard for Commerce', () => {
  const se = {streamName: 'Other Streams', minimumEligibility: 'At least three S grades in Physical Science, Biological Science or Technology streams with Mathematics, Physics, Chemistry or ICT.'};
  assert.ok(!matchesCourseStream(se, 'Commerce Stream'));
  for (const stream of ['Physical Science', 'Biological Science Stream', 'Engineering Technology', 'BioSystems Technology']) {
    assert.ok(matchesCourseStream(se, stream));
  }
  assert.ok(matchesCourseStream({streamName:'Commerce'}, 'Commerce Stream'));
  assert.ok(matchesCourseStream({...se, minimumEligibility:'Three passes in any stream'}, 'Commerce'));
  assert.ok(!matchesCourseStream({...se, minimumEligibility:'Information Technology and English'}, 'Commerce'));
});
