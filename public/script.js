/* Carlos Westfal — interações sem dependências */

const root = document.documentElement;
const themeToggle = document.querySelector('#theme-toggle');
const themeIcon = document.querySelector('#theme-icon');

/* TEMA */
function setTheme(theme) {
  const isDark = theme === 'dark';
  const en = root.lang === 'en';
  root.dataset.theme = isDark ? 'dark' : 'light';
  themeIcon.textContent = isDark ? '☀' : '☾';
  themeToggle.setAttribute('aria-label', isDark
    ? (en ? 'Switch to light theme' : 'Ativar tema claro')
    : (en ? 'Switch to dark theme' : 'Ativar tema escuro'));
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', isDark ? '#0b0f14' : '#ffffff');
}

setTheme(root.dataset.theme);
themeToggle.addEventListener('click', () => {
  const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
  setTheme(next);
  try { localStorage.setItem('cw-theme', next); } catch (_) { /* O site funciona mesmo sem armazenamento */ }
});

/* ABA ATIVA conforme a seção visível */
const tabs = document.querySelectorAll('.repo-tabs a');
const sections = [...tabs].map(tab => document.querySelector(tab.getAttribute('href'))).filter(Boolean);

function markTab(id) {
  tabs.forEach(tab => {
    const active = tab.getAttribute('href') === `#${id}`;
    tab.classList.toggle('is-active', active);
    if (active) tab.setAttribute('aria-current', 'location');
    else tab.removeAttribute('aria-current');
  });
}

function updateActiveTab() {
  const offset = 140;
  let current = 'readme';
  sections.forEach(section => {
    if (section.id !== 'readme' && section.getBoundingClientRect().top - offset <= 0) current = section.id;
  });
  // No fim da página a última seção fica ativa, mesmo que seja curta.
  if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) {
    current = sections[sections.length - 1].id;
  }
  markTab(current);
}

let ticking = false;
window.addEventListener('scroll', () => {
  if (ticking) return;
  ticking = true;
  requestAnimationFrame(() => { updateActiveTab(); ticking = false; });
}, { passive: true });
updateActiveTab();

/* ÚLTIMO COMMIT — busca na API pública do GitHub; se falhar, mantém o link para o histórico */
const commitMessage = document.querySelector('#commit-message');
const commitSha = document.querySelector('#commit-sha');
const commitDate = document.querySelector('#commit-date');
let lastCommit = null;

function relativeDate(date) {
  const en = root.lang === 'en';
  const rtf = new Intl.RelativeTimeFormat(en ? 'en' : 'pt-BR', { numeric: 'auto' });
  const seconds = (date.getTime() - Date.now()) / 1000;
  const units = [['year', 31536000], ['month', 2592000], ['week', 604800], ['day', 86400], ['hour', 3600], ['minute', 60]];
  for (const [unit, size] of units) {
    if (Math.abs(seconds) >= size) return rtf.format(Math.round(seconds / size), unit);
  }
  return en ? 'just now' : 'agora mesmo';
}

function renderCommit() {
  if (!lastCommit) return;
  commitMessage.textContent = lastCommit.message;
  commitMessage.href = lastCommit.url;
  commitSha.textContent = lastCommit.sha;
  commitDate.dateTime = lastCommit.date.toISOString();
  commitDate.textContent = relativeDate(lastCommit.date);
}

fetch('https://api.github.com/repos/carloswestfal/portfolio-dev/commits?per_page=1', {
  headers: { Accept: 'application/vnd.github+json' }
})
  .then(response => (response.ok ? response.json() : Promise.reject(response.status)))
  .then(([commit]) => {
    if (!commit) return;
    lastCommit = {
      message: commit.commit.message.split('\n')[0],
      sha: commit.sha.slice(0, 7),
      url: commit.html_url,
      date: new Date(commit.commit.author.date)
    };
    // O texto deixa de ser traduzível: passa a ser o commit real.
    commitMessage.removeAttribute('data-i18n');
    renderCommit();
  })
  .catch(() => { /* sem rede ou limite da API: o link para o histórico continua visível */ });

/* ANO NO RODAPÉ */
function updateYear() {
  const year = document.querySelector('#year');
  if (year) year.textContent = String(new Date().getFullYear());
}
updateYear();

/* PORTUGUÊS / INGLÊS
   As versões PT-BR originais estão no HTML.
   As traduções estáticas em EN ficam neste dicionário — sem API externa.
*/
const enTranslations = {
  "skip": "Skip to content",
  "brand-aria": "Carlos Westfal, home",
  "badge-public": "Public",
  "theme-tooltip": "Change theme",
  "tabs-aria": "Sections",
  "tab-readme": "README",
  "tab-about": "About",
  "tab-stack": "Stack",
  "tab-projects": "Projects",
  "tab-contact": "Contact",
  "branch-meta": "<strong>2</strong> projects · <strong>1</strong> in production",
  "code-button": "Code",
  "commit-fallback": "View commit history",
  "file-readme": "introduction",
  "file-about": "who I am and what I do",
  "file-stack": "technologies I use",
  "file-projects": "what I’m building",
  "file-contact": "how to reach me",
  "hero-tagline": "Back-end developer · technical support · web",
  "shield-status": "open to projects",
  "hero-lead": "Hi, I’m <strong>Carlos Westfal</strong>. I work in technical support and back-end development, combining logic, organization and creativity to solve real-world problems.",
  "terminal-label": "Illustrative terminal showing my profile and technologies",
  "terminal-status": "On branch <span class=\"t-green\">main</span> — open to new projects",
  "about-title": "About",
  "about-one": "I have a technical degree in Systems Development and professional experience in technical support and back-end development. My day-to-day work involves investigating issues, working with data and improving solutions.",
  "about-two": "I also build my own web projects, with a focus on clean organization, accessibility and performance.",
  "about-item-one": "<code>support</code> investigating and solving problems",
  "about-item-two": "<code>back-end</code> PHP, PostgreSQL and data",
  "about-item-three": "<code>web</code> fast, accessible and responsive pages",
  "projects-title": "Projects",
  "project-one-status": "Live",
  "project-one-desc": "This portfolio: light/dark theme, PT/EN, responsive and automatically deployed on Cloudflare.",
  "project-one-view": "view site ↗",
  "project-two-status": "Planning",
  "project-two-desc": "Web pages for small businesses, designed to showcase their services clearly, quickly and professionally.",
  "project-two-future": "coming soon",
  "contact-title": "Contact",
  "contact-desc": "I’m open to discussing landing pages and web projects for small businesses. Shall we build something together?",
  "contact-comment": "# the fastest way to reach me",
  "contact-email-cta": "Send an email ↗",
  "contact-github-cta": "View my GitHub ↗",
  "aside-title": "About",
  "aside-desc": "Back-end and web developer. Real projects, clean code and digital solutions.",
  "aside-status": "Open to new projects",
  "aside-languages": "Languages",
  "footer-copy": "© <span id=\"year\">2026</span> Carlos Westfal · built with HTML, CSS & JS · deployed on Cloudflare",
  "footer-back": "back to top ↑",
  "language-group": "Site language"
};

const translatables = document.querySelectorAll('[data-i18n]');
const accessibleTranslatables = document.querySelectorAll('[data-i18n-aria]');
const titleTranslatables = document.querySelectorAll('[data-i18n-title]');
const originalHtml = new Map();
const originalAria = new Map();
const originalTitles = new Map();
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

  translatables.forEach(el => {
    // O commit real, quando carregado, não é traduzido.
    if (!el.hasAttribute('data-i18n')) return;
    // Só HTML escrito neste próprio script é inserido aqui.
    el.innerHTML = isEnglish ? enTranslations[el.dataset.i18n] : originalHtml.get(el);
  });
  accessibleTranslatables.forEach(el => {
    el.setAttribute('aria-label', isEnglish ? enTranslations[el.dataset.i18nAria] : originalAria.get(el));
  });
  titleTranslatables.forEach(el => {
    el.setAttribute('title', isEnglish ? enTranslations[el.dataset.i18nTitle] : originalTitles.get(el));
  });

  languageButtons.forEach(button => {
    const active = button.dataset.lang === nextLanguage;
    button.setAttribute('aria-pressed', String(active));
    button.classList.toggle('is-active', active);
  });

  document.title = isEnglish ? 'Carlos Westfal — Back-end & Web Developer' : defaultMeta.title;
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

  setTheme(root.dataset.theme);
  renderCommit();
  updateYear();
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
