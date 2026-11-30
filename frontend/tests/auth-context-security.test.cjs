const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const source = fs.readFileSync(path.join(__dirname, '../context/AuthContext.tsx'), 'utf8');
test('authentication provider does not fabricate offline credentials', () => {
  assert.doesNotMatch(source, /mock-access-token|mock-refresh-token|DEFAULT_AUTH_USER|offline mode/i);
});
test('administrator UI requires an authenticated administrator role', () => {
  assert.match(source, /isAuthenticated && user\?\.role === 'ADMIN'/);
  assert.doesNotMatch(source, /@gmail\.com/);
});
