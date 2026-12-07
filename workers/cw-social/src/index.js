/*
 * cw-social — publica posts aprovados no Instagram no horário marcado.
 *
 * Rotas (todas exceto /health e GET /media/* exigem "Authorization: Bearer <ADMIN_TOKEN>"):
 *   GET    /health                 status do Worker
 *   GET    /account                dados da conta do Instagram
 *   GET    /posts                  lista a fila
 *   POST   /posts                  cria um post (draft por padrão)
 *   GET    /posts/:id              detalhes
 *   PATCH  /posts/:id              edita (antes de publicar)
 *   POST   /posts/:id/approve      aprova para publicação
 *   DELETE /posts/:id              remove da fila
 *   POST   /media                  envia JPEG ou MP4 (corpo binário) e devolve a URL pública
 *   GET    /media/:id              serve a mídia (o Instagram baixa daqui)
 *   POST   /run                    roda o ciclo agendado agora
 */

import { createClient, createPostContainer, refreshToken, isFacebookToken } from './instagram.js';
import { createStore, validatePost, newPost, isDue, MAX_ATTEMPTS } from './posts.js';

const REFRESH_WHEN_DAYS_LEFT = 15;
const DAY = 86400000;
const MEDIA_TYPES = { 'image/jpeg': 'i', 'video/mp4': 'v', 'video/quicktime': 'v' };
const MAX_MEDIA_BYTES = 25 * 1024 * 1024; // limite de um valor no KV

const json = (data, status = 200) =>
  new Response(JSON.stringify(data, null, 2), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }
  });

async function isAdmin(request, env) {
  const header = request.headers.get('authorization') || '';
  const given = header.startsWith('Bearer ') ? header.slice(7) : '';
  if (!env.ADMIN_TOKEN || !given) return false;
  const enc = new TextEncoder();
  const [a, b] = await Promise.all([
    crypto.subtle.digest('SHA-256', enc.encode(given)),
    crypto.subtle.digest('SHA-256', enc.encode(env.ADMIN_TOKEN))
  ]);
  return crypto.subtle.timingSafeEqual
    ? crypto.subtle.timingSafeEqual(a, b)
    : Buffer.compare(Buffer.from(a), Buffer.from(b)) === 0;
}

/* ---------- token ---------- */

/* Tira espaços, quebras de linha e aspas que costumam vir junto ao colar o token. */
export const cleanToken = value => (value || '').trim().replace(/^["']|["']$/g, '').trim();

async function fingerprint(value) {
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
  return [...new Uint8Array(hash)].slice(0, 8).map(b => b.toString(16).padStart(2, '0')).join('');
}

export async function getToken(env, fetchImpl = fetch) {
  const secret = cleanToken(env.IG_ACCESS_TOKEN);
  if (!secret) throw new Error('IG_ACCESS_TOKEN não configurado');
  // Se o segredo foi trocado no painel, recomeça a partir do token novo.
  const source = await fingerprint(secret);
  let state = await env.SOCIAL.get('state:token', 'json');
  if (!state || state.source !== source) {
    state = { token: secret, expiresAt: null, lastAttempt: 0, source };
  }
  const now = Date.now();
  // Token de usuário do sistema da Meta não expira e não tem renovação.
  if (isFacebookToken(state.token)) return state.token;
  const needsRefresh = !state.expiresAt || state.expiresAt - now < REFRESH_WHEN_DAYS_LEFT * DAY;
  if (needsRefresh && now - (state.lastAttempt || 0) > DAY) {
    state.lastAttempt = now;
    try {
      const fresh = await refreshToken(state.token, fetchImpl);
      state = { ...fresh, lastAttempt: now, source };
      console.log('token renovado, vence em', new Date(state.expiresAt).toISOString());
    } catch (err) {
      console.warn(err.message);
    }
    await env.SOCIAL.put('state:token', JSON.stringify(state));
  }
  return state.token;
}

async function getIgId(env, client) {
  let id = await env.SOCIAL.get('state:ig_user_id');
  if (!id) {
    id = String((await client.me()).user_id);
    await env.SOCIAL.put('state:ig_user_id', id);
  }
  return id;
}

/* ---------- checagem da conta (uma vez por dia, guardada em state:health) ---------- */

export async function checkHealth(env, { now = Date.now(), fetchImpl = fetch } = {}) {
  const last = await env.SOCIAL.get('state:health', 'json');
  if (last?.ok && now - Date.parse(last.checked_at) < DAY) return last;
  let health;
  try {
    const client = createClient({ token: await getToken(env, fetchImpl), version: env.GRAPH_VERSION, igUserId: env.IG_USER_ID, fetchImpl });
    const me = await client.me();
    await env.SOCIAL.put('state:ig_user_id', String(me.user_id));
    const token = await env.SOCIAL.get('state:token', 'json');
    health = {
      ok: true, username: me.username, account_type: me.account_type,
      followers: me.followers_count, media: me.media_count,
      token_expires_at: token?.expiresAt ? new Date(token.expiresAt).toISOString() : null
    };
  } catch (err) {
    const t = cleanToken(env.IG_ACCESS_TOKEN);
    // Só o início e o tamanho: mostram o tipo do token sem revelar o valor.
    health = {
      ok: false, error: err.message,
      token_hint: { starts_with: t.slice(0, 4), length: t.length, had_extra_chars: t !== (env.IG_ACCESS_TOKEN || '') }
    };
  }
  health.checked_at = new Date(now).toISOString();
  await env.SOCIAL.put('state:health', JSON.stringify(health));
  return health;
}

/* ---------- ciclo agendado ---------- */

export async function runCycle(env, { now = Date.now(), fetchImpl = fetch } = {}) {
  const store = createStore(env.SOCIAL);
  const due = (await store.list()).filter(p => isDue(p, now));
  const report = { checked: due.length, published: [], waiting: [], failed: [] };
  if (!due.length) return report;

  const client = createClient({
    token: await getToken(env, fetchImpl),
    version: env.GRAPH_VERSION, igUserId: env.IG_USER_ID,
    fetchImpl
  });
  const igId = await getIgId(env, client);

  for (const post of due) {
    try {
      if (!post.container_id) {
        post.container_id = await createPostContainer(client, igId, post);
        post.status = 'processing';
        await store.put(post);
      }
      const { status_code } = await client.containerStatus(post.container_id);
      if (status_code === 'IN_PROGRESS') {
        report.waiting.push(post.id); // o Instagram ainda está processando o vídeo; tenta no próximo ciclo
        continue;
      }
      if (status_code === 'ERROR' || status_code === 'EXPIRED') {
        throw new Error(`container ${status_code}`);
      }
      const { id: mediaId } = await client.publish(igId, post.container_id);
      post.status = 'published';
      post.ig_media_id = mediaId;
      post.published_at = new Date().toISOString();
      post.permalink = (await client.permalink(mediaId).catch(() => ({}))).permalink;
      post.error = undefined;
      await store.put(post);
      report.published.push(post.id);
    } catch (err) {
      post.attempts = (post.attempts || 0) + 1;
      post.error = err.message;
      if (/container (ERROR|EXPIRED)/.test(err.message)) post.container_id = undefined;
      if (post.attempts >= MAX_ATTEMPTS) post.status = 'failed';
      await store.put(post);
      report.failed.push({ id: post.id, error: err.message });
      console.error('falha ao publicar', post.id, err.message);
    }
  }
  return report;
}

/* ---------- HTTP ---------- */

async function handle(request, env, ctx) {
  const url = new URL(request.url);
  const parts = url.pathname.split('/').filter(Boolean);
  const method = request.method;

  if (method === 'GET' && url.pathname === '/health') return json({ ok: true });

  if (method === 'GET' && parts[0] === 'media' && parts[1]) {
    const { value, metadata } = await env.SOCIAL.getWithMetadata(`media:${parts[1]}`, 'arrayBuffer');
    if (!value) return json({ error: 'não encontrado' }, 404);
    return new Response(value, {
      headers: { 'content-type': metadata?.contentType || 'application/octet-stream', 'cache-control': 'public, max-age=86400' }
    });
  }

  if (!(await isAdmin(request, env))) return json({ error: 'não autorizado' }, 401);
  const store = createStore(env.SOCIAL);

  if (url.pathname === '/account' && method === 'GET') {
    const client = createClient({ token: await getToken(env), version: env.GRAPH_VERSION, igUserId: env.IG_USER_ID });
    return json(await client.me());
  }

  if (url.pathname === '/run' && method === 'POST') return json(await runCycle(env));

  if (url.pathname === '/media' && method === 'POST') {
    const type = (request.headers.get('content-type') || '').split(';')[0].trim();
    if (!MEDIA_TYPES[type]) return json({ error: 'envie image/jpeg ou video/mp4 (o Instagram só aceita JPEG para fotos)' }, 415);
    const body = await request.arrayBuffer();
    if (!body.byteLength) return json({ error: 'corpo vazio' }, 400);
    if (body.byteLength > MAX_MEDIA_BYTES) return json({ error: 'arquivo maior que 25 MB' }, 413);
    const id = `${MEDIA_TYPES[type]}-${crypto.randomUUID()}`;
    await env.SOCIAL.put(`media:${id}`, body, { metadata: { contentType: type } });
    return json({ id, url: `${url.origin}/media/${id}` }, 201);
  }

  if (parts[0] !== 'posts') return json({ error: 'rota não encontrada' }, 404);

  if (parts.length === 1) {
    if (method === 'GET') return json(await store.list());
    if (method === 'POST') {
      const { errors, value } = validatePost(await request.json().catch(() => ({})));
      if (errors.length) return json({ errors }, 400);
      return json(await store.put(newPost(value)), 201);
    }
  }

  const post = await store.get(parts[1]);
  if (!post) return json({ error: 'post não encontrado' }, 404);
  const locked = ['processing', 'published'].includes(post.status);

  if (parts.length === 2) {
    if (method === 'GET') return json(post);
    if (method === 'DELETE') {
      if (post.status === 'processing') return json({ error: 'post em processamento' }, 409);
      await store.delete(post.id);
      return json({ deleted: post.id });
    }
    if (method === 'PATCH') {
      if (locked) return json({ error: 'post já enviado ao Instagram' }, 409);
      const input = await request.json().catch(() => ({}));
      const { errors, value } = validatePost({ type: post.type, ...input }, { partial: true });
      if (errors.length) return json({ errors }, 400);
      Object.assign(post, value, { status: value.status || 'draft', attempts: 0, error: undefined });
      return json(await store.put(post));
    }
  }

  if (parts[2] === 'approve' && method === 'POST') {
    if (locked) return json({ error: 'post já enviado ao Instagram' }, 409);
    Object.assign(post, { status: 'approved', attempts: 0, error: undefined });
    return json(await store.put(post));
  }

  return json({ error: 'rota não encontrada' }, 404);
}

export default {
  async fetch(request, env, ctx) {
    try {
      return await handle(request, env, ctx);
    } catch (err) {
      console.error(err);
      return json({ error: err.message }, 500);
    }
  },
  async scheduled(event, env, ctx) {
    ctx.waitUntil((async () => {
      console.log('conta', JSON.stringify(await checkHealth(env)));
      console.log('ciclo', JSON.stringify(await runCycle(env)));
    })());
  }
};
