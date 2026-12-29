const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const source = fs.readFileSync(path.join(__dirname, '../services/authApiService.ts'), 'utf8')
  .replace("import { API_BASE_URL } from '@/lib/apiConfig';", "const API_BASE_URL = '/backend-api';");

async function setup(t, fail = false) {
  const js = require('node:module').stripTypeScriptTypes?.(source) ??
    require('typescript').transpile(source, { module: 99, target: 9 });
  const api = await import('data:text/javascript;base64,' + Buffer.from(js).toString('base64') + '#' + t.name);
  const requests = [];
  t.mock.method(global, 'fetch', async (url, options) => {
    requests.push(url.split('/').pop());
    if (url.endsWith('/me')) return new Response(null, { status: 401 });
    if (url.endsWith('/csrf')) {
      if (fail && requests.length === 1) throw Error('offline');
      return Response.json({ headerName: 'X-XSRF-TOKEN', token: 'sample' });
    }
    assert.equal(options.headers.get('X-XSRF-TOKEN'), 'sample');
    return Response.json({ success: true, data: { user: { role: 'USER' } } });
  });
  return { api, requests };
}

test('prefetch survives anonymous session check and is consumed once', async t => {
  const { api, requests } = await setup(t);
  api.prefetchLoginCsrf();
  api.prefetchLoginCsrf();
  await api.authApiService.refreshToken();
  await api.authApiService.login('student@example.test', 'example');
  await api.authApiService.login('student@example.test', 'example');
  assert.deepEqual(requests, ['csrf', 'me', 'login', 'csrf', 'login']);
});

test('failed prefetch gets a fresh token without replaying login', async t => {
  const { api, requests } = await setup(t, true);
  api.prefetchLoginCsrf();
  await api.authApiService.login('student@example.test', 'example');
  assert.deepEqual(requests, ['csrf', 'csrf', 'login']);
});

test('an aborted anonymous session lookup cannot clear the signed-in student', async t => {
  const {api} = await setup(t);
  const controller = new AbortController();
  let finish;
  const original = global.fetch;
  t.mock.method(global,'fetch', (url,options) => url.endsWith('/me')
    ? new Promise(resolve => { finish = resolve; }) : original(url,options));
  const lookup = api.authApiService.refreshToken(controller.signal);
  controller.abort();
  await api.authApiService.login('student@example.test','example',true);
  finish(new Response(null,{status:401}));
  await lookup;
  assert.equal(api.authApiService.getStoredUser().role,'USER');
});
