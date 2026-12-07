/* Fila de posts guardada no KV. Cada post fica em post:<id>. */

export const STATUSES = ['draft', 'approved', 'processing', 'published', 'failed'];
const TYPES = { image: [1, 1], reel: [1, 1], carousel: [2, 10] };
const MAX_CAPTION = 2200;
const MAX_HASHTAGS = 30;
const MAX_ATTEMPTS = 3;

export function validatePost(input, { partial = false } = {}) {
  const errors = [];
  const out = {};

  if (!partial || 'type' in input) {
    if (!TYPES[input.type]) errors.push('type deve ser image, carousel ou reel');
    else out.type = input.type;
  }
  if (!partial || 'caption' in input) {
    const caption = typeof input.caption === 'string' ? input.caption : '';
    if (caption.length > MAX_CAPTION) errors.push(`caption passa de ${MAX_CAPTION} caracteres`);
    if ((caption.match(/#[\p{L}\p{N}_]+/gu) || []).length > MAX_HASHTAGS) errors.push(`mais de ${MAX_HASHTAGS} hashtags`);
    out.caption = caption;
  }
  if (!partial || 'media' in input) {
    const media = Array.isArray(input.media) ? input.media : [];
    if (!media.every(u => typeof u === 'string' && /^https:\/\//.test(u))) errors.push('media deve ser uma lista de URLs https');
    const type = out.type || input.type;
    if (TYPES[type]) {
      const [min, max] = TYPES[type];
      if (media.length < min || media.length > max) errors.push(`${type} aceita de ${min} a ${max} arquivo(s)`);
    }
    out.media = media;
  }
  if (!partial || 'scheduled_at' in input) {
    const when = Date.parse(input.scheduled_at);
    if (Number.isNaN(when)) errors.push('scheduled_at deve ser uma data ISO, ex.: 2026-12-10T12:00:00-03:00');
    else out.scheduled_at = new Date(when).toISOString();
  }
  if ('status' in input) {
    if (!['draft', 'approved'].includes(input.status)) errors.push('status inicial deve ser draft ou approved');
    else out.status = input.status;
  }
  return { errors, value: out };
}

export function createStore(kv) {
  const key = id => `post:${id}`;
  return {
    async get(id) {
      return kv.get(key(id), 'json');
    },
    async put(post) {
      post.updated_at = new Date().toISOString();
      await kv.put(key(post.id), JSON.stringify(post));
      return post;
    },
    async delete(id) {
      await kv.delete(key(id));
    },
    async list() {
      const posts = [];
      let cursor;
      do {
        const page = await kv.list({ prefix: 'post:', cursor });
        for (const k of page.keys) {
          const p = await kv.get(k.name, 'json');
          if (p) posts.push(p);
        }
        cursor = page.list_complete ? undefined : page.cursor;
      } while (cursor);
      return posts.sort((a, b) => a.scheduled_at.localeCompare(b.scheduled_at));
    }
  };
}

export function newPost(value) {
  const now = new Date().toISOString();
  return {
    id: crypto.randomUUID(),
    status: 'draft',
    ...value,
    attempts: 0,
    created_at: now,
    updated_at: now
  };
}

export const isDue = (post, now = Date.now()) =>
  (post.status === 'approved' || post.status === 'processing') && Date.parse(post.scheduled_at) <= now;

export { MAX_ATTEMPTS };
