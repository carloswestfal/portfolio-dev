'use strict';

const SERVICOS = [
  { id: 'corte', nome: 'Corte clássico', desc: 'Tesoura e máquina, lavagem e finalização.', preco: 55, min: 40 },
  { id: 'barba', nome: 'Barba na navalha', desc: 'Toalha quente, óleo e navalha.', preco: 45, min: 30 },
  { id: 'combo', nome: 'Corte + barba', desc: 'O ritual completo, com café.', preco: 90, min: 70 },
  { id: 'degrade', nome: 'Degradê', desc: 'Transição precisa, do zero ao topo.', preco: 60, min: 45 },
  { id: 'sobrancelha', nome: 'Sobrancelha', desc: 'Alinhamento na navalha.', preco: 20, min: 10 },
  { id: 'pigmentacao', nome: 'Pigmentação', desc: 'Preenche falhas da barba ou do cabelo.', preco: 40, min: 30 },
];
const BARBEIROS = ['Rafael', 'Thiago', 'Lucas', 'Sem preferência'];
const HORAS = ['09:00', '10:00', '11:00', '13:30', '14:30', '15:30', '16:30', '17:30', '18:30'];
const DIAS_SEMANA = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];

const real = v => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const $ = s => document.querySelector(s);
const estado = { servico: null, barbeiro: null, dia: null, hora: null };

// Lista de serviços
$('#lista-servicos').innerHTML = SERVICOS.map(s => `
  <div class="servico revelar"><h3>${s.nome}</h3><span class="preco">${real(s.preco)}</span>
  <p>${s.desc}</p><span class="tempo">${s.min} min</span></div>`).join('');

// Próximos dias de funcionamento (terça a sábado)
function proximosDias() {
  const dias = [];
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  while (dias.length < 6) {
    if (d.getDay() >= 2) dias.push(new Date(d));
    d.setDate(d.getDate() + 1);
  }
  return dias;
}

// Ocupação fictícia, mas estável para o mesmo dia e profissional
function ocupado(dia, hora, barbeiro) {
  const chave = `${dia.toDateString()}|${hora}|${barbeiro}`;
  let h = 0;
  for (const c of chave) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h % 3 === 0;
}

function chip(rotulo, sub, ativo, aoClicar, desabilitado = false) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'chip';
  b.setAttribute('aria-pressed', String(ativo));
  b.disabled = desabilitado;
  b.innerHTML = sub ? `${rotulo}<small>${sub}</small>` : rotulo;
  b.addEventListener('click', aoClicar);
  return b;
}

function render() {
  const sv = $('#ag-servico'); sv.replaceChildren();
  SERVICOS.forEach(s => sv.append(chip(s.nome, real(s.preco), estado.servico === s, () => { estado.servico = s; render(); })));

  const bb = $('#ag-barbeiro'); bb.replaceChildren();
  BARBEIROS.forEach(n => bb.append(chip(n, '', estado.barbeiro === n, () => { estado.barbeiro = n; estado.hora = null; render(); })));

  const hoje = new Date(); hoje.setHours(0, 0, 0, 0);
  const dd = $('#ag-dia'); dd.replaceChildren();
  proximosDias().forEach(d => {
    const nome = d.getTime() === hoje.getTime() ? 'hoje' : DIAS_SEMANA[d.getDay()];
    const ativo = estado.dia && estado.dia.getTime() === d.getTime();
    dd.append(chip(nome, `${d.getDate()}/${d.getMonth() + 1}`, ativo, () => { estado.dia = d; estado.hora = null; render(); }));
  });

  const hh = $('#ag-hora'); hh.replaceChildren();
  if (estado.dia) {
    const agora = new Date();
    HORAS.forEach(h => {
      const [H, M] = h.split(':').map(Number);
      const quando = new Date(estado.dia); quando.setHours(H, M);
      const passou = quando <= agora;
      const cheio = ocupado(estado.dia, h, estado.barbeiro || '');
      hh.append(chip(h, '', estado.hora === h, () => { estado.hora = h; render(); }, passou || cheio));
    });
  }

  const r = $('#ag-resumo');
  const { servico, barbeiro, dia, hora } = estado;
  if (!(servico && barbeiro && dia && hora)) {
    const falta = [!servico && 'serviço', !barbeiro && 'profissional', !(dia && hora) && 'horário'].filter(Boolean);
    r.innerHTML = `<p class="resumo-vazio">Falta escolher: <strong>${falta.join(', ')}</strong>.</p>`;
    return;
  }
  const dataTxt = dia.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
  const msg = `Olá! Quero agendar na Ofício Barbearia:\n• ${servico.nome} (${real(servico.preco)})\n• Com: ${barbeiro}\n• ${dataTxt}, às ${hora}`;
  r.innerHTML = `
    <h3>Seu horário</h3>
    <dl><dt>Serviço</dt><dd>${servico.nome}</dd><dt>Profissional</dt><dd>${barbeiro}</dd>
    <dt>Quando</dt><dd>${dataTxt}, ${hora}</dd><dt>Duração</dt><dd>${servico.min} min</dd>
    <dt>Total</dt><dd class="total">${real(servico.preco)}</dd></dl>
    <a class="btn btn-ouro" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(msg)}">Confirmar pelo WhatsApp</a>
    <p class="obs">Demonstração: o WhatsApp abre com a mensagem pronta para você escolher o contato.</p>`;
}
render();

// Contadores animados
function contar(el) {
  const alvo = parseFloat(el.dataset.conta);
  const dec = Number(el.dataset.dec || 0);
  const inicio = performance.now();
  const passo = t => {
    const p = Math.min((t - inicio) / 1400, 1);
    const v = alvo * (1 - Math.pow(1 - p, 3));
    el.textContent = (dec ? v.toFixed(dec).replace('.', ',') : Math.round(v).toLocaleString('pt-BR')) + ('mais' in el.dataset && p === 1 ? '+' : '');
    if (p < 1) requestAnimationFrame(passo);
  };
  requestAnimationFrame(passo);
}

// Revelar ao rolar
document.querySelectorAll('.secao h2, .equipe article, blockquote, .passo, .resumo').forEach(el => el.classList.add('revelar'));
const io = new IntersectionObserver(entradas => entradas.forEach(e => {
  if (!e.isIntersecting) return;
  e.target.classList.add('visivel');
  io.unobserve(e.target);
}), { threshold: .15 });
document.querySelectorAll('.revelar').forEach(el => io.observe(el));
const io2 = new IntersectionObserver(entradas => entradas.forEach(e => {
  if (e.isIntersecting) { contar(e.target); io2.unobserve(e.target); }
}));
document.querySelectorAll('[data-conta]').forEach(el => io2.observe(el));
