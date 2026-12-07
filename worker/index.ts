// Recebe o "deixar recado" do portfólio e avisa o Carlos no Telegram.
// Segredos (wrangler secret put): TELEGRAM_TOKEN, TELEGRAM_CHAT.

interface Env {
  ASSETS: { fetch(req: Request): Promise<Response> };
  LIMITE: { limit(o: { key: string }): Promise<{ success: boolean }> };
  TELEGRAM_TOKEN: string;
  TELEGRAM_CHAT: string;
}

const ORIGENS = ["https://carloswestfal.dev", "https://www.carloswestfal.dev"];

const json = (dados: unknown, status = 200) =>
  new Response(JSON.stringify(dados), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });

const limpa = (v: unknown, max: number) =>
  typeof v === "string" ? v.replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, "").trim().slice(0, max) : "";

async function recado(req: Request, env: Env): Promise<Response> {
  const origem = req.headers.get("origin") || "";
  const local = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origem);
  if (!ORIGENS.includes(origem) && !local) return json({ erro: "origem" }, 403);

  const ip = req.headers.get("cf-connecting-ip") || "local";
  const { success } = await env.LIMITE.limit({ key: ip });
  if (!success) return json({ erro: "muitos" }, 429);

  let d: Record<string, unknown>;
  try {
    d = await req.json();
  } catch {
    return json({ erro: "formato" }, 400);
  }
  // Campo-isca: gente não vê, robô preenche. Finge sucesso.
  if (limpa(d.site, 200)) return json({ ok: true });

  const nome = limpa(d.nome, 80);
  const contato = limpa(d.contato, 120);
  const mensagem = limpa(d.mensagem, 1000);
  if (!nome || !contato || mensagem.length < 2) return json({ erro: "faltando" }, 400);

  const texto =
    "📩 Novo recado no portfólio\n\n" +
    `👤 ${nome}\n📞 ${contato}\n\n💬 ${mensagem}\n\n` +
    `🌐 ${d.idioma === "en" ? "inglês" : "português"} · ${req.headers.get("cf-ipcountry") || "?"}`;

  const r = await fetch(`https://api.telegram.org/bot${env.TELEGRAM_TOKEN}/sendMessage`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ chat_id: env.TELEGRAM_CHAT, text: texto, disable_web_page_preview: true }),
  });
  if (!r.ok) return json({ erro: "envio" }, 502);
  return json({ ok: true });
}

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const url = new URL(req.url);
    if (url.pathname === "/api/recado") {
      if (req.method !== "POST") return json({ erro: "metodo" }, 405);
      return recado(req, env);
    }
    if (url.pathname.startsWith("/api/")) return json({ erro: "nao encontrado" }, 404);
    return env.ASSETS.fetch(req);
  },
};
