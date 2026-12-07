# cw-social

Worker da Cloudflare que publica posts no Instagram no horário marcado.

- **Fila de posts** guardada no Workers KV.
- **Nada é publicado sem aprovação:** todo post nasce como `draft`. Só posts `approved` saem, e só depois do `scheduled_at`.
- **A cada 15 minutos** ele publica o que estiver na hora e **renova o token** do Instagram antes de vencer (ele dura 60 dias).
- Aceita **foto** (JPEG), **carrossel** (2 a 10 fotos/vídeos) e **Reels** (MP4).
- Hospeda as próprias mídias em `/media/<id>`, porque o Instagram baixa as imagens de uma URL pública.

## Configuração (uma vez)

```bash
cd workers/cw-social
npm install
npx wrangler kv namespace create SOCIAL   # copie o id para o wrangler.jsonc
npx wrangler secret put IG_ACCESS_TOKEN   # token gerado no app da Meta
npx wrangler secret put ADMIN_TOKEN       # uma senha longa e aleatória, só sua
npx wrangler deploy
```

O endereço fica `https://cw-social.<sua-conta>.workers.dev`.

## Uso

Todas as rotas, menos `/health` e `GET /media/*`, pedem `Authorization: Bearer <ADMIN_TOKEN>`.

| Rota | O que faz |
|---|---|
| `GET /account` | dados da conta conectada |
| `GET /posts` | lista a fila |
| `POST /posts` | cria um post (rascunho) |
| `PATCH /posts/:id` | edita; volta para rascunho |
| `POST /posts/:id/approve` | aprova para publicar |
| `DELETE /posts/:id` | remove |
| `POST /media` | envia JPEG ou MP4 e devolve a URL |
| `POST /run` | roda o ciclo de publicação agora |

Exemplo de post:

```json
{
  "type": "carousel",
  "caption": "Texto do post #dev",
  "media": ["https://cw-social.../media/i-...", "https://cw-social.../media/i-..."],
  "scheduled_at": "2026-12-10T12:00:00-03:00"
}
```

Status possíveis: `draft` → `approved` → `processing` → `published` (ou `failed` após 3 tentativas, com o motivo em `error`).

## Limites

- Fotos precisam ser **JPEG**; cada arquivo até 25 MB (limite do KV).
- Legenda até 2.200 caracteres e 30 hashtags.
- A API do Instagram **não altera perfil** (bio, foto, nome): isso é feito no app.
- A Meta limita a quantidade de posts por dia via API.

## Testes

```bash
npm test
```
