'use strict';

const BACON = { nome: 'Bacon extra', preco: 6 };
const QUEIJO = { nome: 'Cheddar extra', preco: 5 };
const OVO = { nome: 'Ovo', preco: 3 };
const CATEGORIAS = [
  { id: 'smash', nome: 'Smash burgers', itens: [
    { id: 1, nome: 'Fornalha Clássico', desc: 'Dois smash de 90 g, cheddar, cebola caramelizada e molho da casa no pão brioche.', preco: 34.9, emoji: '🍔', selo: 'Mais pedido', adic: [BACON, QUEIJO, OVO] },
    { id: 2, nome: 'Duplo Bacon', desc: 'Dois smash, cheddar duplo, bacon crocante e maionese defumada.', preco: 39.9, emoji: '🥓', adic: [BACON, QUEIJO, OVO] },
    { id: 3, nome: 'Brasa Picante', desc: 'Smash, pepper jack, jalapeño, cebola roxa e maionese de chipotle.', preco: 36.9, emoji: '🌶️', selo: 'Novo', adic: [BACON, QUEIJO] },
    { id: 4, nome: 'Salad Burger', desc: 'Smash, queijo prato, alface, tomate, picles e maionese verde.', preco: 32.9, emoji: '🥬', adic: [BACON, QUEIJO, OVO] },
    { id: 5, nome: 'Veggie Fornalha', desc: 'Burger de grão-de-bico, queijo, rúcula e tomate confit.', preco: 33.9, emoji: '🌱', adic: [QUEIJO] },
  ]},
  { id: 'combos', nome: 'Combos', itens: [
    { id: 10, nome: 'Combo Clássico', desc: 'Fornalha Clássico + batata média + refri lata.', preco: 46.9, de: 54.7, emoji: '🍟', selo: 'Promo', adic: [BACON, QUEIJO] },
    { id: 11, nome: 'Combo Casal', desc: '2 burgers à escolha + batata grande + 2 refris.', preco: 89.9, de: 104.6, emoji: '👫', selo: 'Promo', adic: [] },
  ]},
  { id: 'porcoes', nome: 'Porções', itens: [
    { id: 20, nome: 'Batata rústica', desc: 'Com páprica defumada e maionese da casa.', preco: 18.9, emoji: '🥔', adic: [{ nome: 'Cheddar e bacon', preco: 9 }] },
    { id: 21, nome: 'Onion rings', desc: '12 anéis empanados na cerveja.', preco: 22.9, emoji: '🧅', adic: [] },
    { id: 22, nome: 'Nuggets da casa', desc: '10 unidades de frango empanado, com barbecue.', preco: 24.9, emoji: '🍗', adic: [] },
  ]},
  { id: 'bebidas', nome: 'Bebidas', itens: [
    { id: 30, nome: 'Refrigerante lata', desc: '350 ml. Cola, guaraná ou laranja.', preco: 6.5, emoji: '🥤', adic: [] },
    { id: 31, nome: 'Suco natural', desc: '500 ml. Laranja, limão ou abacaxi com hortelã.', preco: 11.9, emoji: '🍹', adic: [] },
    { id: 32, nome: 'Milkshake', desc: '400 ml. Ovomaltine, morango ou Nutella.', preco: 19.9, emoji: '🥛', selo: 'Mais pedido', adic: [] },
  ]},
  { id: 'sobremesas', nome: 'Sobremesas', itens: [
    { id: 40, nome: 'Brownie na chapa', desc: 'Quentinho, com sorvete de creme.', preco: 17.9, emoji: '🍫', adic: [] },
    { id: 41, nome: 'Petit gâteau', desc: 'Com sorvete e calda de frutas vermelhas.', preco: 21.9, emoji: '🍨', adic: [] },
  ]},
];
const BAIRROS = { 'Centro': 4, 'Jardim das Flores': 6, 'Vila Nova': 7, 'Parque Industrial': 9, 'Outro bairro (a combinar)': 0 };
const ITENS = new Map(CATEGORIAS.flatMap(c => c.itens.map(i => [i.id, i])));

const $ = s => document.querySelector(s);
const real = v => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const tom = id => `t${id % 6}`;
const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

let sacola = [];
try { sacola = (JSON.parse(localStorage.getItem('fornalha-sacola')) || []).filter(l => ITENS.has(l.id)); } catch { sacola = []; }
const salvar = () => localStorage.setItem('fornalha-sacola', JSON.stringify(sacola));
const precoLinha = l => (ITENS.get(l.id).preco + l.adic.reduce((s, a) => s + a.preco, 0)) * l.qtd;

// Aberto das 18h às 23h30
(function status() {
  const agora = new Date();
  const m = agora.getHours() * 60 + agora.getMinutes();
  const aberto = m >= 18 * 60 && m < 23 * 60 + 30;
  const el = $('#status');
  el.textContent = aberto ? 'Aberto agora' : 'Fechado · abre às 18h';
  el.classList.toggle('fechado', !aberto);
})();

// Cardápio
function renderCardapio() {
  const termo = $('#busca').value.trim().toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');
  const qtdPorItem = {};
  sacola.forEach(l => { qtdPorItem[l.id] = (qtdPorItem[l.id] || 0) + l.qtd; });
  let algum = false;
  $('#cardapio').innerHTML = CATEGORIAS.map(c => {
    const itens = c.itens.filter(i => !termo || (i.nome + ' ' + i.desc).toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').includes(termo));
    if (!itens.length) return '';
    algum = true;
    return `<section class="categoria" id="${c.id}"><h2>${c.nome}</h2><div class="itens">${itens.map(i => `
      <button class="item" type="button" data-id="${i.id}">
        <span class="item-texto">
          ${i.selo ? `<span class="selo${i.selo === 'Promo' ? ' promo' : ''}">${i.selo}</span>` : ''}
          <h3>${i.nome}</h3><p>${i.desc}</p>
          <span class="preco">${real(i.preco)}${i.de ? `<s>${real(i.de)}</s>` : ''}</span>
        </span>
        <span class="arte ${tom(i.id)}" aria-hidden="true">${i.emoji}${qtdPorItem[i.id] ? `<span class="no-carrinho">${qtdPorItem[i.id]}</span>` : ''}</span>
      </button>`).join('')}</div></section>`;
  }).join('');
  $('#vazio-busca').hidden = algum;
  $('#abas').innerHTML = CATEGORIAS.map(c => `<a href="#${c.id}" data-cat="${c.id}">${c.nome}</a>`).join('');
  observarAbas();
}

let obs;
function observarAbas() {
  obs?.disconnect();
  obs = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    document.querySelectorAll('.abas a').forEach(a => {
      const ativa = a.dataset.cat === e.target.id;
      a.classList.toggle('ativa', ativa);
      if (ativa) a.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
    });
  }), { rootMargin: '-140px 0px -60% 0px' });
  document.querySelectorAll('.categoria').forEach(s => obs.observe(s));
}

// Modal do item
let atual = null;
function abrirItem(id) {
  const i = ITENS.get(id);
  atual = { item: i, qtd: 1 };
  $('#item-arte').className = `item-arte ${tom(i.id)}`;
  $('#item-arte').textContent = i.emoji;
  $('#item-nome').textContent = i.nome;
  $('#item-desc').textContent = i.desc;
  $('#item-obs').value = '';
  $('#item-adicionais').innerHTML = i.adic.length ? `<h3>Turbine seu pedido</h3>${i.adic.map((a, n) => `
    <label class="adicional"><input type="checkbox" value="${n}"><span>${a.nome}</span><b>+ ${real(a.preco)}</b></label>`).join('')}` : '';
  atualizarItem();
  abrir('#fundo-item');
}
function adicionaisMarcados() {
  return [...document.querySelectorAll('#item-adicionais input:checked')].map(c => atual.item.adic[Number(c.value)]);
}
function atualizarItem() {
  $('#item-qtd').textContent = atual.qtd;
  $('#item-total').textContent = real(precoLinha({ id: atual.item.id, qtd: atual.qtd, adic: adicionaisMarcados() }));
}
$('#item-adicionais').addEventListener('change', atualizarItem);
$('#item-menos').addEventListener('click', () => { if (atual.qtd > 1) { atual.qtd--; atualizarItem(); } });
$('#item-mais').addEventListener('click', () => { if (atual.qtd < 20) { atual.qtd++; atualizarItem(); } });
$('#item-add').addEventListener('click', () => {
  const adic = adicionaisMarcados();
  const obsTxt = $('#item-obs').value.trim();
  const chave = JSON.stringify([atual.item.id, adic.map(a => a.nome), obsTxt]);
  const igual = sacola.find(l => JSON.stringify([l.id, l.adic.map(a => a.nome), l.obs]) === chave);
  if (igual) igual.qtd += atual.qtd;
  else sacola.push({ id: atual.item.id, qtd: atual.qtd, adic, obs: obsTxt });
  salvar();
  fechar();
  atualizarTudo(true);
});

// Sacola
const escolha = { entrega: 'entrega', pagamento: 'Pix' };
function segmentos(sel, chave, depois) {
  $(sel).addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    escolha[chave] = b.dataset.v;
    $(sel).querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    depois();
  });
}
segmentos('#entrega', 'entrega', renderSacola);
segmentos('#pagamento', 'pagamento', renderSacola);
$('#bairro').innerHTML = Object.entries(BAIRROS).map(([b, t]) => `<option value="${b}">${b}${t ? ` · ${real(t)}` : ''}</option>`).join('');
$('#bairro').addEventListener('change', renderSacola);

function totais() {
  const sub = sacola.reduce((s, l) => s + precoLinha(l), 0);
  const taxa = escolha.entrega === 'entrega' ? BAIRROS[$('#bairro').value] : 0;
  return { sub, taxa, total: sub + taxa };
}

function renderSacola() {
  if (!sacola.length) { fechar(); return; }
  $('#sacola').innerHTML = sacola.map((l, n) => {
    const i = ITENS.get(l.id);
    const extra = [...l.adic.map(a => '+ ' + a.nome), l.obs && `“${esc(l.obs)}”`].filter(Boolean).join(' · ');
    return `<li><span class="mini-arte ${tom(i.id)}" aria-hidden="true">${i.emoji}</span>
      <span class="info"><strong>${i.nome}</strong>${extra ? `<small>${extra}</small>` : ''}<span class="valor">${real(precoLinha(l))}</span></span>
      <span class="stepper mini"><button type="button" data-n="${n}" data-d="-1" aria-label="Menos">${l.qtd === 1 ? '🗑' : '−'}</button><span>${l.qtd}</span><button type="button" data-n="${n}" data-d="1" aria-label="Mais">+</button></span></li>`;
  }).join('');
  const entrega = escolha.entrega === 'entrega';
  $('#campos-entrega').hidden = !entrega;
  $('#campo-troco').hidden = escolha.pagamento !== 'Dinheiro';
  const t = totais();
  $('#t-sub').textContent = real(t.sub);
  $('#t-taxa').textContent = entrega ? (t.taxa ? real(t.taxa) : 'a combinar') : 'grátis';
  $('#t-total').textContent = real(t.total);
  $('#erro').textContent = '';
}
$('#sacola').addEventListener('click', e => {
  const b = e.target.closest('button[data-n]');
  if (!b) return;
  const l = sacola[Number(b.dataset.n)];
  l.qtd += Number(b.dataset.d);
  if (l.qtd <= 0) sacola.splice(Number(b.dataset.n), 1);
  salvar();
  atualizarTudo();
  renderSacola();
});

$('#enviar').addEventListener('click', () => {
  const nome = $('#nome').value.trim();
  const end = $('#endereco').value.trim();
  const entrega = escolha.entrega === 'entrega';
  const troco = parseFloat($('#troco').value.replace(',', '.'));
  const t = totais();
  const erro = !nome ? 'Informe seu nome.' : entrega && !end ? 'Informe o endereço de entrega.'
    : escolha.pagamento === 'Dinheiro' && troco && troco < t.total ? 'O troco precisa ser maior que o total.' : '';
  if (erro) { $('#erro').textContent = erro; return; }

  const linhas = sacola.map(l => {
    const i = ITENS.get(l.id);
    let s = `${l.qtd}x ${i.nome} — ${real(precoLinha(l))}`;
    if (l.adic.length) s += `\n   + ${l.adic.map(a => a.nome).join(', ')}`;
    if (l.obs) s += `\n   Obs.: ${l.obs}`;
    return s;
  });
  const msg = [
    '*Novo pedido — Fornalha Burger*', '',
    ...linhas, '',
    `Subtotal: ${real(t.sub)}`,
    entrega ? `Entrega (${$('#bairro').value}): ${t.taxa ? real(t.taxa) : 'a combinar'}` : 'Retirada no balcão',
    `*Total: ${real(t.total)}*`, '',
    `Nome: ${nome}`,
    entrega ? `Endereço: ${end}` : null,
    `Pagamento: ${escolha.pagamento}${escolha.pagamento === 'Dinheiro' && troco ? ` (troco para ${real(troco)})` : ''}`,
  ].filter(l => l !== null).join('\n');
  window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank', 'noopener');
});

// Abrir/fechar painéis
let aberto = null;
function abrir(sel) { aberto = $(sel); aberto.hidden = false; document.body.style.overflow = 'hidden'; aberto.querySelector('.fechar').focus(); }
function fechar() { if (aberto) aberto.hidden = true; aberto = null; document.body.style.overflow = ''; }
document.querySelectorAll('.fundo').forEach(f => f.addEventListener('click', e => { if (e.target === f || e.target.closest('[data-fechar]')) fechar(); }));
document.addEventListener('keydown', e => { if (e.key === 'Escape') fechar(); });
$('#abrir-carrinho').addEventListener('click', () => { renderSacola(); abrir('#fundo-carrinho'); });
$('#cardapio').addEventListener('click', e => { const b = e.target.closest('.item'); if (b) abrirItem(Number(b.dataset.id)); });
$('#busca').addEventListener('input', renderCardapio);

function atualizarTudo(pulo = false) {
  const qtd = sacola.reduce((s, l) => s + l.qtd, 0);
  const barra = $('#abrir-carrinho');
  barra.hidden = !qtd;
  $('#bc-qtd').textContent = qtd;
  $('#bc-total').textContent = real(totais().sub);
  if (pulo) { barra.classList.remove('pulo'); void barra.offsetWidth; barra.classList.add('pulo'); }
  renderCardapio();
}
atualizarTudo();
