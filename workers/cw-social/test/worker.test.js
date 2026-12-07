import { test } from 'node:test';
import assert from 'node:assert/strict';
import worker, { runCycle, getToken, checkHealth } from '../src/index.js';
import { validatePost } from '../src/posts.js';

/* KV em memória com a mesma interface usada pelo Worker */
function fakeKV() {
  const m = new Map();
  return {
    m,
    async get(k, type) { const e = m.get(k); if (!e) return null; return type === 'json' ? JSON.parse(e.v) : e.v; },
    async getWithMetadata(k) { const e = m.get(k); return e ? { value: e.v, metadata: e.meta } : { value: null, metadata: null }; },
    async put(k, v, opts = {}) { m.set(k, { v, meta: opts.metadata }); },
    async delete(k) { m.delete(k); },
    async list({ prefix }) { return { keys: [...m.keys()].filter(k => k.startsWith(prefix)).map(name => ({ name })), list_complete: true }; }
  };
}

/* Instagram falso: registra as chamadas e responde como a API */
function fakeInstagram({ statuses = ['FINISHED'] } = {}) {
  const calls = [];
  let n = 0;
  const fetchImpl = async (url, init = {}) => {
    const u = new URL(url);
    const body = init.body ? Object.fromEntries(new URLSearchParams(init.body)) : {};
    calls.push({ method: init.method || 'GET', path: u.pathname, body, query: Object.fromEntries(u.searchParams) });
    const ok = d => new Response(JSON.stringify(d), { status: 200 });
    if (u.pathname === '/refresh_access_token') return ok({ access_token: 'novo-token', expires_in: 5184000 });
    if (u.pathname.endsWith('/me')) return ok({ user_id: 1789, username: 'carloswestfal.dev' });
    if (u.pathname.endsWith('/media')) return ok({ id: `c${++n}` });
    if (u.pathname.endsWith('/media_publish')) return ok({ id: 'm1' });
    if (u.searchParams.get('fields') === 'status_code,status') return ok({ status_code: statuses.shift() ?? 'FINISHED' });
    if (u.searchParams.get('fields') === 'permalink') return ok({ permalink: 'https://www.instagram.com/p/abc/' });
    return new Response('{}', { status: 404 });
  };
  return { calls, fetchImpl };
}

const env = () => ({ SOCIAL: fakeKV(), IG_ACCESS_TOKEN: 'tok', ADMIN_TOKEN: 'segredo', GRAPH_VERSION: 'v27.0' });
const req = (path, { method = 'GET', body, token = 'segredo', type = 'application/json' } = {}) =>
  new Request(`https://cw-social.test${path}`, {
    method,
    headers: { authorization: token ? `Bearer ${token}` : '', 'content-type': type },
    body: body === undefined ? undefined : typeof body === 'string' || body instanceof Uint8Array ? body : JSON.stringify(body)
  });

const post = (over = {}) => ({
  type: 'image', caption: 'Olá #dev', media: ['https://x.test/a.jpg'], scheduled_at: '2026-12-10T12:00:00-03:00', ...over
});

test('valida limites do Instagram', () => {
  assert.deepEqual(validatePost(post()).errors, []);
  assert.ok(validatePost(post({ type: 'carousel' })).errors.some(e => e.includes('2 a 10')));
  assert.ok(validatePost(post({ caption: '#a '.repeat(31) })).errors.some(e => e.includes('hashtags')));
  assert.ok(validatePost(post({ media: ['http://inseguro/a.jpg'] })).errors.length);
  assert.ok(validatePost(post({ scheduled_at: 'amanhã' })).errors.length);
});

test('rotas de administração exigem o token', async () => {
  const e = env();
  assert.equal((await worker.fetch(req('/posts', { token: 'errado' }), e)).status, 401);
  assert.equal((await worker.fetch(req('/posts', { token: '' }), e)).status, 401);
  assert.equal((await worker.fetch(req('/health', { token: '' }), e)).status, 200);
});

test('rascunho não é publicado; aprovado no horário é', async () => {
  const e = env();
  const ig = fakeInstagram();
  const created = await (await worker.fetch(req('/posts', { method: 'POST', body: post() }), e)).json();
  assert.equal(created.status, 'draft');

  const now = Date.parse('2026-12-10T16:00:00Z');
  assert.equal((await runCycle(e, { now, fetchImpl: ig.fetchImpl })).published.length, 0);

  await worker.fetch(req(`/posts/${created.id}/approve`, { method: 'POST' }), e);
  const early = await runCycle(e, { now: Date.parse('2026-12-10T14:00:00Z'), fetchImpl: ig.fetchImpl });
  assert.equal(early.checked, 0, 'antes do horário não publica');

  const r = await runCycle(e, { now, fetchImpl: ig.fetchImpl });
  assert.deepEqual(r.published, [created.id]);
  const saved = await (await worker.fetch(req(`/posts/${created.id}`), e)).json();
  assert.equal(saved.status, 'published');
  assert.equal(saved.permalink, 'https://www.instagram.com/p/abc/');

  const containerCall = ig.calls.find(c => c.path === '/v27.0/1789/media');
  assert.equal(containerCall.body.image_url, 'https://x.test/a.jpg');
  assert.equal(containerCall.body.caption, 'Olá #dev');
  assert.equal((await runCycle(e, { now, fetchImpl: ig.fetchImpl })).checked, 0, 'não publica duas vezes');
});

test('carrossel cria filhos e espera o processamento', async () => {
  const e = env();
  const ig = fakeInstagram({ statuses: ['IN_PROGRESS', 'FINISHED'] });
  const p = await (await worker.fetch(req('/posts', { method: 'POST', body: post({ type: 'carousel', media: ['https://x.test/1.jpg', 'https://x.test/2.mp4'], status: 'approved' }) }), e)).json();
  const now = Date.parse('2026-12-11T00:00:00Z');

  const first = await runCycle(e, { now, fetchImpl: ig.fetchImpl });
  assert.deepEqual(first.waiting, [p.id]);
  const media = ig.calls.filter(c => c.path.endsWith('/media'));
  assert.equal(media.length, 3);
  assert.equal(media[1].body.media_type, 'VIDEO');
  assert.equal(media[2].body.media_type, 'CAROUSEL');
  assert.equal(media[2].body.children, 'c1,c2');

  const second = await runCycle(e, { now, fetchImpl: ig.fetchImpl });
  assert.deepEqual(second.published, [p.id]);
  assert.equal(ig.calls.filter(c => c.path.endsWith('/media')).length, 3, 'não recria containers');
});

test('falhas repetidas marcam o post como failed', async () => {
  const e = env();
  const p = await (await worker.fetch(req('/posts', { method: 'POST', body: post({ status: 'approved' }) }), e)).json();
  const broken = async url => new URL(url).pathname.endsWith('/me')
    ? new Response(JSON.stringify({ user_id: 1 }))
    : new Response(JSON.stringify({ error: { message: 'Invalid image' } }), { status: 400 });
  const now = Date.parse('2026-12-11T00:00:00Z');
  for (let i = 0; i < 3; i++) await runCycle(e, { now, fetchImpl: broken });
  const saved = await (await worker.fetch(req(`/posts/${p.id}`), e)).json();
  assert.equal(saved.status, 'failed');
  assert.match(saved.error, /Invalid image/);
});

test('editar um post aprovado volta para rascunho', async () => {
  const e = env();
  const p = await (await worker.fetch(req('/posts', { method: 'POST', body: post({ status: 'approved' }) }), e)).json();
  const edited = await (await worker.fetch(req(`/posts/${p.id}`, { method: 'PATCH', body: { caption: 'novo texto' } }), e)).json();
  assert.equal(edited.caption, 'novo texto');
  assert.equal(edited.status, 'draft');
});

test('token é renovado e guardado; sem nova tentativa no mesmo dia', async () => {
  const e = env();
  const ig = fakeInstagram();
  assert.equal(await getToken(e, ig.fetchImpl), 'novo-token');
  assert.equal(await getToken(e, ig.fetchImpl), 'novo-token');
  assert.equal(ig.calls.filter(c => c.path === '/refresh_access_token').length, 1);
});

test('upload de mídia aceita só JPEG/MP4 e serve publicamente', async () => {
  const e = env();
  const bytes = new Uint8Array([0xff, 0xd8, 0xff, 0xe0]);
  assert.equal((await worker.fetch(req('/media', { method: 'POST', body: bytes, type: 'image/png' }), e)).status, 415);
  const up = await (await worker.fetch(req('/media', { method: 'POST', body: bytes, type: 'image/jpeg' }), e)).json();
  assert.match(up.url, /^https:\/\/cw-social\.test\/media\/i-/);
  const res = await worker.fetch(req(new URL(up.url).pathname, { token: '' }), e);
  assert.equal(res.status, 200);
  assert.equal(res.headers.get('content-type'), 'image/jpeg');
});

test('troca do segredo faz o Worker usar o token novo', async () => {
  const e = env();
  const ig = fakeInstagram();
  await getToken(e, ig.fetchImpl);
  const failing = async () => new Response('{}', { status: 400 });
  e.IG_ACCESS_TOKEN = 'outro-token';
  assert.equal(await getToken(e, failing), 'outro-token');
});

test('checagem da conta guarda o resultado e não repete no mesmo dia', async () => {
  const e = env();
  const ig = fakeInstagram();
  const h = await checkHealth(e, { fetchImpl: ig.fetchImpl });
  assert.equal(h.ok, true);
  assert.equal(h.username, 'carloswestfal.dev');
  const calls = ig.calls.length;
  await checkHealth(e, { fetchImpl: ig.fetchImpl });
  assert.equal(ig.calls.length, calls);
  const bad = await checkHealth(env(), { fetchImpl: async () => new Response(JSON.stringify({ error: { message: 'Invalid OAuth access token' } }), { status: 400 }) });
  assert.equal(bad.ok, false);
  assert.match(bad.error, /Invalid OAuth/);
});

test('token colado com espaços e aspas é limpo', async () => {
  const e = env();
  e.IG_ACCESS_TOKEN = '  "tok"\n';
  const failing = async () => new Response('{}', { status: 400 });
  assert.equal(await getToken(e, failing), 'tok');
});

test('token EAA usa graph.facebook.com, o id da conta e não renova', async () => {
  const e = { ...env(), IG_ACCESS_TOKEN: 'EAAteste', IG_USER_ID: '17841409615235967' };
  const ig = fakeInstagram();
  const wrapped = async (url, init) => {
    const u = new URL(url);
    if (u.hostname === 'graph.facebook.com' && u.pathname.endsWith('/17841409615235967') && u.searchParams.get('fields')?.startsWith('id,'))
      return new Response(JSON.stringify({ id: '17841409615235967', username: 'carloswestfal.dev' }));
    return ig.fetchImpl(url, init);
  };
  const h = await checkHealth(e, { fetchImpl: wrapped });
  assert.equal(h.ok, true);
  assert.equal(h.username, 'carloswestfal.dev');
  assert.equal(ig.calls.filter(c => c.path === '/refresh_access_token').length, 0);
  const p = await (await worker.fetch(req('/posts', { method: 'POST', body: post({ status: 'approved' }) }), e)).json();
  const r = await runCycle(e, { now: Date.parse('2026-12-11T00:00:00Z'), fetchImpl: wrapped });
  assert.deepEqual(r.published, [p.id]);
  assert.ok(ig.calls.some(c => c.path === '/v27.0/17841409615235967/media'));
});
