const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

const script = fs.readFileSync(path.join(__dirname, '../public/sw.js'), 'utf8');
function worker(fetch, offline = new Response('offline')) {
  const handlers = {};
  const context = {
    self: {
      location: { origin: 'https://pathwise.example' },
      addEventListener: (type, handler) => { handlers[type] = handler; },
    },
    URL, Response, fetch,
    caches: { open: async () => ({ match: async () => offline }) },
  };
  vm.runInNewContext(script, context);
  return (url, method = 'GET', mode = 'navigate') => {
    let response;
    handlers.fetch({
      request: { url, method, mode },
      respondWith: (promise) => { response = promise; },
    });
    return response;
  };
}

test('never intercept private API, POST, RSC or external traffic', () => {
  const dispatch = worker(() => { throw Error('must not fetch'); });
  assert.equal(dispatch('https://pathwise.example/backend-api/auth/me'), undefined);
  assert.equal(dispatch('https://pathwise.example/api/chat/history'), undefined);
  assert.equal(dispatch('https://pathwise.example/login', 'POST'), undefined);
  assert.equal(dispatch('https://pathwise.example/before-al?_rsc=x', 'GET', 'cors'), undefined);
  assert.equal(dispatch('https://pathwise-guide.onrender.com/api/auth/me'), undefined);
});

test('live navigation is returned unchanged and failures use the public fallback', async () => {
  const live = new Response('live');
  assert.equal(await worker(async () => live)('https://pathwise.example/before-al'), live);
  const offline = await worker(async () => { throw Error('offline'); })('https://pathwise.example/before-al');
  assert.equal(await offline.text(), 'offline');
});
