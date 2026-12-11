// Gera os slides dos posts do Instagram (1080x1350, JPEG). Uso: node gerar-slides.cjs (requer Playwright).
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const OUT = path.join(__dirname, 'imagens');
const SHOTS = path.join(__dirname, 'capturas');
const img = f => 'data:image/png;base64,' + fs.readFileSync(path.join(SHOTS, f)).toString('base64');

const css = `
* { box-sizing: border-box; margin: 0; }
body { width: 1080px; height: 1350px; overflow: hidden; background: #0b0f14; color: #e6edf3;
  font-family: Inter, sans-serif; -webkit-font-smoothing: antialiased; }
.slide { position: relative; width: 1080px; height: 1350px; padding: 110px 90px 140px; display: flex; flex-direction: column;
  background:
    radial-gradient(ellipse 70% 45% at 85% 8%, rgba(90,166,255,.16), transparent 70%),
    radial-gradient(ellipse 60% 40% at 5% 100%, rgba(63,185,80,.10), transparent 70%),
    linear-gradient(#0b0f14, #0b0f14); }
.slide::before { content: ""; position: absolute; inset: 0; pointer-events: none;
  background-image: linear-gradient(rgba(255,255,255,.035) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.035) 1px, transparent 1px);
  background-size: 54px 54px; mask-image: linear-gradient(180deg, #000 0%, transparent 85%); }
.top { position: absolute; top: 44px; left: 90px; right: 90px; display: flex; justify-content: space-between; align-items: center;
  font: 500 26px "JetBrains Mono", monospace; color: #8d98a5; }
.top b { color: #5aa6ff; font-weight: 700; }
.bottom { position: absolute; bottom: 48px; left: 90px; right: 90px; display: flex; justify-content: space-between; align-items: center;
  font: 500 26px "JetBrains Mono", monospace; color: #8d98a5; }
.bottom .next { color: #e6edf3; }
.brand { display: inline-flex; align-items: center; gap: 14px; }
.logo { width: 52px; height: 52px; border-radius: 50%; border: 2px solid #262e38; display: flex; align-items: center; justify-content: center;
  font: 700 20px "JetBrains Mono", monospace; color: #e6edf3; }
.logo i { color: #5aa6ff; font-style: normal; }
.content { position: relative; flex: 1; display: flex; flex-direction: column; justify-content: center; gap: 40px; }
.kicker { font: 600 30px "JetBrains Mono", monospace; color: #3fb950; letter-spacing: .02em; }
h1 { font: 800 96px/1.04 Inter, sans-serif; letter-spacing: -.035em; }
h2 { font: 800 74px/1.08 Inter, sans-serif; letter-spacing: -.03em; }
.accent { color: #5aa6ff; }
.green { color: #3fb950; }
p.lead { font: 400 40px/1.45 Inter, sans-serif; color: #b6c0cc; }
p.lead strong { color: #e6edf3; font-weight: 700; }
.num { font: 700 150px/1 "JetBrains Mono", monospace; color: transparent; -webkit-text-stroke: 2px #5aa6ff; }
.term { border: 2px solid #262e38; border-radius: 22px; background: #070a0e; overflow: hidden; box-shadow: 0 30px 80px rgba(0,0,0,.45); }
.term-bar { display: flex; align-items: center; gap: 22px; padding: 20px 28px; border-bottom: 2px solid #1d242d;
  font: 500 24px "JetBrains Mono", monospace; color: #8d98a5; }
.dots { display: inline-flex; gap: 10px; } .dots i { width: 18px; height: 18px; border-radius: 50%; background: #ff5f57; }
.dots i:nth-child(2) { background: #febc2e; } .dots i:nth-child(3) { background: #28c840; }
.small .term pre { font-size: 29px; }
.term pre { padding: 34px 36px; font: 500 34px/1.7 "JetBrains Mono", monospace; color: #d6dee8; white-space: pre-wrap; }
.p { color: #3fb950; font-weight: 700; } .m { color: #6e7a87; } .b { color: #79c0ff; } .s { color: #a5d6ff; } .k { color: #7ee0ff; } .y { color: #e3b341; }
.cursor { display: inline-block; width: 18px; height: 38px; vertical-align: -6px; background: #d6dee8; }
.tags { display: flex; flex-wrap: wrap; gap: 16px; }
.tags span { padding: 10px 26px; border-radius: 999px; font: 600 30px "JetBrains Mono", monospace; color: #5aa6ff; background: rgba(90,166,255,.12); }
.list { display: flex; flex-direction: column; gap: 26px; font: 400 38px/1.4 Inter, sans-serif; color: #b6c0cc; }
.list div { display: flex; gap: 22px; } .list b { font: 700 34px "JetBrains Mono", monospace; color: #3fb950; padding-top: 4px; }
.shot { border: 2px solid #262e38; border-radius: 22px; overflow: hidden; background: #070a0e; box-shadow: 0 30px 80px rgba(0,0,0,.45); }
.shot .term-bar span.url { flex: 1; text-align: center; padding: 8px 0; margin-right: 80px; border-radius: 10px; background: #11161d; }
.shot img { display: block; width: 100%; }
.label { display: inline-block; align-self: flex-start; padding: 10px 24px; border-radius: 10px; font: 700 30px "JetBrains Mono", monospace; }
.label.old { color: #f85149; background: rgba(248,81,73,.12); } .label.new { color: #3fb950; background: rgba(63,185,80,.12); }
.cta { display: inline-flex; align-self: flex-start; align-items: center; gap: 18px; padding: 26px 42px; border-radius: 18px;
  background: #238636; color: #fff; font: 700 40px Inter, sans-serif; }
.swatch { display: flex; align-items: center; gap: 28px; font: 700 44px "JetBrains Mono", monospace; color: #e6edf3; }
.swatch i { width: 140px; height: 140px; border-radius: 28px; background: #663399; box-shadow: 0 20px 60px rgba(102,51,153,.5); }
.code-name { font: 700 46px "JetBrains Mono", monospace; color: #7ee0ff; word-break: break-all; }
.note { font: 500 30px/1.5 "JetBrains Mono", monospace; color: #8d98a5; }
`;

const frame = (post, i, n, body, { last = false } = {}) => `<!doctype html><html><head><meta charset="utf-8"><style>${css}</style></head><body>
<div class="slide">
  <div class="top"><span>~/<b>${post}</b></span><span>${String(i).padStart(2, '0')} / ${String(n).padStart(2, '0')}</span></div>
  <div class="content">${body}</div>
  <div class="bottom"><span class="brand"><span class="logo">cw<i>.</i></span>@carloswestfal.dev</span>
  <span class="next">${last ? 'link na bio ↗' : n > 1 ? 'arrasta →' : ''}</span></div>
</div></body></html>`;

const term = (title, lines) => `<div class="term"><div class="term-bar"><span class="dots"><i></i><i></i><i></i></span>${title}</div><pre>${lines}</pre></div>`;

const posts = {
  '01-curiosidade-primeiro-bug': [
    `<div class="kicker">// curiosidade dev</div>
     <h1>O primeiro <span class="accent">bug</span><br>era um inseto<br>de verdade.</h1>
     <p class="lead">Literalmente.</p>`,
    `<div class="kicker">// 9 de setembro de 1947</div>
     ${term('logbook — Harvard Mark II', `<span class="y">15:45</span>  Relay #70, Panel F\n       (moth) in relay.\n\n<span class="m">First actual case of\nbug being found.</span>`)}
     <p class="lead">A equipe do computador <strong>Harvard Mark II</strong> achou uma <strong>mariposa presa num relé</strong> da máquina.</p>`,
    `<h2>Colaram a mariposa<br>no <span class="accent">caderno</span>.</h2>
     <p class="lead">A página com o inseto e a anotação está hoje no <strong>Museu Nacional de História Americana</strong> (Smithsonian), nos EUA.</p>`,
    `<div class="kicker">// plot twist</div>
     <h2>Mas a palavra<br><span class="green">já existia</span>.</h2>
     <p class="lead">Engenheiros chamavam defeitos de "bug" desde o século XIX — Thomas Edison já usava o termo. A graça da anotação era essa: <strong>um bug de verdade</strong>.</p>
     <div class="tags"><span>#curiosidadedev</span></div>`
  ],
  '02-dica-landing-pages': [
    `<div class="kicker">// pequenos negócios</div>
     <h1>O que uma<br><span class="accent">landing page</span><br>precisa ter.</h1>
     <p class="lead">Não precisa ser complicada.<br>Precisa ser <strong>clara</strong>.</p>`,
    `<div class="num">01</div><h2>Em 5 segundos:<br><span class="accent">o que você faz</span><br>e para quem.</h2>
     <p class="lead">Se a pessoa precisa rolar para entender, você já perdeu ela.</p>`,
    `<div class="num">02</div><h2>Um botão<br><span class="green">principal</span>.</h2>
     <p class="lead">WhatsApp, orçamento ou agendar. Um caminho claro, não cinco.</p>`,
    `<div class="num">03</div><h2>Prova<br><span class="accent">de verdade</span>.</h2>
     <p class="lead">Fotos reais, depoimentos de clientes e endereço. Confiança vende.</p>`,
    `<div class="num">04</div><h2>Rápida<br><span class="accent">no celular</span>.</h2>
     <p class="lead">A maior parte dos acessos vem do celular. Cada segundo de espera custa clientes.</p>`,
    `<div class="kicker">$ git status</div>
     <h2>Resumindo<br>o <span class="green">checklist</span>.</h2>
     <p class="lead">✓ O que você faz, em 5 segundos<br>✓ Um botão principal<br>✓ Prova de verdade<br>✓ Rápida no celular</p>
     <p class="lead">📌 Salva pra quando for<br>montar a sua.</p>`
  ],
  '03-curiosidade-javascript-10-dias': [
    `<div class="kicker">// curiosidade dev</div>
     <h1>JavaScript foi<br>criado em<br><span class="accent">10 dias</span>.</h1>
     <p class="lead">E hoje roda em praticamente<br>todo site da internet.</p>`,
    `<div class="kicker">// maio de 1995</div>
     <h2>Brendan Eich,<br>na <span class="accent">Netscape</span>.</h2>
     <p class="lead">A empresa queria uma linguagem simples para deixar as páginas <strong>interativas</strong> — e queria rápido.</p>`,
    `<div class="kicker">$ git log --oneline</div>
     ${term('nomes.txt', `<span class="m">#1</span> Mocha\n<span class="m">#2</span> LiveScript\n<span class="m">#3</span> <span class="y">JavaScript</span>`)}
     <h2>Três nomes<br>no mesmo ano.</h2>`,
    `<h2>Não tem nada a ver<br>com <span class="accent">Java</span>.</h2>
     <p class="lead">O nome foi <strong>marketing</strong>: Java era a linguagem da moda, e a Netscape tinha parceria com a Sun, criadora do Java.</p>`,
    `<div class="kicker">// herança da pressa</div>
     ${term('console', `<span class="p">&gt;</span> typeof null\n<span class="s">'object'</span>`)}
     <p class="lead"><strong>null</strong> não é objeto. É um bug de 1995 que <strong>não dá mais para corrigir</strong> sem quebrar a web.</p>
     <div class="tags"><span>#curiosidadedev</span></div>`
  ],
  '04-dica-cabecalhos-seguranca': [
    `<div class="kicker">// segurança web</div>
     <h1><span class="accent">5 cabeçalhos</span><br>HTTP que deixam<br>seu site mais<br>seguro.</h1>
     <p class="lead">Custam zero. O meu site<br>não tinha nenhum. 🔒</p>`,
    `<div class="num">01</div><div class="code-name">Content-Security-Policy</div>
     <p class="lead">Define <strong>de onde scripts, estilos e imagens podem vir</strong>. Se alguém injetar código no seu site, o navegador bloqueia.</p>`,
    `<div class="num">02</div><div class="code-name">Strict-Transport-Security</div>
     <p class="lead">Obriga o navegador a usar <strong>sempre HTTPS</strong>, mesmo que alguém digite http://.</p>`,
    `<div class="num">03</div><div class="code-name">X-Frame-Options: DENY</div>
     <p class="lead">Impede que seu site seja <strong>embutido em outra página</strong> para enganar cliques (clickjacking).</p>`,
    `<div class="num">04 · 05</div><div class="code-name">X-Content-Type-Options<br>Referrer-Policy</div>
     <p class="lead"><strong>nosniff</strong> evita que o navegador "adivinhe" o tipo de arquivo. <strong>Referrer-Policy</strong> controla o que vaza na URL para outros sites.</p>`,
    `<div class="kicker">// na prática</div>
     <h2>Na Cloudflare é<br>um arquivo só.</h2>
     ${term('public/_headers', `<span class="y">/*</span>\n  <span class="k">Content-Security-Policy</span>: ...\n  <span class="k">Strict-Transport-Security</span>: ...\n  <span class="k">X-Frame-Options</span>: DENY\n  <span class="k">X-Content-Type-Options</span>: nosniff`)}
     <p class="note">salva pra checar no seu projeto ✓</p>`
  ],
  '05-curiosidade-http-418': [
    `<div class="kicker">// curiosidade dev</div>
     <h1><span class="accent">HTTP 418</span>:<br>I'm a teapot.</h1>
     <p class="lead">Sim, existe um código de erro<br>para "sou um bule de chá".</p>`,
    `<div class="kicker">// 1º de abril de 1998</div>
     ${term('HTCPCP/1.0', `<span class="p">BREW</span> /pot-0 HTCPCP/1.0\n\nHTCPCP/1.0 <span class="y">418 I'm a teapot</span>`)}
     <p class="lead">A <strong>RFC 2324</strong> criou, de brincadeira, um protocolo para controlar cafeteiras pela internet.</p>`,
    `<h2>Pediu café<br>para um bule?<br><span class="accent">Erro 418.</span></h2>
     <p class="lead">O servidor se recusa a passar café porque... <strong>ele é um bule</strong>.</p>`,
    `<div class="kicker">// era piada</div>
     <h2>Virou <span class="green">tradição</span>.</h2>
     <p class="lead">Em 2017 tentaram tirar o 418 de bibliotecas populares, e a comunidade reagiu com o <strong>"Save 418"</strong>. Hoje o código é reservado oficialmente.</p>
     <div class="tags"><span>#curiosidadedev</span></div>`
  ],
  '06-curiosidade-rebeccapurple': [
    `<div class="kicker">// curiosidade dev</div>
     <h1>Existe uma cor<br>no CSS com<br><span class="accent">nome de pessoa</span>.</h1>`,
    `<div class="kicker">$ cat estilo.css</div>
     ${term('estilo.css', `<span class="y">.destaque</span> {\n  <span class="k">color</span>: <span class="s">rebeccapurple</span>;\n}`)}
     <div class="swatch"><i></i><span>#663399</span></div>`,
    `<h2>Rebecca Meyer.</h2>
     <p class="lead">Filha de <strong>Eric Meyer</strong>, um dos pioneiros do CSS. Ela faleceu em 2014, no dia em que completava 6 anos.</p>`,
    `<div class="kicker">// a comunidade pediu</div>
     <h2>E a cor entrou<br>na <span class="accent">especificação</span>.</h2>
     <p class="lead">O roxo favorito dela virou <strong>rebeccapurple</strong> no CSS Color Level 4. Funciona em todos os navegadores.</p>
     <div class="tags"><span>#curiosidadedev</span></div>`
  ]
};

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch();
  const page = await b.newPage({ viewport: { width: 1080, height: 1350 } });
  for (const [name, slides] of Object.entries(posts)) {
    if (process.argv[2] && !name.startsWith(process.argv[2])) continue;
    for (let i = 0; i < slides.length; i++) {
      await page.setContent(frame(name.replace(/^\d+-/, ''), i + 1, slides.length, slides[i], { last: i === slides.length - 1 }), { waitUntil: 'load' });
      await page.evaluate(() => document.fonts.ready);
      // Garante que nada passou da área útil do slide.
      const overflow = await page.evaluate(() => {
        const c = document.querySelector('.content');
        return c.scrollHeight > c.clientHeight + 1 ? `${c.scrollHeight}>${c.clientHeight}` : '';
      });
      const file = path.join(OUT, `${name}-${String(i + 1).padStart(2, '0')}.jpg`);
      await page.screenshot({ path: file, type: 'jpeg', quality: 92 });
      console.log(path.basename(file), overflow ? `ESTOURO ${overflow}` : 'ok');
    }
  }
  await b.close();
})();
