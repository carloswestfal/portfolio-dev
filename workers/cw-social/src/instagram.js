/* Cliente mínimo da API do Instagram (login pelo Instagram), sem dependências. */

const GRAPH = 'https://graph.instagram.com';
const GRAPH_FB = 'https://graph.facebook.com';

/* Tokens do login do Instagram começam com "IG"; os do login da Meta para empresas, com "EAA". */
export const isFacebookToken = token => token.startsWith('EAA');

export class InstagramError extends Error {
  constructor(message, details) {
    super(message);
    this.name = 'InstagramError';
    this.details = details;
  }
}

export function createClient({ token, version, igUserId, fetchImpl = fetch }) {
  const fb = isFacebookToken(token);
  const base = fb ? GRAPH_FB : GRAPH;
  async function call(method, path, params = {}) {
    const url = new URL(`${base}/${version}/${path}`);
    const init = { method, headers: { Authorization: `Bearer ${token}` } };
    if (method === 'GET') {
      for (const [k, v] of Object.entries(params)) url.searchParams.set(k, String(v));
    } else {
      init.body = new URLSearchParams(Object.entries(params).map(([k, v]) => [k, String(v)]));
    }
    const response = await fetchImpl(url, init);
    const data = await response.json().catch(() => ({}));
    if (!response.ok || data.error) {
      const msg = data.error?.message || `HTTP ${response.status}`;
      throw new InstagramError(`Instagram: ${msg}`, data.error);
    }
    return data;
  }

  return {
    me: async () => {
      if (!fb) return call('GET', 'me', { fields: 'user_id,username,account_type,followers_count,media_count' });
      // Com token da Meta, "me" é o usuário do sistema; os dados vêm da conta do Instagram pelo id.
      if (!igUserId) throw new InstagramError('IG_USER_ID não configurado (necessário com token EAA)');
      const r = await call('GET', igUserId, { fields: 'id,username,followers_count,media_count' });
      return { ...r, user_id: r.id, account_type: 'BUSINESS' };
    },
    createContainer: (igId, params) => call('POST', `${igId}/media`, params),
    containerStatus: id => call('GET', id, { fields: 'status_code,status' }),
    publish: (igId, creationId) => call('POST', `${igId}/media_publish`, { creation_id: creationId }),
    permalink: mediaId => call('GET', mediaId, { fields: 'permalink' })
  };
}

/* Renova um token de longa duração (60 dias). Só funciona se o token tiver mais de 24 h. */
export async function refreshToken(token, fetchImpl = fetch) {
  const url = new URL(`${GRAPH}/refresh_access_token`);
  url.searchParams.set('grant_type', 'ig_refresh_token');
  url.searchParams.set('access_token', token);
  const response = await fetchImpl(url);
  const data = await response.json().catch(() => ({}));
  if (!response.ok || !data.access_token) {
    throw new InstagramError(`Falha ao renovar token: ${data.error?.message || response.status}`, data.error);
  }
  return { token: data.access_token, expiresAt: Date.now() + data.expires_in * 1000 };
}

const isVideo = url => /\.(mp4|mov)(\?|$)/i.test(url) || url.includes('/media/v-');

/*
 * Cria o(s) container(s) de mídia de um post e devolve o id do container principal.
 * Vídeos e carrosséis com vídeo precisam ser processados pelo Instagram antes de publicar.
 */
export async function createPostContainer(client, igId, post) {
  if (post.type === 'image') {
    const r = await client.createContainer(igId, { image_url: post.media[0], caption: post.caption });
    return r.id;
  }
  if (post.type === 'reel') {
    const r = await client.createContainer(igId, {
      media_type: 'REELS', video_url: post.media[0], caption: post.caption, share_to_feed: 'true'
    });
    return r.id;
  }
  if (post.type === 'carousel') {
    const children = [];
    for (const url of post.media) {
      const params = isVideo(url)
        ? { media_type: 'VIDEO', video_url: url, is_carousel_item: 'true' }
        : { image_url: url, is_carousel_item: 'true' };
      children.push((await client.createContainer(igId, params)).id);
    }
    const r = await client.createContainer(igId, {
      media_type: 'CAROUSEL', children: children.join(','), caption: post.caption
    });
    return r.id;
  }
  throw new InstagramError(`Tipo de post desconhecido: ${post.type}`);
}
