/* Carlos Westfal — interações sem dependências */

const root = document.documentElement;
const themeToggle = document.querySelector('#theme-toggle');
const themeIcon = document.querySelector('#theme-icon');
const menuToggle = document.querySelector('#menu-toggle');
const siteNav = document.querySelector('#site-nav');
const year = document.querySelector('#year');

function setTheme(theme) {
  const isDark = theme === 'dark';
  root.dataset.theme = isDark ? 'dark' : 'light';
  themeIcon.textContent = isDark ? '☀' : '☾';
  themeToggle.setAttribute('aria-label', isDark ? (root.lang === 'en' ? 'Switch to light theme' : 'Ativar tema claro') : (root.lang === 'en' ? 'Switch to dark theme' : 'Ativar tema escuro'));
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', isDark ? '#080e1a' : '#f6f9ff');
}

setTheme(root.dataset.theme);

themeToggle.addEventListener('click', () => {
  const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
  setTheme(next);
  try { localStorage.setItem('cw-theme', next); } catch (_) { /* O site funciona mesmo sem armazenamento */ }
});

function setMenuOpen(open) {
  siteNav.classList.toggle('is-open', open);
  menuToggle.setAttribute('aria-expanded', String(open));
  menuToggle.setAttribute('aria-label', open ? (root.lang === 'en' ? 'Close menu' : 'Fechar menu') : (root.lang === 'en' ? 'Open menu' : 'Abrir menu'));
}

menuToggle.addEventListener('click', () => setMenuOpen(!siteNav.classList.contains('is-open')));
siteNav.querySelectorAll('a').forEach(link => link.addEventListener('click', () => setMenuOpen(false)));
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && siteNav.classList.contains('is-open')) {
    setMenuOpen(false);
    menuToggle.focus();
  }
});
document.addEventListener('click', event => {
  if (siteNav.classList.contains('is-open') && !siteNav.contains(event.target) && !menuToggle.contains(event.target)) {
    setMenuOpen(false);
  }
});
window.matchMedia('(min-width: 821px)').addEventListener('change', event => {
  if (event.matches) setMenuOpen(false);
});

year.textContent = String(new Date().getFullYear());

/* Reveal discreto. Conteúdo permanece visível se JavaScript ou IntersectionObserver falharem. */
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
if ('IntersectionObserver' in window && !reducedMotion) {
  const elements = document.querySelectorAll('.reveal');
  const observer = new IntersectionObserver((entries, currentObserver) => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-visible');
      currentObserver.unobserve(entry.target);
    });
  }, { rootMargin: '0px 0px -55px 0px', threshold: 0.06 });
  elements.forEach(el => observer.observe(el));
  root.classList.add('reveal-ready');
}


/* PORTUGUÊS / INGLÊS
   As versões PT-BR originais estão no HTML.
   As traduções estáticas em EN ficam neste dicionário — sem API externa.
*/
const enTranslations = {
  "skip": "Skip to content",
  "brand-aria": "Carlos Westfal, home",
  "nav-about": "About",
  "nav-skills": "Tech stack",
  "nav-projects": "Projects",
  "nav-contact": "Contact",
  "header-cta": "Let’s talk <span aria-hidden=\"true\">↗</span>",
  "theme-tooltip": "Change theme",
  "hero-eyebrow": "<span class=\"eyebrow-dot\" aria-hidden=\"true\"></span> BACK-END, WEB & DIGITAL SOLUTIONS",
  "hero-title": "Turning ideas into <span class=\"text-accent\">digital solutions.</span>",
  "hero-lead": "Hi, I’m <strong>Carlos Westfal</strong>. I work in technical support and back-end development, combining logic, organization and creativity to solve real-world problems.",
  "hero-projects": "Explore projects <span aria-hidden=\"true\">↗</span>",
  "hero-github": "My GitHub <span aria-hidden=\"true\">↗</span>",
  "hero-footnote": "<span class=\"line\" aria-hidden=\"true\"></span> Real projects. Code that ships.",
  "terminal-label": "Illustrative terminal showing my profile and technologies",
  "terminal-bottom": "<span class=\"status-light\" aria-hidden=\"true\"></span> Always building something new <span>01 / 03</span>",
  "about-kicker": "01 <span>/</span> ABOUT ME",
  "about-title": "Curious to learn. <span class=\"text-accent\">Driven to build.</span>",
  "about-one": "I have a technical degree in Systems Development and professional experience in technical support and back-end development. My day-to-day work involves investigating issues, working with data and improving solutions.",
  "about-two": "I also build my own web projects, with a focus on clean organization, accessibility and performance.",
  "about-highlight-one": "Hands-on experience",
  "about-highlight-one-detail": "Support, back-end & data",
  "about-highlight-two": "Web projects",
  "about-highlight-two-detail": "Fast, accessible and responsive",
  "skills-kicker": "02 <span>/</span> TECHNOLOGIES",
  "skills-title": "Tools that are part of my journey<span class=\"text-accent\">.</span>",
  "skills-description": "Technologies I use at work and in my projects.",
  "skills-professional": "Development & data",
  "skills-professional-description": "Professional experience & projects",
  "skills-learning": "Web & front-end",
  "skills-learning-description": "Fast, accessible interfaces",
  "projects-kicker": "03 <span>/</span> PROJECTS",
  "projects-title": "Projects, experiments and ideas in progress<span class=\"text-accent\">.</span>",
  "projects-description": "A few projects that reflect how I approach my work.",
  "project-barb-category": "LANDING PAGE",
  "project-barb-status": "<i></i> Live",
  "project-barb-title": "Ofício Barbershop",
  "project-barb-desc": "Barbershop landing page with three-step booking: service, barber and time slot. The confirmation goes straight to WhatsApp.",
  "project-barb-view": "View project ↗",
  "project-barb-code": "Code ↗",
  "project-menu-category": "WEB APP",
  "project-menu-status": "<i></i> Live",
  "project-menu-title": "Digital menu",
  "project-menu-desc": "Mobile-first burger shop menu: search, add-ons, bag, delivery fee by neighborhood and change. The order arrives formatted on the shop's WhatsApp.",
  "project-menu-view": "View project ↗",
  "project-menu-code": "Code ↗",
  "project-marysol-category": "WEBSITE + DASHBOARD",
  "project-marysol-status": "<i></i> In progress",
  "project-marysol-title": "Ótica Mary Sol",
  "project-marysol-desc": "Website for an optical store in Itatiba with a catalog, bag and WhatsApp ordering. Staff log in to a dashboard to add glasses with photo, price and stock, plus the store's team.",
  "project-marysol-view": "View project ↗",
  "project-marysol-note": "Real client · private code",
  "project-ollo-category": "WEBSITE + DASHBOARD",
  "project-ollo-status": "<i></i> In progress",
  "project-ollo-title": "Ótica Ollo",
  "project-ollo-desc": "Same system, different identity: the design follows the physical store in black, gold, yellow and orange. Filterable catalog, WhatsApp ordering and a dashboard for the staff.",
  "project-ollo-view": "View project ↗",
  "project-ollo-note": "Real client · private code",
  "contact-kicker": "04 <span>/</span> CONTACT",
  "contact-title": "Great ideas deserve to <span>come to life.</span>",
  "contact-desc": "I work in software development and I’m open to discussing landing pages and web projects for small businesses. Have a project in mind?",
  "contact-email-cta": "Send an email <span aria-hidden=\"true\">↗</span>",
  "contact-github-cta": "View my GitHub <span aria-hidden=\"true\">↗</span>",
  "contact-email-label": "My email",
  "contact-whats-label": "WhatsApp",
  "zap-status": "online · usually replies fast",
  "zap-oi": "Hi! Great to see you here. Tell me: what do you want to bring to life?",
  "zap-chip-site": "I need a website",
  "zap-chip-sistema": "I need a system",
  "zap-chip-orcamento": "I'd like a quote",
  "zap-chip-oi": "Just saying hi",
  "recado-abrir": "Rather not open WhatsApp? <b>Leave a message here</b>",
  "recado-enviar": "Send message",
  "footer-copy": "© <span id=\"year\">2026</span> Carlos Westfal · Built with code and curiosity.",
  "footer-back": "Back to top ↑",
  "language-group": "Site language",
  "preview-landing": "Design that<br><em>connects.</em>"
};
const originalHtml = new Map();
const originalAria = new Map();
const originalTitles = new Map();
const translatables = document.querySelectorAll('[data-i18n]');
const accessibleTranslatables = document.querySelectorAll('[data-i18n-aria]');
const titleTranslatables = document.querySelectorAll('[data-i18n-title]');
translatables.forEach(el => originalHtml.set(el, el.innerHTML));
accessibleTranslatables.forEach(el => originalAria.set(el, el.getAttribute('aria-label')));
titleTranslatables.forEach(el => originalTitles.set(el, el.getAttribute('title')));

const defaultMeta = {
  title: document.title,
  description: document.querySelector('meta[name="description"]')?.content,
  ogTitle: document.querySelector('meta[property="og:title"]')?.content,
  ogDescription: document.querySelector('meta[property="og:description"]')?.content
};
const languageButtons = document.querySelectorAll('.language-option');

function setLanguage(language) {
  const isEnglish = language === 'en';
  const nextLanguage = isEnglish ? 'en' : 'pt-BR';
  root.lang = nextLanguage;
  root.dataset.language = nextLanguage;

  translatables.forEach(el => {
    const key = el.dataset.i18n;
    // Only HTML authored inside this local script is inserted here.
    el.innerHTML = isEnglish ? enTranslations[key] : originalHtml.get(el);
  });
  accessibleTranslatables.forEach(el => {
    const key = el.dataset.i18nAria;
    el.setAttribute('aria-label', isEnglish ? enTranslations[key] : originalAria.get(el));
  });
  titleTranslatables.forEach(el => {
    const key = el.dataset.i18nTitle;
    el.setAttribute('title', isEnglish ? enTranslations[key] : originalTitles.get(el));
  });

  languageButtons.forEach(button => {
    const active = button.dataset.lang === nextLanguage;
    button.setAttribute('aria-pressed', String(active));
    button.classList.toggle('is-active', active);
  });

  document.title = isEnglish
    ? 'Carlos Westfal — Back-end & Web Developer'
    : defaultMeta.title;
  const desc = document.querySelector('meta[name="description"]');
  const ogTitle = document.querySelector('meta[property="og:title"]');
  const ogDesc = document.querySelector('meta[property="og:description"]');
  const ogLocale = document.querySelector('meta[property="og:locale"]');
  if (desc) desc.content = isEnglish
    ? 'Carlos Westfal — back-end developer and web developer. Projects, technologies and digital solutions.'
    : defaultMeta.description;
  if (ogTitle) ogTitle.content = isEnglish ? document.title : defaultMeta.ogTitle;
  if (ogDesc) ogDesc.content = isEnglish
    ? 'Back-end development, web experiences and projects built with purpose.'
    : defaultMeta.ogDescription;
  if (ogLocale) ogLocale.content = isEnglish ? 'en_US' : 'pt_BR';

  // Labels of the theme and mobile-menu buttons also follow the chosen language.
  setTheme(root.dataset.theme);
  setMenuOpen(siteNav.classList.contains('is-open'));
  // The year span is rebuilt when translating the footer.
  document.querySelector('#year').textContent = String(new Date().getFullYear());
}

languageButtons.forEach(button => {
  button.addEventListener('click', () => {
    setLanguage(button.dataset.lang);
    try { localStorage.setItem('cw-language', root.lang); } catch (_) {}
  });
});

let savedLanguage = 'pt-BR';
try {
  const saved = localStorage.getItem('cw-language');
  if (saved === 'en' || saved === 'pt-BR') savedLanguage = saved;
} catch (_) {}
setLanguage(savedLanguage);

// Contato pelo WhatsApp: mensagens prontas ou texto livre, abrindo a conversa direto com o Carlos.
(() => {
  const NUMERO = '5511933982420';
  const conversa = document.getElementById('zap-conversa');
  const campo = document.getElementById('zap-texto');
  if (!conversa || !campo) return;
  const PRONTAS = {
    pt: {
      site: 'Oi, Carlos! Vi seu portfólio e quero um site para o meu negócio.',
      sistema: 'Oi, Carlos! Vi seu portfólio e quero conversar sobre um sistema.',
      orcamento: 'Oi, Carlos! Vi seu portfólio e queria um orçamento.',
      oi: 'Oi, Carlos! Vi seu portfólio e passei para dar um oi.',
      resposta: 'Abri o WhatsApp para você. É só tocar em enviar!',
      placeholder: 'Ou escreva sua mensagem…',
    },
    en: {
      site: "Hi Carlos! I saw your portfolio and I need a website for my business.",
      sistema: "Hi Carlos! I saw your portfolio and I'd like to talk about a system.",
      orcamento: "Hi Carlos! I saw your portfolio and I'd like a quote.",
      oi: "Hi Carlos! I saw your portfolio and wanted to say hi.",
      resposta: 'WhatsApp is open for you. Just tap send!',
      placeholder: 'Or type your message…',
    },
  };
  const idioma = () => (root.lang === 'en' ? 'en' : 'pt');
  const hora = () => new Date().toLocaleTimeString(idioma() === 'en' ? 'en-US' : 'pt-BR', { hour: '2-digit', minute: '2-digit' });

  function bolha(texto, classe) {
    const p = document.createElement('p');
    p.className = 'zap-msg ' + classe;
    p.textContent = texto;
    const t = document.createElement('time');
    t.textContent = hora();
    p.append(t);
    conversa.append(p);
    conversa.scrollTop = conversa.scrollHeight;
    return p;
  }

  function enviar(texto) {
    texto = texto.trim();
    if (!texto) { campo.focus(); return; }
    window.open('https://wa.me/' + NUMERO + '?text=' + encodeURIComponent(texto), '_blank', 'noopener');
    bolha(texto, 'zap-minha');
    const digitando = document.createElement('p');
    digitando.className = 'zap-digitando';
    digitando.setAttribute('aria-hidden', 'true');
    digitando.append(document.createElement('i'), document.createElement('i'), document.createElement('i'));
    conversa.append(digitando);
    conversa.scrollTop = conversa.scrollHeight;
    setTimeout(() => { digitando.remove(); bolha(PRONTAS[idioma()].resposta, 'zap-dele'); }, 1400);
  }

  document.querySelectorAll('[data-zap]').forEach(b =>
    b.addEventListener('click', () => enviar(PRONTAS[idioma()][b.dataset.zap])));
  document.getElementById('zap-form').addEventListener('submit', e => {
    e.preventDefault();
    enviar(campo.value);
    campo.value = '';
  });
  const placeholder = () => { campo.placeholder = PRONTAS[idioma()].placeholder; };
  new MutationObserver(placeholder).observe(root, { attributes: true, attributeFilter: ['lang'] });
  placeholder();

  // Recado sem abrir o WhatsApp: vai para o servidor, que avisa o Carlos no Telegram.
  const form = document.getElementById('recado-form');
  const abrir = document.getElementById('recado-abrir');
  const ROT = {
    pt: { nome: 'Seu nome', contato: 'WhatsApp ou e-mail para eu te responder', mensagem: 'Sua mensagem',
          ok: 'Recado entregue! Já recebi aqui no celular e te respondo em breve.', muitos: 'Calma aí, muitos recados seguidos. Tenta de novo em um minuto.',
          erro: 'Não consegui entregar agora. Tenta pelo WhatsApp ou e-mail ali embaixo?', enviando: 'Enviando…' },
    en: { nome: 'Your name', contato: 'WhatsApp or e-mail so I can reply', mensagem: 'Your message',
          ok: "Message delivered! It's already on my phone and I'll reply soon.", muitos: 'Too many messages in a row. Try again in a minute.',
          erro: "Couldn't deliver it right now. Try WhatsApp or e-mail below?", enviando: 'Sending…' },
  };
  const campos = { nome: 'recado-nome', contato: 'recado-contato', mensagem: 'recado-mensagem' };
  const rotulos = () => {
    for (const [k, id] of Object.entries(campos)) {
      const el = document.getElementById(id);
      el.placeholder = ROT[idioma()][k];
      el.setAttribute('aria-label', ROT[idioma()][k]);
    }
  };
  new MutationObserver(rotulos).observe(root, { attributes: true, attributeFilter: ['lang'] });
  rotulos();

  abrir.addEventListener('click', () => {
    form.hidden = !form.hidden;
    abrir.setAttribute('aria-expanded', String(!form.hidden));
    if (!form.hidden) document.getElementById('recado-nome').focus();
  });

  form.addEventListener('submit', async e => {
    e.preventDefault();
    const val = id => document.getElementById(id).value.trim();
    const botao = form.querySelector('[type=submit]');
    const textoBotao = botao.innerHTML;
    botao.disabled = true;
    botao.textContent = ROT[idioma()].enviando;
    let chave = 'erro';
    try {
      const r = await fetch('/api/recado', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ nome: val('recado-nome'), contato: val('recado-contato'),
          mensagem: val('recado-mensagem'), site: val('recado-site'), idioma: idioma() }),
      });
      chave = r.ok ? 'ok' : r.status === 429 ? 'muitos' : 'erro';
    } catch (_) {}
    botao.disabled = false;
    botao.innerHTML = textoBotao;
    if (chave === 'ok') {
      bolha(val('recado-mensagem'), 'zap-minha');
      form.reset();
      form.hidden = true;
      abrir.setAttribute('aria-expanded', 'false');
    }
    bolha(ROT[idioma()][chave], 'zap-dele');
  });
})();
