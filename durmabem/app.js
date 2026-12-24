/* =========================================================
   Durma Bem · Sistema da loja
   Telas: Atendimento · Vendas · Estoque · Clientes · Configurações
   Dados: Firebase Firestore (com cache offline) ou modo local
   ========================================================= */
'use strict';
const VERSAO = '1.4.1';

/* ---------------- Utilidades ---------------- */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const brlTexto = n => (Number(n) || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const brl = brlTexto;
const parseMoney = v => {
  if (typeof v === 'number') return v;
  let s = String(v || '').replace(/[R$\s ]/g, '');
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
  const n = parseFloat(s);
  return isNaN(n) ? 0 : Math.round(n * 100) / 100;
};
const money = n => (Number(n) || 0).toFixed(2).replace('.', ',');
const digits = s => String(s || '').replace(/\D/g, '');
const fmtPhone = s => {
  const d = digits(s).replace(/^55(?=\d{10,11}$)/, '');
  if (d.length === 11) return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
  if (d.length === 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return s || '';
};
const waPhone = s => { let d = digits(s); if (d.length === 10 || d.length === 11) d = '55' + d; return d; };
const fmtDate = ms => new Date(ms).toLocaleDateString('pt-BR');
const fmtDateTime = ms => new Date(ms).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
const fmtISO = iso => iso ? iso.split('-').reverse().join('/') : '';
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const pad = n => String(n).padStart(2, '0');
const numeroVenda = ms => { const d = new Date(ms); return `${String(d.getFullYear()).slice(2)}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`; };
// Login por usuário: o Firebase exige e-mail, então "loja" vira "loja@durmabem.com" por baixo.
const DOMINIO_LOGIN = 'durmabem.com';
const usuarioParaEmail = u => { u = norm(u).trim().replace(/\s+/g, ''); return u.includes('@') ? u : `${u}@${DOMINIO_LOGIN}`; };
const emailParaUsuario = e => { e = String(e || ''); return e.endsWith('@' + DOMINIO_LOGIN) ? e.slice(0, -DOMINIO_LOGIN.length - 1) : e; };
const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

const ICON = {
  cart: '<path d="M3 3h2l2.4 12.2a2 2 0 0 0 2 1.6h8.8a2 2 0 0 0 2-1.6L22 7H6"/><circle cx="10" cy="21" r="1"/><circle cx="18" cy="21" r="1"/>',
  receipt: '<path d="M5 2h14v20l-3-2-2 2-2-2-2 2-2-2-3 2z"/><path d="M9 7h6M9 11h6M9 15h4"/>',
  box: '<path d="M21 8 12 3 3 8v8l9 5 9-5z"/><path d="m3 8 9 5 9-5M12 13v8"/>',
  users: '<circle cx="9" cy="8" r="4"/><path d="M2 21a7 7 0 0 1 14 0M16 4a4 4 0 0 1 0 8M22 21a7 7 0 0 0-4-6.3"/>',
  cog: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 0 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 0 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 0 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 0 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  x: '<path d="M18 6 6 18M6 6l12 12"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  pdf: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M12 18v-6M9 15l3 3 3-3"/>',
  print: '<path d="M6 9V2h12v7M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><path d="M6 14h12v8H6z"/>',
  whats: '<path d="M3 21l1.6-4.7A8.5 8.5 0 1 1 8 19.6z"/><path d="M9 9.5c0 3 2.5 5.5 5.5 5.5l1.2-1.4-2-1-1 .8a4 4 0 0 1-2-2l.8-1-1-2z"/>',
  edit: '<path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
  trash: '<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/>',
  share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4"/>',
  up: '<path d="M12 19V5M5 12l7-7 7 7"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  map: '<path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2z"/><path d="M9 4v14M15 6v14"/>',
  calc: '<rect x="5" y="2" width="14" height="20" rx="2"/><path d="M8 6h8M8 11h.01M12 11h.01M16 11h.01M8 15h.01M12 15h.01M16 15h.01M8 18.5h4"/>',
  msg: '<path d="M21 12a8 8 0 0 1-11.5 7.2L4 21l1.8-5.2A8 8 0 1 1 21 12z"/><path d="M8.5 10.5h7M8.5 13.5h4.5"/>'
};
const ico = n => `<svg viewBox="0 0 24 24">${ICON[n]}</svg>`;

/* ---------------- Cadastros fixos ---------------- */
const CATEGORIAS = [ // ordem da listagem
  { id: 'colchao', nome: 'Colchão' },
  { id: 'box', nome: 'Box' },
  { id: 'colchonete', nome: 'Colchonete' },
  { id: 'travesseiro', nome: 'Travesseiro' },
  { id: 'protetor_imp', nome: 'Protetor impermeável' },
  { id: 'capa_colchao', nome: 'Capa para colchão' },
  { id: 'saia_box', nome: 'Saia box' },
  { id: 'roupa_cama', nome: 'Roupa de cama' },
  { id: 'protetor_trav', nome: 'Protetor de travesseiro' },
  { id: 'encosto', nome: 'Encosto' }
];
const catDe = p => (p.categoria === 'box_bau' ? 'box' : p.categoria); // compatibilidade com cadastros antigos
const catNome = id => id === 'conjunto' ? 'Conjunto' : (CATEGORIAS.find(c => c.id === (id === 'box_bau' ? 'box' : id)) || {}).nome || 'Outros';
// Medidas padrão (travesseiros e protetor de travesseiro não têm medida)
const MEDIDAS = [
  { nome: 'Solteiro menor', dim: '0,78x1,88', so: ['colchao', 'box', 'colchonete'] },
  { nome: 'Solteiro', dim: '0,88x1,88' },
  { nome: 'Solteiro especial', dim: '1,10x2,00' },
  { nome: 'Casal menor', dim: '1,28x1,88', so: ['colchao', 'box'] },
  { nome: 'Casal', dim: '1,38x1,88' },
  { nome: 'Queen', dim: '1,58x1,98' },
  { nome: 'Queen bipartido', dim: '0,79x1,98', so: ['box'] },
  { nome: 'King', dim: '1,93x2,03' },
  { nome: 'King bipartido', dim: '0,96x2,03', so: ['box'] }
];
const medLabel = m => `${m.nome} ${m.dim}`;
const SEM_MEDIDA = ['travesseiro', 'protetor_trav'];
const medidasDa = cat => SEM_MEDIDA.includes(cat) ? [] : MEDIDAS.filter(m => !m.so || m.so.includes(cat));
function medidaRank(txt) {
  const t = norm(txt).trim();
  if (!t) return 50;
  const ordem = [['solteiro menor', 0], ['solteiro especial', 2], ['solteiro', 1], ['casal menor', 3], ['casal', 4], ['queen bipartido', 6], ['queen', 5], ['king bipartido', 8], ['king', 7]];
  const achou = ordem.find(([k]) => t.startsWith(k)) || ordem.find(([k]) => t.includes(k));
  return achou ? achou[1] : 40;
}
const medTxt = x => [x.medida, x.altura ? `${x.altura} cm` : ''].filter(Boolean).join(' · ');
const descProd = x => [x.nome, medTxt(x), x.cor].filter(Boolean).join(' · ');
// Ordem dos itens no pedido: colchão, colchonete, box, travesseiro e depois os extras
const rankPedido = cat => ({ conjunto: -1, colchao: 0, colchonete: 1, box: 2, box_bau: 2, travesseiro: 3 }[cat] ?? 4);
const ordenarItens = itens => itens.map((it, i) => [it, i])
  .sort((a, b) => rankPedido(a[0].categoria) - rankPedido(b[0].categoria) || a[1] - b[1]).map(x => x[0]);

/* Ordenação das listas de produtos (clique no título da coluna) */
let ordemProd = (() => { try { return JSON.parse(localStorage.getItem('db_ordem')) || { campo: 'nome', dir: 1 }; } catch { return { campo: 'nome', dir: 1 }; } })();
function compararProdutos(a, b) {
  const d = ordemProd.dir, txt = (x, y) => String(x || '').localeCompare(String(y || ''), 'pt-BR');
  const base = txt(a.nome, b.nome) || medidaRank(a.medida) - medidaRank(b.medida) || txt(a.cor, b.cor);
  switch (ordemProd.campo) {
    case 'medida': return d * (medidaRank(a.medida) - medidaRank(b.medida)) || base;
    case 'cor': return d * txt(a.cor, b.cor) || base;
    case 'preco': return d * ((Number(a.preco) || 0) - (Number(b.preco) || 0)) || base;
    case 'estoque': return d * ((Number(a.estoque) || 0) - (Number(b.estoque) || 0)) || base;
    default: return d * txt(a.nome, b.nome) || medidaRank(a.medida) - medidaRank(b.medida) || txt(a.cor, b.cor);
  }
}
const thSort = (campo, rotulo, cls = '') => `<th class="sort ${cls} ${ordemProd.campo === campo ? 'on' : ''}" data-sort="${campo}">${rotulo} ${ordemProd.campo === campo ? (ordemProd.dir > 0 ? '▲' : '▼') : ''}</th>`;
function ligarOrdenacao(el, refazer) {
  $$('th[data-sort]', el).forEach(th => th.onclick = () => {
    const c = th.dataset.sort;
    ordemProd = { campo: c, dir: ordemProd.campo === c ? -ordemProd.dir : 1 };
    localStorage.setItem('db_ordem', JSON.stringify(ordemProd));
    refazer();
  });
}
/* Agrupa produtos por tipo, na ordem de CATEGORIAS */
function agruparProdutos(prods) {
  const gs = CATEGORIAS.map(c => ({ id: c.id, nome: c.nome, itens: [] }));
  const outros = { id: 'outros', nome: 'Outros', itens: [] };
  prods.forEach(p => (gs.find(g => g.id === catDe(p)) || outros).itens.push(p));
  return [...gs, outros].filter(g => g.itens.length).map(g => ({ ...g, itens: g.itens.sort(compararProdutos) }));
}
const abertos = {
  get: k => { try { return new Set(JSON.parse(localStorage.getItem('db_abertos_' + k)) || []); } catch { return new Set(); } },
  set: (k, st) => localStorage.setItem('db_abertos_' + k, JSON.stringify([...st]))
};
function htmlGrupos(chave, prods, buscando, cabecalho, linha) {
  const ab = abertos.get(chave);
  const gs = agruparProdutos(prods);
  if (!gs.length) return '';
  return gs.map(g => {
    const open = buscando || ab.has(g.id);
    const pecas = g.itens.reduce((t, p) => t + Math.max(0, Number(p.estoque) || 0), 0);
    return `<div class="grp ${open ? 'open' : ''}">
      <button class="grp-h" data-g="${g.id}"><span class="chev">›</span><b>${g.nome}</b><span class="tag">${g.itens.length} ${g.itens.length === 1 ? 'produto' : 'produtos'}</span><span class="sp"></span><span class="small muted hide-sm">${pecas} un em estoque</span></button>
      ${open ? `<div class="grp-b tbl-wrap"><table class="tbl ptbl ptbl-${chave}"><thead><tr>${cabecalho}</tr></thead><tbody>${g.itens.map(linha).join('')}</tbody></table></div>` : ''}
    </div>`;
  }).join('');
}
function ligarGrupos(el, chave, refazer) {
  $$('.grp-h', el).forEach(b => b.onclick = () => {
    const ab = abertos.get(chave);
    ab.has(b.dataset.g) ? ab.delete(b.dataset.g) : ab.add(b.dataset.g);
    abertos.set(chave, ab); refazer();
  });
}
const todosGrupos = () => new Set(CATEGORIAS.map(c => c.id).concat('outros', 'conjuntos'));
const PAGAMENTOS = ['Pix', 'Dinheiro', 'Cartão de débito', 'Cartão de crédito', 'Crediário / Carnê', 'Boleto', 'Transferência'];
const PARCELAVEL = ['Cartão de crédito', 'Crediário / Carnê', 'Boleto'];

/* =========================================================
   CAMADA DE DADOS
   Mesmo funcionamento nos dois modos:
   - firebase: Firestore com cache offline (salva no PC e sobe quando voltar a internet)
   - local: tudo no navegador deste computador
   ========================================================= */
const Store = {
  mode: 'local',
  fs: null,
  data: { produtos: {}, clientes: {}, vendas: {}, movimentos: {}, config: {}, conjuntos: {} },
  pending: {},
  loaded: {},
  unsubs: []
};
const LS_KEY = 'durmabem_db_v1';

function localLoad() {
  try { const d = JSON.parse(localStorage.getItem(LS_KEY)); if (d) Object.keys(Store.data).forEach(k => Store.data[k] = d[k] || {}); } catch (e) { console.warn(e); }
}
function localPersist() {
  try { localStorage.setItem(LS_KEY, JSON.stringify(Store.data)); }
  catch (e) { toast('Espaço do navegador cheio. Faça um backup em Configurações.', 'erro'); }
}
function erroSalvar(e) { console.error(e); toast('Erro ao salvar na nuvem: ' + (e.code || e.message), 'erro'); }

/** Cria ou atualiza um documento (merge). Retorna o id. */
function save(col, doc) {
  const id = doc.id || uid();
  const atual = Store.data[col][id];
  const agora = Date.now();
  const novo = { ...(atual || {}), ...doc, id, atualizadoEm: agora };
  if (!novo.criadoEm) novo.criadoEm = agora;
  Store.data[col][id] = novo;
  if (Store.mode === 'local') localPersist();
  else {
    const { id: _, ...rest } = { ...doc, atualizadoEm: agora, criadoEm: novo.criadoEm };
    // não usamos "await": offline a promessa só resolve quando a internet voltar
    Store.fs.collection(col).doc(id).set(rest, { merge: true }).catch(erroSalvar);
  }
  agendarRender();
  return id;
}
/** Soma/subtrai um número (estoque). Seguro mesmo com 2 computadores vendendo ao mesmo tempo. */
function inc(col, id, campo, n) {
  const d = Store.data[col][id];
  if (!d) return;
  d[campo] = (Number(d[campo]) || 0) + n;
  d.atualizadoEm = Date.now();
  if (Store.mode === 'local') localPersist();
  else Store.fs.collection(col).doc(id).update({ [campo]: firebase.firestore.FieldValue.increment(n), atualizadoEm: d.atualizadoEm }).catch(erroSalvar);
  agendarRender();
}
function del(col, id) {
  delete Store.data[col][id];
  if (Store.mode === 'local') localPersist();
  else Store.fs.collection(col).doc(id).delete().catch(erroSalvar);
  agendarRender();
}
const list = col => Object.values(Store.data[col]);

function fbListen() {
  const db = Store.fs;
  const handler = col => snap => {
    const m = {};
    snap.forEach(d => { m[d.id] = { id: d.id, ...d.data() }; });
    Store.data[col] = m;
    Store.pending[col] = snap.metadata.hasPendingWrites;
    if (!snap.metadata.fromCache) Store.loaded[col] = true;
    aplicarCarga();
    agendarRender();
  };
  const erro = e => { console.error(e); toast('Sem permissão para ler os dados. Verifique as regras do Firestore.', 'erro'); };
  const opt = { includeMetadataChanges: true };
  Store.unsubs = [
    db.collection('produtos').onSnapshot(opt, handler('produtos'), erro),
    db.collection('clientes').onSnapshot(opt, handler('clientes'), erro),
    db.collection('vendas').orderBy('criadoEm', 'desc').limit(1500).onSnapshot(opt, handler('vendas'), erro),
    db.collection('movimentos').orderBy('criadoEm', 'desc').limit(300).onSnapshot(opt, handler('movimentos'), erro),
    db.collection('config').onSnapshot(opt, handler('config'), erro),
    db.collection('conjuntos').onSnapshot(opt, handler('conjuntos'), erro)
  ];
}

/* ---------------- Configurações da loja ---------------- */
const CFG_PADRAO = {
  nome: 'Durma Bem', cnpj: '', endereco: '', cidade: 'Marília - SP', telefone: '', instagram: '',
  vendedores: '', maxParcelas: 12, whatsAbrir: 'app', mapsConta: '',
  descParcelamento: 10, descAvista: 10, descEspecial: 5, limRoupa: 8, limColchonete: 10,
  msgWhats: 'Segue o resumo da sua compra.',
  rodapeWhats: 'Obrigado pela preferência! Bons sonhos.',
  rodapePdf: 'Garantia conforme o fabricante. Confira o produto no ato da entrega. Obrigado pela preferência!'
};
const cfg = () => ({ ...CFG_PADRAO, ...(Store.data.config.loja || {}) });
/* Descontos em cadeia: cada um é aplicado sobre o valor que sobrou do anterior */
const DESCONTOS = (c = cfg()) => [
  { id: 'parcelamento', nome: 'Parcelamento', pct: Number(c.descParcelamento) || 0 },
  { id: 'avista', nome: 'Pagamento à vista', pct: Number(c.descAvista) || 0, requer: 'parcelamento' },
  { id: 'especial', nome: 'Desconto especial', pct: Number(c.descEspecial) || 0 }
];
// Limite máximo de desconto por tipo de produto (em %)
const LIMITES = (c = cfg()) => ({ roupa_cama: Number(c.limRoupa), colchonete: Number(c.limColchonete) });
const fmtPct = x => (Math.round(x * 100) / 100).toLocaleString('pt-BR', { maximumFractionDigits: 2 }) + '%';
function pctItem(i, pctCadeia, lim = LIMITES()) {
  const L = lim[i.categoria];
  return (L >= 0 && !isNaN(L) && pctCadeia > L / 100) ? L / 100 : pctCadeia;
}

/* ---------------- Logo em base64 para o PDF ---------------- */
let LOGO = null;
fetch('img/logo.jpg').then(r => r.blob()).then(b => { const fr = new FileReader(); fr.onload = () => LOGO = fr.result; fr.readAsDataURL(b); }).catch(() => {});

/* =========================================================
   INTERFACE GERAL
   ========================================================= */
function toast(msg, tipo = '') {
  const t = document.createElement('div');
  t.className = 'toast ' + tipo;
  t.textContent = msg;
  $('#toasts').appendChild(t);
  setTimeout(() => t.remove(), tipo === 'erro' ? 6000 : 4200);
}

const modais = [];
function openModal(html, { lg = false, onClose } = {}) {
  const ov = document.createElement('div');
  ov.className = 'ov';
  ov.innerHTML = `<div class="modal ${lg ? 'lg' : ''}">${html}</div>`;
  ov.addEventListener('mousedown', e => { if (e.target === ov) closeModal(); });
  ov._onClose = onClose;
  document.body.appendChild(ov);
  modais.push(ov);
  const f = $('[autofocus]', ov); if (f) setTimeout(() => f.focus(), 50);
  $$('[data-close]', ov).forEach(b => b.onclick = () => closeModal());
  return ov;
}
function closeModal() {
  const ov = modais.pop();
  if (!ov) return;
  ov.remove();
  ov._onClose && ov._onClose();
}
document.addEventListener('keydown', e => { if (e.key === 'Escape' && modais.length) closeModal(); });
const mHead = t => `<div class="m-head"><h2>${t}</h2><button class="x" data-close>${ico('x')}</button></div>`;

function confirmar(titulo, texto, { ok = 'Confirmar', perigo = false } = {}) {
  return new Promise(res => {
    let r = false;
    const m = openModal(`${mHead(titulo)}<div class="m-body"><p>${texto}</p></div>
      <div class="m-foot"><button class="btn" data-close>Voltar</button><button class="btn ${perigo ? 'danger fill' : 'primary'}" id="cfOk">${ok}</button></div>`,
      { onClose: () => res(r) });
    $('#cfOk', m).onclick = () => { r = true; closeModal(); };
  });
}

// Máscara de telefone em qualquer input com data-phone
document.addEventListener('input', e => {
  if (!e.target.matches('[data-phone]')) return;
  const d = digits(e.target.value).slice(0, 11);
  let v = d;
  if (d.length > 2) v = `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length > 6) v = `(${d.slice(0, 2)}) ${d.slice(2, d.length === 11 ? 7 : 6)}-${d.slice(d.length === 11 ? 7 : 6)}`;
  e.target.value = v;
});

/* ---------------- Navegação ---------------- */
const PAGINAS = {
  venda: { titulo: 'Atendimento', curto: 'Atender', icone: 'cart', render: pgVenda, refresh: refreshVenda },
  mensagens: { titulo: 'Mensagens', curto: 'Mensag.', icone: 'msg', render: pgMensagens, refresh: refreshMensagens },
  vendas: { titulo: 'Vendas', icone: 'receipt', render: pgVendas, refresh: refreshVendas },
  estoque: { titulo: 'Estoque', icone: 'box', render: pgEstoque, refresh: refreshEstoque },
  clientes: { titulo: 'Clientes', icone: 'users', render: pgClientes, refresh: refreshClientes },
  config: { titulo: 'Configurações', curto: 'Config.', icone: 'cog', render: pgConfig, refresh: () => {} },
  itinerario: { titulo: 'Itinerário das entregas', curto: 'Rotas', icone: 'map', render: pgItinerario, refresh: refreshItinerario }
};
let paginaAtual = 'venda';
function rota() {
  const [p, q] = (location.hash.slice(1) || 'venda').split('?');
  return { pagina: PAGINAS[p] ? p : 'venda', params: new URLSearchParams(q || '') };
}
function renderPage() {
  const { pagina, params } = rota();
  paginaAtual = pagina;
  $('#pageTitle').textContent = PAGINAS[pagina].titulo;
  PAGINAS[pagina].render($('#page'), params);
  renderNav();
  renderStatus();
}
window.addEventListener('hashchange', renderPage);

function renderNav() {
  const pend = vendasPendentes().length;
  const pendMsg = list('clientes').filter(c => c.msgPendente).length;
  const pendEnt = entregasPendentes().length;
  const badge = k => k === 'vendas' && pend ? pend : k === 'mensagens' && pendMsg ? pendMsg : k === 'itinerario' && pendEnt ? pendEnt : 0;
  $('#nav').innerHTML = Object.entries(PAGINAS).map(([k, p]) =>
    `<a href="#${k}" class="${k === paginaAtual ? 'on' : ''}">${ico(p.icone)}<span class="t-long">${p.titulo}</span><span class="t-short">${p.curto || p.titulo}</span>${badge(k) ? `<span class="badge">${badge(k)}</span>` : ''}</a>`).join('')
    + `<a href="#" class="so-mobile" id="navCalc">${ico('calc')}<span class="t-long">Calculadora</span><span class="t-short">Calc.</span></a>`;
  $('#navCalc').onclick = e => { e.preventDefault(); const b = $('#calcBox'); b.classList.toggle('aberta'); ativarCalc(b.classList.contains('aberta')); };
  montarCalc();
  $('#sideNome').textContent = cfg().nome;
  $('#sideFoot').textContent = `Versão ${VERSAO} · ${Store.mode === 'firebase' ? 'Nuvem' : 'Modo local'}`;
}
function renderStatus() {
  const el = $('#syncStatus');
  const pendWrites = Object.values(Store.pending).some(Boolean);
  let cls = '', txt = 'Sincronizado';
  if (Store.mode === 'local') { cls = 'local'; txt = navigator.onLine ? 'Modo local' : 'Modo local · offline'; }
  else if (!navigator.onLine) { cls = 'off'; txt = 'Offline · salvo neste PC'; }
  else if (pendWrites) { cls = 'sync'; txt = 'Sincronizando…'; }
  el.className = 'status ' + cls;
  el.lastElementChild.textContent = txt;
  const pend = vendasPendentes().length;
  const pill = $('#pendPill');
  pill.classList.toggle('hidden', !pend);
  pill.innerHTML = `${ico('whats')} ${pend} aguardando WhatsApp`;
}
let rafPend = false;
function agendarRender() {
  if (rafPend) return;
  rafPend = true;
  requestAnimationFrame(() => {
    rafPend = false;
    if ($('#app').classList.contains('hidden')) return;
    PAGINAS[paginaAtual].refresh();
    renderNav(); renderStatus();
  });
}
window.addEventListener('online', () => {
  renderStatus();
  const n = vendasPendentes().length;
  if (n) toast(`Internet voltou: ${n} venda(s) aguardando envio no WhatsApp.`, 'ok');
});
window.addEventListener('offline', () => { renderStatus(); toast('Sem internet. Pode continuar vendendo: tudo fica salvo neste computador.', 'aviso'); });
window.addEventListener('storage', e => { if (e.key === LS_KEY && Store.mode === 'local') { localLoad(); agendarRender(); } });

/* =========================================================
   TELA: NOVA VENDA
   ========================================================= */
const novaVendaDraft = () => ({
  clienteId: null, itens: [], cadeia: [], descontoTipo: 'valor', desconto: 0, frete: 0,
  pagamento: 'Pix', parcelas: 1, pagamentos: [], pagUltimoManual: false, jaEntregue: false, entregaTipo: 'retirada', entregaData: '', entregaEndereco: '',
  vendedor: localStorage.getItem('db_vendedor') || '', obs: ''
});
let venda = (() => { try { return JSON.parse(localStorage.getItem('db_rascunho')) || novaVendaDraft(); } catch { return novaVendaDraft(); } })();
const salvarRascunho = () => localStorage.setItem('db_rascunho', JSON.stringify(venda));
let pdvBusca = '';

function calcTotais(v) {
  const r2 = n => Math.round(n * 100) / 100;
  const subtotal = r2(v.itens.reduce((t, i) => t + i.qtd * i.preco, 0));
  const sel = DESCONTOS().filter(d => (v.cadeia || []).includes(d.id) && d.pct > 0);
  const pctCadeia = 1 - sel.reduce((f, d) => f * (1 - d.pct / 100), 1);
  const lim = LIMITES();
  let valorCadeia = 0, limitado = false;
  v.itens.forEach(i => { const p = pctItem(i, pctCadeia, lim); if (p < pctCadeia) limitado = true; valorCadeia += i.qtd * i.preco * p; });
  valorCadeia = r2(valorCadeia);
  const base = subtotal - valorCadeia;
  const d = v.descontoTipo === 'pct' ? base * (v.desconto || 0) / 100 : (v.desconto || 0);
  const descontoExtra = Math.min(base, r2(d));
  const descontoValor = r2(valorCadeia + descontoExtra);
  const total = Math.max(0, r2(subtotal - descontoValor + (v.frete || 0)));
  const cadeiaTxt = sel.map(x => x.pct + '%').join(' + ');
  return { subtotal, sel, pctCadeia, valorCadeia, limitado, cadeiaTxt, descontoExtra, descontoValor, total };
}

function pgVenda(el) {
  const c = cfg();
  const vendedores = c.vendedores.split(',').map(s => s.trim()).filter(Boolean);
  el.innerHTML = `
  <div class="pdv">
    <section class="card">
      <div class="row"><div class="search">${ico('search')}<input class="in" id="pdvBusca" placeholder="Buscar produto, medida, cor ou marca…" value="${esc(pdvBusca)}"></div>
        <button class="btn sm" id="pdvAbrir">Abrir todos</button><button class="btn sm" id="pdvFechar">Fechar todos</button></div>
      <div id="pdvGrid" style="margin-top:12px"></div>
    </section>
    <aside class="card pdv-pedido">
      <h3>Cliente</h3>
      <div id="pdvCliente"></div>
      <div class="sec"><h3>Itens do pedido</h3><div id="pdvSugest"></div><div class="items" id="pdvItens"></div></div>
      <div class="sec"><h3>Descontos</h3>
        <div class="chips" id="vCadeia" style="margin:0 0 6px"></div>
        <p class="small muted" id="vCadeiaInfo"></p>
      </div>
      <div class="sec grid2">
        <label class="f">Desconto extra (opcional)
          <div class="row" style="gap:6px;flex-wrap:nowrap">
            <div class="seg" id="descTipo"><button data-t="valor">R$</button><button data-t="pct">%</button></div>
            <input class="in" id="vDesc" inputmode="decimal" value="${venda.desconto ? money(venda.desconto) : ''}" placeholder="0,00">
          </div></label>
        <label class="f">Frete / montagem<input class="in" id="vFrete" inputmode="decimal" value="${venda.frete ? money(venda.frete) : ''}" placeholder="0,00"></label>
      </div>
      <div class="sec" id="pagBox"></div>
      <div class="sec">
        <div class="seg" id="entTipo" style="margin-bottom:8px"><button data-t="retirada">Retirada na loja</button><button data-t="entrega">Entrega</button></div>
        <label class="chk" style="margin-bottom:8px"><input type="checkbox" id="vJaEnt" ${venda.jaEntregue ? 'checked' : ''}> Já entregue (o cliente levou na hora)</label>
        <div id="wrapEnt" class="grid2">
          <label class="f">Data da entrega<input class="in" type="date" id="vEntData" value="${esc(venda.entregaData)}"></label>
          <label class="f">Endereço de entrega<input class="in" id="vEntEnd" value="${esc(venda.entregaEndereco)}" placeholder="Rua, nº, bairro"></label>
        </div>
      </div>
      <div class="sec grid2">
        <label class="f">Vendedor${vendedores.length
          ? `<select class="in" id="vVend"><option value="">—</option>${vendedores.map(v => `<option ${v === venda.vendedor ? 'selected' : ''}>${esc(v)}</option>`).join('')}</select>`
          : `<input class="in" id="vVend" value="${esc(venda.vendedor)}" placeholder="Nome">`}</label>
        <label class="f">Observações<input class="in" id="vObs" value="${esc(venda.obs)}" placeholder="Ex.: cor, prazo…"></label>
      </div>
      <div class="totais" id="pdvTotais"></div>
      <button class="btn whats" id="btnOrcamento" style="width:100%;margin-bottom:8px">${ico('whats')} Enviar orçamento no WhatsApp</button>
      <button class="btn primary lg" id="btnFinalizar">${ico('check')} Finalizar atendimento</button>
      <button class="btn sm" id="btnLimpar" style="width:100%;margin-top:8px;border:0;color:var(--cinza)">Limpar pedido</button>
    </aside>
  </div>`;

  $('#pdvBusca').oninput = e => { pdvBusca = e.target.value; renderGrid(); };
  $('#pdvAbrir').onclick = () => { abertos.set('pdv', todosGrupos()); renderGrid(); };
  $('#pdvFechar').onclick = () => { abertos.set('pdv', new Set()); renderGrid(); };
  const up = () => { salvarRascunho(); renderTotais(); };
  $('#vDesc').oninput = e => { venda.desconto = parseMoney(e.target.value); up(); };
  $('#vFrete').oninput = e => { venda.frete = parseMoney(e.target.value); up(); };
  $('#vEntData').onchange = e => { venda.entregaData = e.target.value; salvarRascunho(); };
  $('#vEntEnd').oninput = e => { venda.entregaEndereco = e.target.value; salvarRascunho(); };
  $('#vVend').onchange = e => { venda.vendedor = e.target.value; salvarRascunho(); };
  $('#vVend').oninput = e => { venda.vendedor = e.target.value; salvarRascunho(); };
  $('#vObs').oninput = e => { venda.obs = e.target.value; salvarRascunho(); };
  $$('#descTipo button').forEach(b => b.onclick = () => { venda.descontoTipo = b.dataset.t; renderSegs(); up(); });
  $$('#entTipo button').forEach(b => b.onclick = () => {
    venda.entregaTipo = b.dataset.t;
    if (venda.entregaTipo === 'entrega' && !venda.entregaEndereco) { venda.entregaEndereco = enderecoCliente(Store.data.clientes[venda.clienteId]); $('#vEntEnd').value = venda.entregaEndereco; }
    renderSegs(); salvarRascunho();
  });
  $('#vJaEnt').onchange = e => { venda.jaEntregue = e.target.checked; salvarRascunho(); };
  $('#btnFinalizar').onclick = finalizarVenda;
  $('#btnOrcamento').onclick = () => { if (!venda.itens.length) return toast('Adicione os produtos do orçamento primeiro.', 'erro'); location.hash = 'mensagens?orc=1'; };
  $('#btnLimpar').onclick = async () => { if (await confirmar('Limpar pedido', 'Remover cliente e itens deste pedido?', { ok: 'Limpar', perigo: true })) { venda = novaVendaDraft(); salvarRascunho(); renderPage(); } };

  renderSegs(); renderPagamento(); renderCadeia(); refreshVenda();
}
function renderCadeia() {
  const box = $('#vCadeia'); if (!box) return;
  const ds = DESCONTOS(), lim = LIMITES();
  venda.cadeia = venda.cadeia || [];
  box.innerHTML = ds.map((d, k) => `<button class="chip ${venda.cadeia.includes(d.id) ? 'on' : ''}" data-dc="${d.id}">${k ? '+ ' : ''}${esc(d.nome)} ${fmtPct(d.pct)}</button>`).join('');
  const t = calcTotais(venda);
  $('#vCadeiaInfo').innerHTML = t.sel.length
    ? `Cadeia: ${t.cadeiaTxt} = <b>${fmtPct(t.pctCadeia * 100)}</b> de desconto. Roupa de cama até ${fmtPct(lim.roupa_cama)} e colchonete até ${fmtPct(lim.colchonete)}.`
    : `Clique para aplicar. Os descontos são calculados em cadeia, um sobre o outro.`;
  $$('[data-dc]', box).forEach(b => b.onclick = () => {
    const id = b.dataset.dc, on = venda.cadeia.includes(id);
    if (on) venda.cadeia = venda.cadeia.filter(x => x !== id && ds.find(d => d.id === x)?.requer !== id);
    else { venda.cadeia.push(id); const req = ds.find(d => d.id === id).requer; if (req && !venda.cadeia.includes(req)) venda.cadeia.push(req); }
    salvarRascunho(); renderCadeia(); renderItens(); renderTotais();
  });
}
function renderSegs() {
  $$('#descTipo button').forEach(b => b.classList.toggle('on', b.dataset.t === venda.descontoTipo));
  $$('#entTipo button').forEach(b => b.classList.toggle('on', b.dataset.t === venda.entregaTipo));
  $('#wrapEnt').classList.toggle('hidden', venda.entregaTipo !== 'entrega');
}
/* ---------- Pagamento: uma forma ou dividido em várias ---------- */
const r2 = n => Math.round(n * 100) / 100;
const pagDividido = v => (v.pagamentos || []).length > 1;
const somaPag = (rows, exceto = -1) => r2(rows.reduce((a, p, i) => i === exceto ? a : a + (Number(p.valor) || 0), 0));
const optsParc = (n, valor) => Array.from({ length: +cfg().maxParcelas || 12 }, (_, i) => i + 1)
  .map(k => `<option value="${k}" ${k === n ? 'selected' : ''}>${k}x ${valor ? 'de ' + brl(valor / k) : ''}</option>`).join('');
const optsForma = sel => PAGAMENTOS.map(p => `<option ${p === sel ? 'selected' : ''}>${p}</option>`).join('');
function ajustaUltimo(total) {
  const rows = venda.pagamentos; if (!pagDividido(venda) || venda.pagUltimoManual) return;
  const k = rows.length - 1;
  rows[k].valor = Math.max(0, r2(total - somaPag(rows, k)));
}
function statusPag() {
  const el = $('#pagStatus'); if (!el || !pagDividido(venda)) return;
  const total = calcTotais(venda).total, soma = somaPag(venda.pagamentos), dif = r2(total - soma);
  el.className = 'note small ' + (Math.abs(dif) < 0.01 ? 'blue' : '');
  el.innerHTML = Math.abs(dif) < 0.01 ? `Soma das formas: <b>${brl(soma)}</b> ✓ bate com o total`
    : dif > 0 ? `Faltam <b>${brl(dif)}</b> para fechar o total de ${brl(total)}`
    : `A soma passou <b>${brl(-dif)}</b> do total de ${brl(total)}`;
  $$('#pagBox .pg-linha').forEach((ln, i) => {
    const r = venda.pagamentos[i], inp = $('.pg-valor', ln), sel = $('.pg-parc', ln);
    if (inp && document.activeElement !== inp) inp.value = r.valor ? money(r.valor) : '';
    if (sel) $$('option', sel).forEach(o => o.textContent = `${o.value}x ${r.valor ? 'de ' + brl(r.valor / o.value) : ''}`);
  });
}
function renderPagamento() {
  const box = $('#pagBox'); if (!box) return;
  const total = calcTotais(venda).total;
  const up = () => { salvarRascunho(); renderTotais(); };
  if (!pagDividido(venda)) {
    venda.pagamentos = [];
    box.innerHTML = `<div class="grid2">
        <label class="f">Forma de pagamento<select class="in" id="vPag">${optsForma(venda.pagamento)}</select></label>
        <label class="f ${PARCELAVEL.includes(venda.pagamento) ? '' : 'hidden'}" id="wrapParc">Parcelas<select class="in" id="vParc">${optsParc(venda.parcelas, total)}</select></label>
      </div>
      <button type="button" class="btn sm" id="pagDividir" style="margin-top:8px">${ico('plus')} Dividir em mais de uma forma</button>`;
    $('#vPag').onchange = e => { venda.pagamento = e.target.value; if (!PARCELAVEL.includes(venda.pagamento)) venda.parcelas = 1; renderPagamento(); up(); };
    $('#vParc').onchange = e => { venda.parcelas = +e.target.value; up(); };
    $('#pagDividir').onclick = () => {
      const outra = venda.pagamento === 'Cartão de débito' ? 'Cartão de crédito' : 'Cartão de débito';
      venda.pagamentos = [{ forma: venda.pagamento, valor: total, parcelas: venda.parcelas || 1 }, { forma: outra, valor: 0, parcelas: 1 }];
      venda.pagUltimoManual = false; renderPagamento(); up();
      $('#pagBox .pg-valor')?.select();
    };
    return;
  }
  const rows = venda.pagamentos;
  box.innerHTML = `<div class="f" style="margin-bottom:6px">Pagamento dividido</div>
    ${rows.map((r, i) => `<div class="pg-linha" data-i="${i}">
      <select class="in pg-forma">${optsForma(r.forma)}</select>
      <input class="in pg-valor" inputmode="decimal" placeholder="0,00" value="${r.valor ? money(r.valor) : ''}">
      <button type="button" class="btn sm pg-del" title="Remover esta forma">${ico('x')}</button>
      ${PARCELAVEL.includes(r.forma) ? `<select class="in pg-parc">${optsParc(r.parcelas || 1, r.valor)}</select>` : ''}
    </div>`).join('')}
    <div class="row" style="justify-content:space-between;margin-top:8px;gap:8px;flex-wrap:wrap">
      <button type="button" class="btn sm" id="pagAdd">${ico('plus')} Adicionar forma</button>
      <button type="button" class="btn sm" id="pagUnica">Voltar para uma forma só</button>
    </div>
    <p id="pagStatus" class="note small" style="margin-top:8px"></p>`;
  $$('#pagBox .pg-linha').forEach(ln => {
    const i = +ln.dataset.i, r = rows[i];
    $('.pg-forma', ln).onchange = e => { r.forma = e.target.value; if (!PARCELAVEL.includes(r.forma)) r.parcelas = 1; renderPagamento(); up(); };
    if ($('.pg-parc', ln)) $('.pg-parc', ln).onchange = e => { r.parcelas = +e.target.value; up(); };
    $('.pg-valor', ln).oninput = e => {
      r.valor = parseMoney(e.target.value);
      if (i === rows.length - 1) venda.pagUltimoManual = true; else ajustaUltimo(calcTotais(venda).total);
      salvarRascunho(); statusPag(); renderTotais();
    };
    $('.pg-valor', ln).onblur = () => statusPag();
    $('.pg-del', ln).onclick = () => {
      rows.splice(i, 1);
      if (rows.length === 1) { venda.pagamento = rows[0].forma; venda.parcelas = rows[0].parcelas || 1; venda.pagamentos = []; }
      else { venda.pagUltimoManual = false; ajustaUltimo(calcTotais(venda).total); }
      renderPagamento(); up();
    };
  });
  $('#pagAdd').onclick = () => {
    rows.push({ forma: 'Pix', valor: Math.max(0, r2(calcTotais(venda).total - somaPag(rows))), parcelas: 1 });
    venda.pagUltimoManual = false; renderPagamento(); up();
  };
  $('#pagUnica').onclick = () => { venda.pagamento = rows[0].forma; venda.parcelas = rows[0].parcelas || 1; venda.pagamentos = []; renderPagamento(); up(); };
  statusPag();
}
function refreshVenda() {
  if (!$('#pdvGrid')) return;
  renderGrid(); renderCliente(); renderCadeia(); renderItens(); renderTotais();
}
const stockTag = p => {
  const e = Number(p.estoque) || 0, min = Number(p.estoqueMin) || 0;
  if (e <= 0 && p.encomenda) return `<span class="tag blue">encomenda</span>`;
  const cls = e <= 0 ? 'zero' : e <= min ? 'low' : 'ok';
  return `<span class="tag ${cls}">${e} un</span>`;
};
function filtraProdutos(busca) {
  const q = norm(busca);
  return list('produtos').filter(p => !q || norm(`${p.nome} ${p.medida} ${p.cor} ${p.marca} ${catNome(p.categoria)}`).includes(q));
}
function renderGrid() {
  const prods = filtraProdutos(pdvBusca).filter(p => p.ativo !== false);
  const cab = thSort('nome', 'Produto') + thSort('medida', 'Medida') + thSort('cor', 'Cor') + thSort('preco', 'Preço', 'num') + thSort('estoque', 'Estoque', 'num') + '<th></th>';
  const linha = p => `<tr class="click" data-add="${p.id}">
      <td class="b">${esc(p.nome)}${p.marca ? `<br><span class="small muted">${esc(p.marca)}</span>` : ''}${parTag(p)}</td>
      <td class="small">${celMedida(p)}</td><td class="small">${esc(p.cor || '—')}</td>
      <td class="num b" style="color:var(--roxo)">${celPreco(p) || brl(0)}${(p.qtdVenda || 1) > 1 ? `<br><span class="small muted">par: ${brl(p.preco * p.qtdVenda)}</span>` : ''}</td><td class="num">${stockTag(p)}</td>
      <td class="num"><span class="add-ic" title="Adicionar ao pedido">+</span></td></tr>`;
  const html = htmlConjuntosPdv() + htmlGrupos('pdv', prods, !!pdvBusca.trim(), cab, linha);
  $('#pdvGrid').innerHTML = html || `<div class="empty">Nenhum produto encontrado.<br><a href="#estoque">Cadastrar produtos no Estoque</a></div>`;
  $$('#pdvGrid [data-add]').forEach(r => r.onclick = () => addItem(r.dataset.add));
  $$('#pdvGrid [data-addc]').forEach(r => r.onclick = () => addConjunto(r.dataset.addc));
  ligarGrupos($('#pdvGrid'), 'pdv', renderGrid);
  ligarOrdenacao($('#pdvGrid'), renderGrid);
}
const precosDe = p => [...new Set([Number(p.preco) || 0, ...(p.precos || []).map(Number)])].filter(v => v > 0).sort((a, b) => a - b);
const celPreco = p => { const ps = precosDe(p); return ps.length > 1 ? `${brl(ps[0])}<br><span class="small muted">ou ${ps.slice(1).map(brl).join(' / ')}</span>` : (p.preco ? brl(p.preco) : ''); };
function escolherPreco(p, aoEscolher) {
  const m = openModal(`${mHead('Qual preço?')}<div class="m-body"><p class="muted">${esc(descProd(p))}</p>
    <div class="actions">${precosDe(p).map(v => `<button class="btn primary" data-pr="${v}" style="font-size:16px">${brl(v)}</button>`).join('')}</div></div>`);
  $$('[data-pr]', m).forEach(b => b.onclick = () => { closeModal(); aoEscolher(+b.dataset.pr); });
}
const parTag = p => (p.qtdVenda || 1) > 1 ? `<br><span class="tag blue">vende em par (${p.qtdVenda} peças)</span>` : '';
const celMedida = p => `${esc(p.medida || '—')}${p.altura ? `<br><span class="small muted">${esc(p.altura)} cm de altura</span>` : ''}`;
function addItem(pid, { silencioso = false, preco } = {}) {
  const p = Store.data.produtos[pid];
  if (!p) return;
  if (preco === undefined && precosDe(p).length > 1) return escolherPreco(p, v => addItem(pid, { silencioso, preco: v }));
  const precoTab = preco !== undefined ? preco : Number(p.preco) || 0;
  const passo = Math.max(1, Number(p.qtdVenda) || 1);
  const it = venda.itens.find(i => i.produtoId === pid && !i.conjuntoId && (i.precoTabela ?? i.preco) === precoTab);
  const qtdNova = (it ? it.qtd : 0) + passo;
  if (!silencioso && !p.encomenda && qtdNova > (Number(p.estoque) || 0)) toast(`Atenção: estoque de "${p.nome}" é ${p.estoque || 0} un. Item adicionado mesmo assim (encomenda).`, 'aviso');
  if (it) it.qtd = qtdNova;
  else venda.itens.push({ produtoId: pid, nome: p.nome, categoria: catDe(p), medida: p.medida || '', altura: p.altura || '', cor: p.cor || '', qtd: passo, passo, preco: precoTab, precoTabela: precoTab });
  venda.itens = ordenarItens(venda.itens);
  salvarRascunho(); renderItens(); renderTotais();
}

/* ---------- Conjuntos ---------- */
const listConjuntos = () => list('conjuntos').filter(c => c.ativo !== false && (c.itens || []).length)
  .sort((a, b) => String(a.nome).localeCompare(String(b.nome), 'pt-BR', { numeric: true }));
const compsDe = cj => (cj.itens || []).map(c => ({ ...c, p: Store.data.produtos[c.produtoId] })).filter(c => c.p);
const resumoConj = cj => compsDe(cj).map(c => `${c.qtd > 1 ? c.qtd + 'x ' : ''}${c.p.nome} ${medTxt(c.p)}`.trim()).join(' + ');
const precoComp = c => Number(c.preco ?? c.p.preco) || 0;
const precoSeparado = cj => compsDe(cj).reduce((t, c) => t + c.qtd * precoComp(c), 0);
const dispConj = cj => { const cs = compsDe(cj); return cs.length ? Math.max(0, Math.min(...cs.map(c => Math.floor((Number(c.p.estoque) || 0) / c.qtd)))) : 0; };
function htmlConjuntosPdv() {
  const q = norm(pdvBusca);
  const cjs = listConjuntos().filter(cj => !q || norm(`${cj.nome} ${resumoConj(cj)} conjunto`).includes(q));
  if (!cjs.length) return '';
  const open = !!q || abertos.get('pdv').has('conjuntos');
  return `<div class="grp grp-conj ${open ? 'open' : ''}">
    <button class="grp-h" data-g="conjuntos"><span class="chev">›</span><b>Conjuntos · edições especiais</b><span class="tag yellow">${cjs.length}</span></button>
    ${open ? `<div class="grp-b tbl-wrap"><table class="tbl ptbl ptbl-conj"><thead><tr><th>Conjunto</th><th>Itens</th><th class="num">Preço</th><th class="num">Disponível</th><th></th></tr></thead><tbody>
      ${cjs.map(cj => { const d = dispConj(cj), sep = precoSeparado(cj); return `<tr class="click" data-addc="${cj.id}">
        <td class="b">${esc(cj.nome)}</td><td class="small">${esc(resumoConj(cj))}</td>
        <td class="num b" style="color:var(--roxo)">${brl(cj.preco)}${sep > cj.preco ? `<br><span class="small muted" style="text-decoration:line-through">${brl(sep)}</span>` : ''}</td>
        <td class="num"><span class="tag ${d <= 0 ? 'zero' : 'ok'}">${d}</span></td>
        <td class="num"><span class="add-ic" title="Adicionar ao pedido">+</span></td></tr>`; }).join('')}
    </tbody></table></div>` : ''}</div>`;
}
function itemConjunto(cj) {
  return {
    conjuntoId: cj.id, nome: cj.nome, categoria: 'conjunto', qtd: 1, passo: 1, preco: Number(cj.preco) || 0, medida: '', cor: '',
    componentes: compsDe(cj).map(c => ({ produtoId: c.produtoId, nome: c.p.nome, categoria: catDe(c.p), medida: c.p.medida || '', altura: c.p.altura || '', cor: c.p.cor || '', qtd: c.qtd, preco: precoComp(c) }))
  };
}
function addConjunto(cid, { silencioso = false } = {}) {
  const cj = Store.data.conjuntos[cid];
  if (!cj) return;
  const it = venda.itens.find(i => i.conjuntoId === cid);
  const qtdNova = (it ? it.qtd : 0) + 1;
  if (!silencioso) compsDe(cj).forEach(c => { if (!c.p.encomenda && qtdNova * c.qtd > (Number(c.p.estoque) || 0)) toast(`Atenção: estoque de "${c.p.nome}" é ${c.p.estoque || 0} un. Conjunto adicionado mesmo assim (encomenda).`, 'aviso'); });
  if (it) it.qtd = qtdNova; else venda.itens.push(itemConjunto(cj));
  venda.itens = ordenarItens(venda.itens);
  salvarRascunho(); renderItens(); renderTotais();
}
/* Itens soltos no pedido que juntos formam um conjunto cadastrado */
function sugestoesConjunto() {
  return listConjuntos().filter(cj => compsDe(cj).length >= 2 && compsDe(cj).every(c => {
    const it = venda.itens.find(i => !i.conjuntoId && i.produtoId === c.produtoId);
    return it && it.qtd >= c.qtd;
  })).map(cj => ({ cj, separado: compsDe(cj).reduce((t, c) => t + c.qtd * venda.itens.find(i => !i.conjuntoId && i.produtoId === c.produtoId).preco, 0) }));
}
function usarConjunto(cid) {
  const cj = Store.data.conjuntos[cid];
  compsDe(cj).forEach(c => {
    const it = venda.itens.find(i => !i.conjuntoId && i.produtoId === c.produtoId);
    if (!it) return;
    it.qtd -= c.qtd;
    if (it.qtd <= 0) venda.itens.splice(venda.itens.indexOf(it), 1);
  });
  addConjunto(cid, { silencioso: true });
  toast(`Itens agrupados como ${cj.nome}.`, 'ok');
}
function separarConjunto(idx) {
  const it = venda.itens[idx];
  venda.itens.splice(idx, 1);
  (it.componentes || []).forEach(c => {
    for (let k = 0; k < it.qtd; k++) {
      const p = Store.data.produtos[c.produtoId];
      const ex = venda.itens.find(i => !i.conjuntoId && i.produtoId === c.produtoId);
      if (ex) ex.qtd += c.qtd;
      else venda.itens.push({ produtoId: c.produtoId, nome: c.nome, categoria: c.categoria, medida: c.medida, altura: c.altura, cor: c.cor, qtd: c.qtd, passo: Math.max(1, Number(p?.qtdVenda) || 1), preco: Number(c.preco ?? p?.preco) || 0, precoTabela: Number(c.preco ?? p?.preco) || 0 });
    }
  });
  venda.itens = ordenarItens(venda.itens);
  salvarRascunho(); renderItens(); renderTotais();
}
const subItem = i => i.conjuntoId
  ? (i.componentes || []).map(c => `${c.qtd > 1 ? c.qtd + 'x ' : ''}${c.nome}${medTxt(c) ? ' · ' + medTxt(c) : ''}${c.cor ? ' · ' + c.cor : ''}`).join(' + ')
  : [catNome(i.categoria), medTxt(i), i.cor].filter(Boolean).join(' · ');

function renderItens() {
  const box = $('#pdvItens');
  const sug = $('#pdvSugest');
  if (!venda.itens.length) { box.innerHTML = `<div class="empty small" style="padding:14px">Clique nos produtos para adicionar ao pedido.</div>`; if (sug) sug.innerHTML = ''; return; }
  venda.itens = ordenarItens(venda.itens);
  const tC = calcTotais(venda), pcI = venda.itens.map(i => pctItem(i, tC.pctCadeia));
  box.innerHTML = venda.itens.map((i, idx) => `
    <div class="item ${i.conjuntoId ? 'item-conj' : ''}">
      <div class="item-info">${i.conjuntoId ? '<span class="tag yellow" style="margin-bottom:3px">Conjunto</span> ' : ''}<b>${esc(i.nome)}</b><small>${esc(subItem(i))}</small>
        ${i.conjuntoId ? `<button class="btn sm" data-sep="${idx}" style="margin-top:6px;padding:3px 8px">Separar itens</button>` : ''}</div>
      <button class="x" data-rm="${idx}" title="Remover">${ico('x')}</button>
      <div class="item-ctrl">
        <div class="qty"><button data-q="-1" data-i="${idx}">−</button><input data-qi="${idx}" value="${i.qtd}" inputmode="numeric"><button data-q="1" data-i="${idx}">+</button></div>
        <input class="preco-in" data-pi="${idx}" value="${money(i.preco)}" inputmode="decimal" title="Preço unitário">
        <span class="item-total">${brl(i.qtd * i.preco)}</span>
      </div>
      ${(i.passo || 1) > 1 ? `<div class="small muted" style="grid-column:1/-1">${i.qtd} peças × ${brl(i.preco)} (vende em par)</div>` : ''}
      ${pcI[idx] > 0 ? `<div class="small" style="grid-column:1/-1;color:var(--verde)">Com desconto de ${fmtPct(pcI[idx] * 100)}: <b>${brl(i.qtd * i.preco * (1 - pcI[idx]))}</b></div>` : ''}
    </div>`).join('');
  const done = () => { salvarRascunho(); renderItens(); renderTotais(); };
  $$('[data-q]', box).forEach(b => b.onclick = () => { const i = venda.itens[b.dataset.i], p = i.passo || 1; i.qtd = Math.max(p, i.qtd + (+b.dataset.q) * p); done(); });
  $$('[data-qi]', box).forEach(inp => inp.onchange = () => { const i = venda.itens[inp.dataset.qi], p = i.passo || 1; i.qtd = Math.max(p, Math.ceil((parseInt(inp.value) || p) / p) * p); done(); });
  $$('[data-pi]', box).forEach(inp => inp.onchange = () => { venda.itens[inp.dataset.pi].preco = parseMoney(inp.value); done(); });
  $$('[data-rm]', box).forEach(b => b.onclick = () => { venda.itens.splice(+b.dataset.rm, 1); done(); });
  $$('[data-sep]', box).forEach(b => b.onclick = () => separarConjunto(+b.dataset.sep));
  if (sug) {
    const ss = sugestoesConjunto();
    sug.innerHTML = ss.map(({ cj, separado }) => `<div class="note sug">
      <div>Estes itens formam o <b>${esc(cj.nome)}</b>: ${brl(cj.preco)} <span class="muted">(separados: ${brl(separado)})</span></div>
      <button class="btn sm dark" data-usar="${cj.id}">Usar conjunto</button></div>`).join('');
    $$('[data-usar]', sug).forEach(b => b.onclick = () => usarConjunto(b.dataset.usar));
  }
}
function renderTotais() {
  const t = calcTotais(venda);
  $('#pdvTotais').innerHTML = `
    <div><span>Subtotal</span><span>${brl(t.subtotal)}</span></div>
    ${t.valorCadeia ? `<div><span>Desconto ${t.cadeiaTxt} <span class="muted">(${fmtPct(t.pctCadeia * 100)}${t.limitado ? ', com limites' : ''})</span></span><span>− ${brl(t.valorCadeia)}</span></div>` : ''}
    ${t.descontoExtra ? `<div><span>Desconto extra</span><span>− ${brl(t.descontoExtra)}</span></div>` : ''}
    ${venda.frete ? `<div><span>Frete / montagem</span><span>${brl(venda.frete)}</span></div>` : ''}
    <div class="tot"><span>Total</span><span>${brl(t.total)}</span></div>
    ${pagDividido(venda) ? (ajustaUltimo(t.total), venda.pagamentos.map(p => `<div class="small muted"><span>${esc(p.forma)}${p.parcelas > 1 ? ` (${p.parcelas}x de ${brl(p.valor / p.parcelas)})` : ''}</span><span>${brl(p.valor)}</span></div>`).join(''))
      : venda.parcelas > 1 ? `<div class="small muted"><span>${venda.parcelas}x de</span><span>${brl(t.total / venda.parcelas)}</span></div>` : ''}`;
  // atualiza valores das parcelas sem perder a seleção
  const sel = $('#vParc');
  if (sel) $$('option', sel).forEach(o => o.textContent = `${o.value}x ${t.total ? 'de ' + brl(t.total / o.value) : ''}`);
  statusPag();
}
const enderecoCliente = c => c ? [c.endereco, c.bairro, c.cidade].filter(Boolean).join(', ') : '';

function renderCliente() {
  const box = $('#pdvCliente');
  const c = Store.data.clientes[venda.clienteId];
  if (c) {
    box.innerHTML = `<div class="cli-box"><div class="avatar">${esc(c.nome[0] || '?').toUpperCase()}</div>
      <div><b>${esc(c.nome)}</b><span class="small muted">${esc(fmtPhone(c.telefone) || 'sem telefone')}</span></div><span class="sp"></span>
      <button class="btn sm" id="cliEdit" title="Editar cadastro">${ico('edit')}</button><button class="btn sm" id="cliTroca">Trocar</button></div>`;
    $('#cliTroca').onclick = () => { venda.clienteId = null; salvarRascunho(); renderCliente(); setTimeout(() => $('#cliBusca')?.focus(), 30); };
    $('#cliEdit').onclick = () => modalCliente(c.id);
    return;
  }
  box.innerHTML = `<div class="row" style="flex-wrap:nowrap">
      <div class="drop search">${ico('search')}<input class="in" id="cliBusca" placeholder="Nome, telefone ou CPF" autocomplete="off"><div class="drop-list hidden" id="cliRes"></div></div>
      <button class="btn" id="cliNovo">${ico('plus')} Novo</button></div>`;
  const inp = $('#cliBusca'), res = $('#cliRes');
  inp.oninput = () => {
    const q = norm(inp.value), qd = digits(inp.value);
    if (!q) { res.classList.add('hidden'); return; }
    const achados = list('clientes').filter(c => norm(c.nome).includes(q) || (qd.length >= 3 && (digits(c.telefone).includes(qd) || digits(c.cpf).includes(qd)))).slice(0, 8);
    res.innerHTML = achados.map(c => `<button data-cli="${c.id}"><b>${esc(c.nome)}</b> <span class="small muted">${esc(fmtPhone(c.telefone))}</span></button>`).join('')
      + `<button data-novo="1">${ico('plus')} Cadastrar “${esc(inp.value)}”</button>`;
    res.classList.remove('hidden');
    $$('[data-cli]', res).forEach(b => b.onclick = () => selecionarCliente(b.dataset.cli));
    $('[data-novo]', res).onclick = () => modalCliente(null, { nomeInicial: digits(inp.value).length >= 8 ? '' : inp.value, telInicial: digits(inp.value).length >= 8 ? inp.value : '', aoSalvar: selecionarCliente });
  };
  inp.onblur = () => setTimeout(() => res.classList.add('hidden'), 200);
  $('#cliNovo').onclick = () => modalCliente(null, { aoSalvar: selecionarCliente });
}
function selecionarCliente(id) {
  venda.clienteId = id;
  if (venda.entregaTipo === 'entrega' && !venda.entregaEndereco) venda.entregaEndereco = enderecoCliente(Store.data.clientes[id]);
  salvarRascunho();
  if ($('#vEntEnd')) $('#vEntEnd').value = venda.entregaEndereco;
  renderCliente();
}

const pecasDaVenda = itens => itens.flatMap(i => i.conjuntoId
  ? (i.componentes || []).map(c => ({ produtoId: c.produtoId, qtd: c.qtd * i.qtd, ref: c, conj: i.nome }))
  : [{ produtoId: i.produtoId, qtd: i.qtd, ref: i }]);
let finalizando = false;
function finalizarVenda() {
  if (finalizando) return;
  const cli = Store.data.clientes[venda.clienteId];
  if (!cli) return toast('Selecione ou cadastre o cliente.', 'erro');
  if (!venda.itens.length) return toast('Adicione pelo menos um produto.', 'erro');
  if (venda.entregaTipo === 'entrega' && !venda.entregaEndereco.trim()) return toast('Informe o endereço de entrega.', 'erro');
  const t = calcTotais(venda), agora = Date.now();
  const div = pagDividido(venda);
  if (div) {
    const rows = venda.pagamentos.filter(p => (Number(p.valor) || 0) > 0);
    const soma = somaPag(rows);
    if (rows.length < 2) return toast('No pagamento dividido, informe o valor de pelo menos duas formas, ou volte para uma forma só.', 'erro');
    if (Math.abs(soma - t.total) >= 0.01) return toast(`A soma das formas de pagamento (${brlTexto(soma)}) não bate com o total (${brlTexto(t.total)}).`, 'erro');
  }
  finalizando = true;
  const pagamentos = div
    ? venda.pagamentos.filter(p => (Number(p.valor) || 0) > 0).map(p => ({ forma: p.forma, valor: r2(p.valor), parcelas: PARCELAVEL.includes(p.forma) ? (p.parcelas || 1) : 1 }))
    : [{ forma: venda.pagamento, valor: t.total, parcelas: PARCELAVEL.includes(venda.pagamento) ? venda.parcelas : 1 }];
  const doc = {
    numero: numeroVenda(agora), criadoEm: agora,
    cliente: { id: cli.id, nome: cli.nome, telefone: cli.telefone || '', cpf: cli.cpf || '', endereco: cli.endereco || '', bairro: cli.bairro || '', cidade: cli.cidade || '' },
    itens: ordenarItens(venda.itens).map(i => ({ ...i })),
    subtotal: t.subtotal, desconto: t.descontoValor, descontoCadeia: t.valorCadeia, descontoExtra: t.descontoExtra,
    cadeia: t.sel.map(d => ({ nome: d.nome, pct: d.pct })), cadeiaTxt: t.cadeiaTxt, pctCadeia: Math.round(t.pctCadeia * 10000) / 100,
    frete: venda.frete || 0, total: t.total,
    pagamento: pagamentos.map(p => p.forma).join(' + '), parcelas: pagamentos.length > 1 ? 1 : pagamentos[0].parcelas, pagamentos,
    entrega: { tipo: venda.entregaTipo, data: venda.entregaTipo === 'entrega' ? venda.entregaData : '', endereco: venda.entregaTipo === 'entrega' ? venda.entregaEndereco : '' },
    vendedor: venda.vendedor || '', obs: venda.obs || '',
    entregue: !!venda.jaEntregue, entregueEm: venda.jaEntregue ? agora : null,
    status: 'finalizada', whatsStatus: 'nao_enviado', whatsNumero: ''
  };
  const id = save('vendas', doc);
  // baixa no estoque + histórico (conjuntos baixam cada peça)
  pecasDaVenda(doc.itens).forEach(b => {
    if (!Store.data.produtos[b.produtoId]) return;
    inc('produtos', b.produtoId, 'estoque', -b.qtd);
    save('movimentos', { produtoId: b.produtoId, produtoNome: descProd(b.ref), tipo: 'venda', qtd: -b.qtd, obs: `Venda ${doc.numero} · ${cli.nome}${b.conj ? ' (' + b.conj + ')' : ''}`, vendaId: id });
  });
  if (venda.vendedor) localStorage.setItem('db_vendedor', venda.vendedor);
  venda = novaVendaDraft(); salvarRascunho();
  finalizando = false;
  renderPage();
  modalVendaFinalizada(id);
}

function modalVendaFinalizada(id) {
  const v = Store.data.vendas[id];
  const m = openModal(`${mHead('')}<div class="m-body" style="text-align:center;padding-top:0">
    <div class="done-ico">${ico('check')}</div>
    <h2 style="color:var(--roxo)">Atendimento finalizado!</h2>
    <p class="muted">Pedido nº <b>${v.numero}</b> · ${esc(v.cliente.nome)}</p>
    <p style="font-size:26px;font-weight:700;color:var(--roxo);margin:6px 0">${brl(v.total)}</p>
    ${!navigator.onLine ? `<p class="note">Você está sem internet. A venda já está salva. O WhatsApp pode ficar guardado para enviar depois.</p>` : ''}
    <div class="actions">
      <button class="btn dark" id="fPdf">${ico('pdf')} Salvar PDF</button>
      <button class="btn whats" id="fWa">${ico('whats')} Enviar no WhatsApp</button>
      <button class="btn" id="fPrint">${ico('print')} Imprimir</button>
      <button class="btn primary" data-close>${ico('plus')} Novo atendimento</button>
    </div></div>`);
  $('#fPdf', m).onclick = () => salvarPDF(Store.data.vendas[id]);
  $('#fPrint', m).onclick = () => imprimir(Store.data.vendas[id]);
  $('#fWa', m).onclick = () => modalWhats(id);
}

/* =========================================================
   PDF · IMPRESSÃO · WHATSAPP
   ========================================================= */
// Linhas de desconto de uma venda (compatível com vendas antigas)
const linhasDesconto = v => {
  if (v.descontoCadeia == null && v.descontoExtra == null) return v.desconto ? [['Desconto', v.desconto]] : [];
  const L = [];
  if (v.descontoCadeia) L.push([`Desconto ${v.cadeiaTxt} (${fmtPct(v.pctCadeia)})`, v.descontoCadeia]);
  if (v.descontoExtra) L.push(['Desconto extra', v.descontoExtra]);
  return L;
};
const pagTextoBase = v => (v.pagamentos && v.pagamentos.length > 1)
  ? v.pagamentos.map(p => `${p.forma} ${brl(p.valor)}${p.parcelas > 1 ? ` (${p.parcelas}x de ${brl(p.valor / p.parcelas)})` : ''}`).join(' + ')
  : (v.parcelas > 1 ? `${v.pagamento} · ${v.parcelas}x de ${brl(v.total / v.parcelas)}` : v.pagamento);
const pagTexto = pagTextoBase;
const nomeArquivo = v => `Pedido-${v.numero}-${norm(v.cliente.nome).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}.pdf`;

function gerarPDF(v) {
  // a fonte padrão do PDF não tem alguns símbolos: troca espaço especial e sinal de menos
  const brl = n => brlTexto(n).replace(/\u00a0/g, ' ');
  const pagTexto = v => pagTextoBase(v).replace(/\u00a0/g, ' ');
  const c = cfg();
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const W = 210, M = 14;
  const ROXO = [47, 30, 85], AZUL = [30, 155, 224], CINZA = [107, 102, 128], FUNDO = [244, 242, 249];

  // Cabeçalho
  doc.setFillColor(...ROXO); doc.rect(0, 0, W, 38, 'F');
  if (LOGO) doc.addImage(LOGO, 'JPEG', M, 5, 28, 28);
  const tx = LOGO ? M + 33 : M;
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold'); doc.setFontSize(16); doc.text(c.nome, tx, 14);
  doc.setFont('helvetica', 'normal'); doc.setFontSize(8.5);
  [[c.endereco, c.cidade].filter(Boolean).join(' - '),
  [c.telefone && 'Tel./WhatsApp: ' + c.telefone, c.instagram].filter(Boolean).join('   ·   '),
  c.cnpj && 'CNPJ: ' + c.cnpj].filter(Boolean).forEach((l, i) => doc.text(l, tx, 20 + i * 4.5));
  doc.setFont('helvetica', 'bold'); doc.setFontSize(10); doc.text('PEDIDO DE VENDA', W - M, 13, { align: 'right' });
  doc.setFontSize(14); doc.text('Nº ' + v.numero, W - M, 20.5, { align: 'right' });
  doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.text(fmtDateTime(v.criadoEm), W - M, 26.5, { align: 'right' });

  // Cliente
  let y = 45;
  const titulo = (t, x, yy) => { doc.setFont('helvetica', 'bold'); doc.setFontSize(8); doc.setTextColor(...CINZA); doc.text(t, x, yy); };
  const campo = (rot, val, x, yy, w) => {
    doc.setFont('helvetica', 'normal'); doc.setFontSize(7.5); doc.setTextColor(...CINZA); doc.text(rot, x, yy);
    doc.setFontSize(10); doc.setTextColor(31, 26, 46); doc.text(doc.splitTextToSize(val || '—', w)[0], x, yy + 4.5);
  };
  doc.setFillColor(...FUNDO); doc.roundedRect(M, y, W - 2 * M, 30, 2.5, 2.5, 'F');
  titulo('CLIENTE', M + 5, y + 6);
  const cl = v.cliente, colW = (W - 2 * M - 10) / 3;
  campo('Nome', cl.nome, M + 5, y + 12, colW * 2 - 4);
  campo('Telefone', fmtPhone(cl.telefone), M + 5 + colW * 2, y + 12, colW - 4);
  campo('Endereço', [cl.endereco, cl.bairro].filter(Boolean).join(', '), M + 5, y + 22, colW * 2 - 4);
  campo(cl.cpf ? 'CPF' : 'Cidade', cl.cpf || cl.cidade, M + 5 + colW * 2, y + 22, colW - 4);
  y += 36;

  // Itens
  doc.autoTable({
    startY: y, margin: { left: M, right: M },
    head: [['Produto', 'Medida', 'Qtd', 'Valor unit.', 'Total']],
    body: ordenarItens(v.itens).map(i => i.conjuntoId
      ? [`${i.nome}\n${(i.componentes || []).map(c => `${c.qtd > 1 ? c.qtd + 'x ' : ''}${c.nome}${medTxt(c) ? ' · ' + medTxt(c) : ''}${c.cor ? ' · ' + c.cor : ''}`).join('\n')}`, 'Conjunto', i.qtd, brl(i.preco), brl(i.qtd * i.preco)]
      : [`${i.nome}\n${[catNome(i.categoria), i.cor].filter(Boolean).join(' · ')}`, medTxt(i) || '—', i.qtd, brl(i.preco), brl(i.qtd * i.preco)]),
    theme: 'plain',
    styles: { font: 'helvetica', fontSize: 9.5, cellPadding: { top: 3, bottom: 3, left: 3, right: 3 }, textColor: [31, 26, 46], lineColor: [227, 223, 238], lineWidth: { bottom: 0.2 } },
    headStyles: { fillColor: AZUL, textColor: 255, fontStyle: 'bold', fontSize: 9 },
    columnStyles: { 0: { cellWidth: 72 }, 2: { halign: 'center', cellWidth: 14 }, 3: { halign: 'right', cellWidth: 30 }, 4: { halign: 'right', cellWidth: 30, fontStyle: 'bold' } },
    didParseCell: d => { if (d.section === 'head' && d.column.index >= 2) d.cell.styles.halign = d.column.index === 2 ? 'center' : 'right'; }
  });
  y = doc.lastAutoTable.finalY + 6;
  if (y > 225) { doc.addPage(); y = 20; }

  // Totais (direita)
  const bx = W - M - 92, linhasTot = [['Subtotal', brl(v.subtotal)]];
  linhasDesconto(v).forEach(([a, b]) => linhasTot.push([a, '- ' + brl(b)]));
  if (v.frete) linhasTot.push(['Frete / montagem', brl(v.frete)]);
  let ty = y;
  doc.setFontSize(9.5);
  linhasTot.forEach(([a, b]) => { doc.setFont('helvetica', 'normal'); doc.setTextColor(...CINZA); doc.text(a, bx + 4, ty + 4); doc.setTextColor(31, 26, 46); doc.text(b, W - M - 4, ty + 4, { align: 'right' }); ty += 6; });
  doc.setFillColor(...ROXO); doc.roundedRect(bx, ty, 92, 11, 2, 2, 'F');
  doc.setTextColor(255, 255, 255); doc.setFont('helvetica', 'bold'); doc.setFontSize(11); doc.text('TOTAL', bx + 4, ty + 7.3);
  doc.setFontSize(13); doc.text(brl(v.total), W - M - 4, ty + 7.5, { align: 'right' });
  ty += 15;

  // Pagamento / entrega (esquerda)
  let ly = y;
  const info = (rot, val) => {
    titulo(rot, M, ly + 3);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(10); doc.setTextColor(31, 26, 46);
    const ls = doc.splitTextToSize(val, bx - M - 8);
    doc.text(ls, M, ly + 8); ly += 9 + ls.length * 4.6;
  };
  info('PAGAMENTO', pagTexto(v));
  info('ENTREGA', v.entrega.tipo === 'entrega' ? `${v.entrega.data ? fmtISO(v.entrega.data) : 'Data a combinar'} · ${v.entrega.endereco}` : 'Retirada na loja');
  if (v.vendedor) info('VENDEDOR', v.vendedor);
  y = Math.max(ly, ty) + 2;
  if (v.obs) {
    titulo('OBSERVAÇÕES', M, y + 3);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(10); doc.setTextColor(31, 26, 46);
    const ls = doc.splitTextToSize(v.obs, W - 2 * M); doc.text(ls, M, y + 8); y += 10 + ls.length * 4.6;
  }

  // Assinaturas
  const sy = Math.max(y + 22, 262);
  if (sy > 280) { doc.addPage(); }
  const syy = sy > 280 ? 40 : sy;
  doc.setDrawColor(...CINZA); doc.setLineWidth(0.3);
  doc.line(M, syy, M + 80, syy); doc.line(W - M - 80, syy, W - M, syy);
  doc.setFontSize(8); doc.setTextColor(...CINZA); doc.setFont('helvetica', 'normal');
  doc.text('Assinatura do cliente', M + 40, syy + 4, { align: 'center' });
  doc.text('Recebido em ____/____/______', W - M - 40, syy + 4, { align: 'center' });

  // Rodapé em todas as páginas
  const n = doc.getNumberOfPages();
  for (let p = 1; p <= n; p++) {
    doc.setPage(p);
    doc.setFillColor(...AZUL); doc.rect(0, 291, W, 6, 'F');
    doc.setFontSize(7.5); doc.setTextColor(...CINZA);
    doc.text(doc.splitTextToSize(c.rodapePdf || '', W - 2 * M), W / 2, 284, { align: 'center' });
    if (v.status === 'cancelada') {
      doc.saveGraphicsState(); doc.setGState(new doc.GState({ opacity: 0.15 }));
      doc.setTextColor(224, 71, 91); doc.setFont('helvetica', 'bold'); doc.setFontSize(80);
      doc.text('CANCELADA', W / 2, 170, { align: 'center', angle: 30 });
      doc.restoreGraphicsState();
    }
  }
  return doc;
}
function salvarPDF(v) { gerarPDF(v).save(nomeArquivo(v)); toast('PDF salvo na pasta Downloads.', 'ok'); }
function imprimir(v) {
  const doc = gerarPDF(v);
  doc.autoPrint();
  const w = window.open(doc.output('bloburl'), '_blank');
  if (!w) { // bloqueador de pop-up: imprime por um iframe escondido
    const f = document.createElement('iframe');
    f.style.cssText = 'position:fixed;width:0;height:0;border:0';
    f.src = doc.output('bloburl');
    f.onload = () => f.contentWindow.print();
    document.body.appendChild(f);
  }
}

function textoWhats(v) {
  const c = cfg(), L = [];
  const primeiro = (v.cliente.nome || '').trim().split(' ')[0];
  L.push(`*${c.nome.toUpperCase()}*`);
  L.push(`Olá${primeiro ? ', ' + primeiro : ''}! ${c.msgWhats}`);
  L.push('');
  L.push(`*Pedido nº ${v.numero}*`);
  L.push(`Data: ${fmtDateTime(v.criadoEm)}`);
  L.push('');
  L.push('*Itens:*');
  ordenarItens(v.itens).forEach(i => {
    const ex = [medTxt(i), i.cor].filter(Boolean).join(', ');
    L.push(`• ${i.qtd}x ${i.nome}${ex ? ' (' + ex + ')' : ''}: ${brl(i.qtd * i.preco)}`);
    if (i.conjuntoId) (i.componentes || []).forEach(c => { const e2 = [medTxt(c), c.cor].filter(Boolean).join(', '); L.push(`   - ${c.qtd}x ${c.nome}${e2 ? ' (' + e2 + ')' : ''}`); });
  });
  L.push('');
  L.push(`Subtotal: ${brl(v.subtotal)}`);
  linhasDesconto(v).forEach(([a, b]) => L.push(`${a}: - ${brl(b)}`));
  if (v.frete) L.push(`Frete/montagem: ${brl(v.frete)}`);
  L.push(`*Total: ${brl(v.total)}*`);
  L.push(`Pagamento: ${pagTexto(v)}`);
  L.push('');
  L.push(v.entrega.tipo === 'entrega' ? `*Entrega:* ${v.entrega.data ? fmtISO(v.entrega.data) : 'data a combinar'} - ${v.entrega.endereco}` : '*Retirada na loja*');
  if (v.obs) L.push(`Obs.: ${v.obs}`);
  if (v.status === 'cancelada') L.push('', '*PEDIDO CANCELADO*');
  L.push('');
  L.push('O PDF do pedido segue anexo.');
  L.push(c.rodapeWhats);
  return L.join('\n').replace(/ /g, ' ');
}
function urlWhats(num, texto) {
  const t = encodeURIComponent(texto), ph = num ? `phone=${num}&` : '';
  if (isMobile) return `https://api.whatsapp.com/send?${ph}text=${t}`;
  if (cfg().whatsAbrir === 'app') return `whatsapp://send?${ph}text=${t}`;
  return `https://web.whatsapp.com/send?${ph}text=${t}`;
}
/* Abre a conversa: o aplicativo instalado (whatsapp://) abre direto, sem deixar aba em branco */
function abrirWhats(url) {
  const a = document.createElement('a'); a.href = url; a.rel = 'noopener';
  if (!url.startsWith('whatsapp:')) a.target = isMobile ? '_blank' : 'whatsapp';
  document.body.appendChild(a); a.click(); a.remove();
}
// Entrega: vendas novas nascem "pendente" (a não ser que o cliente já tenha levado). Vendas antigas, sem o campo, contam como entregues.
const entregasPendentes = () => list('vendas').filter(v => v.status !== 'cancelada' && v.entregue === false);
function marcarEntrega(id, entregue) {
  const v = Store.data.vendas[id]; if (!v) return;
  save('vendas', { id, entregue, entregueEm: entregue ? Date.now() : null });
  toast(entregue ? `Pedido ${v.numero} marcado como entregue.` : `Pedido ${v.numero} voltou para entrega pendente.`, 'ok');
}
const entregaTag = v => v.status === 'cancelada' ? '<span class="muted small">—</span>'
  : v.entregue === false ? `<button class="tag yellow tag-btn" data-ent="${v.id}" data-val="1" title="Clique quando for entregue">${v.entrega?.tipo === 'entrega' ? 'Entregar' : 'Retirar'} · pendente</button>`
  : `<button class="tag ok tag-btn" data-ent="${v.id}" data-val="0" title="Clique para voltar a pendente">Entregue</button>`;
const vendasPendentes = () => list('vendas').filter(v => v.whatsStatus === 'pendente' && v.status !== 'cancelada');

function modalWhats(id) {
  const v = Store.data.vendas[id];
  const cli = Store.data.clientes[v.cliente.id] || v.cliente;
  const telCad = cli.telefone || '';
  const salvo = v.whatsNumero && waPhone(telCad) !== v.whatsNumero ? fmtPhone(v.whatsNumero) : '';
  const usarOutro = !telCad || !!salvo;
  const podeCompartilhar = !!(navigator.canShare && navigator.canShare({ files: [new File([''], 'a.pdf', { type: 'application/pdf' })] }));
  const m = openModal(`${mHead(`${ico('whats')} Enviar no WhatsApp`)}<div class="m-body">
    <p class="small muted" style="margin-bottom:10px">Pedido nº ${v.numero} · ${esc(v.cliente.nome)} · <b>${brl(v.total)}</b></p>
    <label class="opt"><input type="radio" name="waNum" value="cad" ${!usarOutro ? 'checked' : ''} ${!telCad ? 'disabled' : ''}>
      <div><b>Número do cadastro</b><br><span class="muted">${telCad ? esc(fmtPhone(telCad)) : 'Cliente sem telefone cadastrado'}</span></div></label>
    <label class="opt"><input type="radio" name="waNum" value="outro" ${usarOutro ? 'checked' : ''}>
      <div style="flex:1"><b>Outro número</b>
        <input class="in" id="waOutro" data-phone placeholder="(14) 99999-9999" value="${esc(salvo)}" inputmode="tel">
        <label class="small muted row" style="margin-top:6px;gap:6px"><input type="checkbox" id="waAtualiza"> Salvar este número no cadastro do cliente</label>
      </div></label>
    <label class="f" style="margin-top:6px">Mensagem (pode editar)<textarea class="in" id="waTexto" rows="9">${esc(v.whatsTexto || textoWhats(v))}</textarea></label>
    <p class="note blue small" style="margin-top:10px" id="waDica"></p>
  </div>
  <div class="m-foot">
    ${podeCompartilhar ? `<button class="btn" id="waShare">${ico('share')} Compartilhar PDF</button>` : ''}
    <button class="btn whats" id="waEnviar"></button>
  </div>`);
  const online = () => navigator.onLine;
  const atualizaBotao = () => {
    $('#waEnviar', m).innerHTML = online() ? `${ico('whats')} Abrir WhatsApp` : `${ico('clock')} Guardar para enviar depois`;
    $('#waDica', m).textContent = online()
      ? 'O PDF será baixado e a conversa abrirá com a mensagem pronta. No WhatsApp, arraste o PDF para a conversa (ou clique no clipe) e envie.'
      : 'Sem internet: a venda fica em “Aguardando WhatsApp”. Quando a internet voltar, abra Vendas e envie com um clique.';
  };
  atualizaBotao();
  const outro = $('#waOutro', m);
  outro.onfocus = () => { $('input[value=outro]', m).checked = true; };
  const numeroEscolhido = () => $('input[name=waNum]:checked', m)?.value === 'cad' ? telCad : outro.value;

  const registrar = (status) => {
    const num = waPhone(numeroEscolhido());
    const patch = { id, whatsStatus: status, whatsNumero: num, whatsTexto: $('#waTexto', m).value };
    if (status === 'enviado') patch.whatsEnviadoEm = Date.now();
    save('vendas', patch);
    if ($('#waAtualiza', m).checked && $('input[value=outro]', m).checked && Store.data.clientes[v.cliente.id]) save('clientes', { id: v.cliente.id, telefone: fmtPhone(outro.value) });
  };
  const valida = () => {
    const num = waPhone(numeroEscolhido());
    if (num.length < 12 || num.length > 13) { toast('Informe um número de WhatsApp válido com DDD.', 'erro'); outro.focus(); return null; }
    return num;
  };

  $('#waEnviar', m).onclick = () => {
    const num = valida(); if (!num) return;
    const texto = $('#waTexto', m).value;
    if (!online()) { registrar('pendente'); closeModal(); toast('Guardado em “Aguardando WhatsApp”. Envie quando a internet voltar.', 'aviso'); return; }
    // link comum (funciona também em navegadores que bloqueiam pop-up)
    abrirWhats(urlWhats(num, texto));
    gerarPDF(Store.data.vendas[id]).save(nomeArquivo(v));
    registrar('enviado');
    closeModal();
    toast('PDF baixado. Arraste o arquivo para a conversa do WhatsApp e envie.', 'ok');
  };
  if (podeCompartilhar) $('#waShare', m).onclick = async () => {
    const num = valida(); if (!num) return;
    const vv = Store.data.vendas[id];
    const file = new File([gerarPDF(vv).output('blob')], nomeArquivo(vv), { type: 'application/pdf' });
    try {
      await navigator.share({ files: [file], text: $('#waTexto', m).value });
      registrar('enviado'); closeModal();
    } catch (e) { if (e.name !== 'AbortError') toast('Não foi possível compartilhar: ' + e.message, 'erro'); }
  };
}

/* =========================================================
   TELA: VENDAS
   ========================================================= */
let fVendas = { busca: '', periodo: '30', status: 'todas' };
function pgVendas(el, params) {
  if (params.get('f') === 'pendente') fVendas.status = 'pendente';
  if (params.get('f') === 'entregas') { fVendas.status = 'entrega_pend'; fVendas.periodo = 'todos'; }
  el.innerHTML = `
    <div id="vAvisoEnt"></div>
    <div class="kpis" id="vKpis"></div>
    <div class="card">
      <div class="row">
        <div class="search">${ico('search')}<input class="in" id="vBusca" placeholder="Cliente, telefone ou nº do pedido" value="${esc(fVendas.busca)}"></div>
        <select class="in" id="vPeriodo" style="width:auto">
          ${[['hoje', 'Hoje'], ['7', 'Últimos 7 dias'], ['30', 'Últimos 30 dias'], ['mes', 'Este mês'], ['todos', 'Todo o período']].map(([v, t]) => `<option value="${v}" ${fVendas.periodo === v ? 'selected' : ''}>${t}</option>`).join('')}
        </select>
      </div>
      <div class="chips" id="vStatus"></div>
      <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Pedido</th><th>Data</th><th>Cliente</th><th class="hide-sm">Pagamento</th><th class="num">Total</th><th>Entrega</th><th class="hide-sm">WhatsApp</th></tr></thead><tbody id="vLista"></tbody></table></div>
    </div>`;
  $('#vBusca').oninput = e => { fVendas.busca = e.target.value; refreshVendas(); };
  $('#vPeriodo').onchange = e => { fVendas.periodo = e.target.value; refreshVendas(); };
  refreshVendas();
}
function filtraPeriodo(v) {
  const d = new Date(), hoje = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  switch (fVendas.periodo) {
    case 'hoje': return v.criadoEm >= hoje;
    case '7': return v.criadoEm >= hoje - 6 * 864e5;
    case '30': return v.criadoEm >= hoje - 29 * 864e5;
    case 'mes': return v.criadoEm >= new Date(d.getFullYear(), d.getMonth(), 1).getTime();
    default: return true;
  }
}
const whatsTag = v => v.status === 'cancelada' ? '<span class="tag zero">Cancelada</span>'
  : v.whatsStatus === 'enviado' ? '<span class="tag ok">Enviado</span>'
    : v.whatsStatus === 'pendente' ? '<span class="tag yellow">Aguardando</span>' : '<span class="tag">Não enviado</span>';
function refreshVendas() {
  if (!$('#vLista')) return;
  const pend = vendasPendentes().length;
  const pendEnt = entregasPendentes();
  $('#vAvisoEnt').innerHTML = pendEnt.length ? `<div class="note aviso-ent">
      <span>🚚 <b>${pendEnt.length} entrega${pendEnt.length > 1 ? 's' : ''} pendente${pendEnt.length > 1 ? 's' : ''}</b>${pendEnt.length ? ': ' + esc(pendEnt.slice(0, 3).map(v => v.cliente.nome.split(' ')[0]).join(', ')) + (pendEnt.length > 3 ? '…' : '') : ''}</span>
      <span class="row" style="gap:6px"><button class="btn sm" id="vVerEnt">Ver entregas pendentes</button><a class="btn sm primary" href="#itinerario">${ico('map')} Montar itinerário</a></span></div>` : '';
  if ($('#vVerEnt')) $('#vVerEnt').onclick = () => { fVendas.status = 'entrega_pend'; fVendas.periodo = 'todos'; if ($('#vPeriodo')) $('#vPeriodo').value = 'todos'; refreshVendas(); };
  $('#vStatus').innerHTML = [['todas', 'Todas'], ['entrega_pend', `Entregas pendentes${pendEnt.length ? ' (' + pendEnt.length + ')' : ''}`], ['pendente', `Aguardando WhatsApp${pend ? ' (' + pend + ')' : ''}`], ['nao_enviado', 'Não enviadas'], ['cancelada', 'Canceladas']]
    .map(([k, t]) => `<button class="chip ${fVendas.status === k ? 'on' : ''}" data-s="${k}">${t}</button>`).join('');
  $$('#vStatus .chip').forEach(b => b.onclick = () => { fVendas.status = b.dataset.s; refreshVendas(); });

  const q = norm(fVendas.busca), qd = digits(fVendas.busca);
  const base = list('vendas').filter(filtraPeriodo).filter(v => !q || norm(v.cliente.nome).includes(q) || v.numero.includes(fVendas.busca.trim()) || (qd.length >= 4 && digits(v.cliente.telefone).includes(qd)));
  const vs = base.filter(v => fVendas.status === 'todas' ? true
    : fVendas.status === 'entrega_pend' ? (v.status !== 'cancelada' && v.entregue === false)
    : fVendas.status === 'cancelada' ? v.status === 'cancelada'
      : v.status !== 'cancelada' && v.whatsStatus === fVendas.status).sort((a, b) => b.criadoEm - a.criadoEm);
  const validas = base.filter(v => v.status !== 'cancelada');
  const total = validas.reduce((s, v) => s + v.total, 0);
  const pecas = validas.reduce((s, v) => s + v.itens.reduce((a, i) => a + i.qtd, 0), 0);
  $('#vKpis').innerHTML = `
    <div class="kpi"><small>Vendas no período</small><b>${validas.length}</b></div>
    <div class="kpi"><small>Faturamento</small><b>${brl(total)}</b></div>
    <div class="kpi"><small>Ticket médio</small><b>${brl(validas.length ? total / validas.length : 0)}</b></div>
    <div class="kpi"><small>Peças vendidas</small><b>${pecas}</b></div>`;
  $('#vLista').innerHTML = vs.length ? vs.map(v => `
    <tr class="click" data-v="${v.id}">
      <td class="b">${v.numero}</td><td>${fmtDateTime(v.criadoEm)}</td>
      <td>${esc(v.cliente.nome)}<br><span class="small muted">${v.itens.length} item(ns)</span></td>
      <td class="hide-sm small">${esc(pagTexto(v))}</td>
      <td class="num b">${brl(v.total)}</td><td>${entregaTag(v)}</td><td class="hide-sm">${whatsTag(v)}</td>
    </tr>`).join('') : `<tr><td colspan="7" class="empty">Nenhuma venda encontrada.</td></tr>`;
  $$('#vLista [data-v]').forEach(r => r.onclick = () => modalVenda(r.dataset.v));
  $$('#vLista [data-ent]').forEach(b => b.onclick = e => { e.stopPropagation(); marcarEntrega(b.dataset.ent, b.dataset.val === '1'); });
}

function modalVenda(id) {
  const v = Store.data.vendas[id];
  const cancelada = v.status === 'cancelada';
  const m = openModal(`${mHead(`Pedido nº ${v.numero}`)}<div class="m-body">
    <div class="row" style="justify-content:space-between;margin-bottom:12px"><span class="muted">${fmtDateTime(v.criadoEm)}${v.vendedor ? ' · ' + esc(v.vendedor) : ''}</span>${whatsTag(v)}</div>
    <div class="cli-box" style="margin-bottom:12px"><div class="avatar">${esc(v.cliente.nome[0] || '?').toUpperCase()}</div><div><b>${esc(v.cliente.nome)}</b><span class="small muted">${esc(fmtPhone(v.cliente.telefone))}</span></div></div>
    <table class="tbl"><thead><tr><th>Produto</th><th class="num">Qtd</th><th class="num">Unit.</th><th class="num">Total</th></tr></thead><tbody>
      ${ordenarItens(v.itens).map(i => `<tr><td>${esc(i.nome)}<br><span class="small muted">${esc(subItem(i))}</span></td><td class="num">${i.qtd}</td><td class="num">${brl(i.preco)}</td><td class="num b">${brl(i.qtd * i.preco)}</td></tr>`).join('')}
    </tbody></table>
    <div class="totais">
      <div><span>Subtotal</span><span>${brl(v.subtotal)}</span></div>
      ${linhasDesconto(v).map(([a, b]) => `<div><span>${esc(a)}</span><span>− ${brl(b)}</span></div>`).join('')}
      ${v.frete ? `<div><span>Frete / montagem</span><span>${brl(v.frete)}</span></div>` : ''}
      <div class="tot"><span>Total</span><span>${brl(v.total)}</span></div>
    </div>
    <p><b>Pagamento:</b> ${esc(pagTexto(v))}</p>
    <p><b>Entrega:</b> ${v.entrega.tipo === 'entrega' ? `${v.entrega.data ? fmtISO(v.entrega.data) : 'a combinar'} · ${esc(v.entrega.endereco)}` : 'Retirada na loja'}
      ${cancelada ? '' : v.entregue === false ? ` · <span class="tag yellow">Pendente</span> <button class="btn sm" id="mvEnt" style="margin-left:6px">${ico('check')} Marcar como entregue</button>`
        : ` · <span class="tag ok">Entregue${v.entregueEm ? ' em ' + fmtDateTime(v.entregueEm) : ''}</span> <button class="btn sm" id="mvEnt" style="margin-left:6px">Voltar para pendente</button>`}</p>
    ${v.obs ? `<p><b>Obs.:</b> ${esc(v.obs)}</p>` : ''}
    ${v.whatsStatus === 'enviado' && v.whatsNumero ? `<p class="small muted" style="margin-top:6px">WhatsApp enviado para ${esc(fmtPhone(v.whatsNumero))} em ${fmtDateTime(v.whatsEnviadoEm || v.atualizadoEm)}</p>` : ''}
  </div>
  <div class="m-foot">
    ${!cancelada ? `<button class="btn danger" id="mvCancel" style="margin-right:auto">${ico('trash')} Cancelar venda</button>` : ''}
    <button class="btn" id="mvPrint">${ico('print')} Imprimir</button>
    <button class="btn dark" id="mvPdf">${ico('pdf')} PDF</button>
    <button class="btn whats" id="mvWa">${ico('whats')} WhatsApp</button>
  </div>`, { lg: true });
  $('#mvPdf', m).onclick = () => salvarPDF(Store.data.vendas[id]);
  $('#mvPrint', m).onclick = () => imprimir(Store.data.vendas[id]);
  $('#mvWa', m).onclick = () => modalWhats(id);
  if ($('#mvEnt', m)) $('#mvEnt', m).onclick = () => { marcarEntrega(id, Store.data.vendas[id].entregue === false); closeModal(); };
  if (!cancelada) $('#mvCancel', m).onclick = async () => {
    if (!await confirmar('Cancelar venda', `Cancelar o pedido nº ${v.numero}? Os produtos voltam para o estoque.`, { ok: 'Cancelar venda', perigo: true })) return;
    save('vendas', { id, status: 'cancelada', canceladaEm: Date.now() });
    pecasDaVenda(v.itens).forEach(b => {
      if (!Store.data.produtos[b.produtoId]) return;
      inc('produtos', b.produtoId, 'estoque', b.qtd);
      save('movimentos', { produtoId: b.produtoId, produtoNome: descProd(b.ref), tipo: 'cancelamento', qtd: b.qtd, obs: `Cancelamento da venda ${v.numero}`, vendaId: id });
    });
    closeModal(); toast('Venda cancelada e estoque devolvido.', 'ok');
  };
}

/* =========================================================
   TELA: ESTOQUE
   ========================================================= */
let fEst = { busca: '', baixo: false };
function pgEstoque(el) {
  el.innerHTML = `
    <div class="kpis" id="eKpis"></div>
    <div class="card" style="margin-bottom:16px">
      <div class="row" style="justify-content:space-between"><h3 style="margin:0">Conjuntos · edições especiais</h3><button class="btn" id="eNovoConj">${ico('plus')} Novo conjunto</button></div>
      <div class="tbl-wrap" style="margin-top:10px"><table class="tbl"><thead><tr><th>Conjunto</th><th>Itens</th><th class="num">Preço do conjunto</th><th class="num hide-sm">Separados</th><th class="num">Disponível</th></tr></thead><tbody id="eConj"></tbody></table></div>
    </div>
    <div class="card">
      <div class="row">
        <div class="search">${ico('search')}<input class="in" id="eBusca" placeholder="Buscar produto, medida, cor ou marca" value="${esc(fEst.busca)}"></div>
        <button class="btn sm" id="eAbrir">Abrir todos</button><button class="btn sm" id="eFechar">Fechar todos</button>
        <label class="row small" style="gap:6px"><input type="checkbox" id="eBaixo" ${fEst.baixo ? 'checked' : ''}> Só estoque baixo</label>
        <button class="btn primary" id="eNovo">${ico('plus')} Novo produto</button>
      </div>
      <div id="eLista" style="margin-top:12px"></div>
    </div>
    <div class="card" style="margin-top:16px"><h3>Últimas movimentações</h3>
      <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Data</th><th>Produto</th><th>Tipo</th><th class="num">Qtd</th><th class="hide-sm">Observação</th></tr></thead><tbody id="eMov"></tbody></table></div>
    </div>`;
  $('#eBusca').oninput = e => { fEst.busca = e.target.value; refreshEstoque(); };
  $('#eBaixo').onchange = e => { fEst.baixo = e.target.checked; refreshEstoque(); };
  $('#eNovo').onclick = () => modalProduto(null);
  $('#eNovoConj').onclick = () => modalConjunto(null);
  $('#eAbrir').onclick = () => { abertos.set('est', todosGrupos()); refreshEstoque(); };
  $('#eFechar').onclick = () => { abertos.set('est', new Set()); refreshEstoque(); };
  refreshEstoque();
}
function refreshEstoque() {
  if (!$('#eLista')) return;
  const todos = list('produtos');
  const baixos = todos.filter(p => p.ativo !== false && (Number(p.estoque) || 0) <= (Number(p.estoqueMin) || 0));
  $('#eKpis').innerHTML = `
    <div class="kpi"><small>Produtos cadastrados</small><b>${todos.length}</b></div>
    <div class="kpi"><small>Peças em estoque</small><b>${todos.reduce((s, p) => s + Math.max(0, Number(p.estoque) || 0), 0)}</b></div>
    <div class="kpi"><small>Valor em estoque (venda)</small><b>${brl(todos.reduce((s, p) => s + Math.max(0, Number(p.estoque) || 0) * (Number(p.preco) || 0), 0))}</b></div>
    <div class="kpi"><small>Estoque baixo / zerado</small><b style="color:${baixos.length ? 'var(--laranja)' : 'var(--verde)'}">${baixos.length}</b></div>`;
  const cjs = list('conjuntos').sort((a, b) => String(a.nome).localeCompare(String(b.nome), 'pt-BR', { numeric: true }));
  $('#eConj').innerHTML = cjs.length ? cjs.map(cj => { const d = dispConj(cj); return `<tr class="click" data-cj="${cj.id}">
      <td class="b" style="white-space:nowrap">${esc(cj.nome)}${cj.ativo === false ? ' <span class="tag">inativo</span>' : ''}</td><td class="small">${esc(resumoConj(cj)) || '<span class="tag zero">sem itens</span>'}</td>
      <td class="num b">${brl(cj.preco)}</td><td class="num hide-sm muted">${brl(precoSeparado(cj))}</td><td class="num"><span class="tag ${d <= 0 ? 'zero' : 'ok'}">${d}</span></td></tr>`; }).join('')
    : `<tr><td colspan="5" class="empty">Nenhum conjunto cadastrado.</td></tr>`;
  $$('#eConj [data-cj]').forEach(r => r.onclick = () => modalConjunto(r.dataset.cj));
  let ps = filtraProdutos(fEst.busca);
  if (fEst.baixo) ps = ps.filter(p => baixos.includes(p));
  const cab = thSort('nome', 'Produto') + thSort('medida', 'Medida') + thSort('cor', 'Cor') + thSort('preco', 'Preço', 'num') + thSort('estoque', 'Estoque', 'num') + '<th class="right">Atualizar estoque</th>';
  const linha = p => `<tr>
      <td><a href="javascript:void 0" data-edit="${p.id}" class="b" style="color:var(--roxo);text-decoration:none">${esc(p.nome)}</a>${p.ativo === false ? ' <span class="tag">inativo</span>' : ''}${p.marca ? `<br><span class="small muted">${esc(p.marca)}</span>` : ''}${parTag(p)}</td>
      <td class="small">${celMedida(p)}</td><td class="small">${esc(p.cor || '—')}</td>
      <td class="num">${celPreco(p) || '<span class="tag low">sem preço</span>'}</td>
      <td class="num">${stockTag(p)}</td>
      <td class="right" style="white-space:nowrap">
        <button class="btn sm icon" data-mv="-1" data-id="${p.id}" title="Tirar 1">−</button>
        <button class="btn sm icon" data-mv="1" data-id="${p.id}" title="Somar 1">+</button>
        <button class="btn sm" data-upd="${p.id}">Atualizar</button>
      </td></tr>`;
  const el = $('#eLista');
  el.innerHTML = htmlGrupos('est', ps, !!fEst.busca.trim() || fEst.baixo, cab, linha) || `<div class="empty">Nenhum produto encontrado.</div>`;
  $$('[data-edit]', el).forEach(a => a.onclick = () => modalProduto(a.dataset.edit));
  $$('[data-upd]', el).forEach(b => b.onclick = () => modalMovimento(b.dataset.upd));
  $$('[data-mv]', el).forEach(b => b.onclick = () => movimentar(b.dataset.id, +b.dataset.mv, b.dataset.mv > 0 ? 'entrada' : 'saida', 'Ajuste rápido'));
  ligarGrupos(el, 'est', refreshEstoque);
  ligarOrdenacao(el, refreshEstoque);

  const TIPOS = { venda: ['Venda', 'blue'], cancelamento: ['Cancelamento', 'yellow'], entrada: ['Entrada', 'ok'], saida: ['Saída', 'zero'], ajuste: ['Ajuste', ''], inicial: ['Cadastro', ''] };
  const movs = list('movimentos').sort((a, b) => b.criadoEm - a.criadoEm).slice(0, 40);
  $('#eMov').innerHTML = movs.length ? movs.map(mv => `<tr><td class="small">${fmtDateTime(mv.criadoEm)}</td><td>${esc(mv.produtoNome)}</td>
    <td><span class="tag ${(TIPOS[mv.tipo] || [])[1] || ''}">${(TIPOS[mv.tipo] || [mv.tipo])[0]}</span></td>
    <td class="num b" style="color:${mv.qtd < 0 ? 'var(--vermelho)' : 'var(--verde)'}">${mv.qtd > 0 ? '+' : ''}${mv.qtd}</td><td class="hide-sm small muted">${esc(mv.obs || '')}</td></tr>`).join('')
    : `<tr><td colspan="5" class="empty">Sem movimentações ainda.</td></tr>`;
}
function movimentar(pid, qtd, tipo, obs) {
  const p = Store.data.produtos[pid];
  if (!p || !qtd) return;
  inc('produtos', pid, 'estoque', qtd);
  save('movimentos', { produtoId: pid, produtoNome: descProd(p), tipo, qtd, obs: obs || '' });
}
function modalMovimento(pid) {
  const p = Store.data.produtos[pid];
  let tipo = 'entrada';
  const m = openModal(`${mHead('Atualizar estoque')}<div class="m-body">
    <p><b>${esc(p.nome)}</b> <span class="muted">${esc([p.medida, p.cor].filter(Boolean).join(' · '))}</span></p>
    <p class="small muted" style="margin-bottom:12px">Estoque atual: <b>${p.estoque || 0} un</b></p>
    <div class="seg" id="mvTipo" style="margin-bottom:12px"><button data-t="entrada" class="on">Entrada (+)</button><button data-t="saida">Saída (−)</button><button data-t="ajuste">Contagem (=)</button></div>
    <div class="grid2">
      <label class="f" id="mvLbl">Quantidade que chegou<input class="in" id="mvQtd" type="number" min="0" inputmode="numeric" autofocus></label>
      <label class="f">Observação<input class="in" id="mvObs" placeholder="Nota fiscal, fornecedor, avaria…"></label>
    </div>
    <p class="note blue" style="margin-top:12px" id="mvPrev">Novo estoque: ${p.estoque || 0} un</p>
  </div><div class="m-foot"><button class="btn" data-close>Cancelar</button><button class="btn primary" id="mvOk">Salvar</button></div>`);
  const atual = Number(p.estoque) || 0;
  const delta = () => { const q = parseInt($('#mvQtd', m).value) || 0; return tipo === 'entrada' ? q : tipo === 'saida' ? -q : q - atual; };
  const prev = () => { $('#mvPrev', m).textContent = `Novo estoque: ${atual + delta()} un`; };
  $$('#mvTipo button', m).forEach(b => b.onclick = () => {
    tipo = b.dataset.t; $$('#mvTipo button', m).forEach(x => x.classList.toggle('on', x === b));
    $('#mvLbl', m).firstChild.textContent = { entrada: 'Quantidade que chegou', saida: 'Quantidade que saiu', ajuste: 'Quantidade contada na loja' }[tipo];
    prev();
  });
  $('#mvQtd', m).oninput = prev;
  $('#mvOk', m).onclick = () => {
    if ($('#mvQtd', m).value === '') return toast('Informe a quantidade.', 'erro');
    const d = delta();
    if (!d) { closeModal(); return; }
    movimentar(pid, d, tipo, $('#mvObs', m).value || (tipo === 'ajuste' ? `Contagem: ${atual} → ${atual + d}` : ''));
    closeModal(); toast('Estoque atualizado.', 'ok');
  };
}
function modalProduto(id) {
  const p = id ? { ...Store.data.produtos[id], categoria: catDe(Store.data.produtos[id]) } : { categoria: 'colchao', ativo: true, estoque: 0, estoqueMin: 1 };
  const m = openModal(`${mHead(id ? 'Editar produto' : 'Novo produto')}<div class="m-body">
    <div class="grid2">
      <label class="f">Categoria<select class="in" id="pCat">${CATEGORIAS.map(c => `<option value="${c.id}" ${c.id === p.categoria ? 'selected' : ''}>${c.nome}</option>`).join('')}</select></label>
      <label class="f">Marca<input class="in" id="pMarca" value="${esc(p.marca || '')}" placeholder="Ex.: Ortobom"></label>
    </div>
    <label class="f" style="margin-top:10px">Nome do produto<input class="in" id="pNome" value="${esc(p.nome || '')}" placeholder="Ex.: Colchão Molas Ensacadas Pillow Top" autofocus></label>
    <div class="grid2" style="margin-top:10px">
      <label class="f" id="wrapMed">Medida<select class="in" id="pMed"></select></label>
      <label class="f">Cor (opcional)<input class="in" id="pCor" value="${esc(p.cor || '')}" placeholder="Ex.: branco"></label>
    </div>
    <div class="grid2" style="margin-top:10px">
      <label class="f">Preço de venda (R$, por peça)<input class="in" id="pPreco" inputmode="decimal" value="${p.preco ? money(p.preco) : ''}" placeholder="0,00"></label>
      <label class="f">Outros preços (opcional)<input class="in" id="pPrecos" value="${esc((p.precos || []).map(money).join('; '))}" placeholder="Ex.: 398,00; 450,00"></label>
    </div>
    <div class="grid2" style="margin-top:10px">
      <label class="f">Altura em cm (opcional)<input class="in" id="pAlt" type="number" min="0" value="${esc(p.altura || '')}" placeholder="Ex.: 17"></label>
    </div>
    <label class="row small" style="margin-top:10px;gap:6px"><input type="checkbox" id="pPar" ${(p.qtdVenda || 1) > 1 ? 'checked' : ''}> Vendido em par: cada clique adiciona 2 peças e o preço dobra (ex.: box bipartido)</label>
    <label class="row small" style="margin-top:8px;gap:6px"><input type="checkbox" id="pEnc" ${p.encomenda ? 'checked' : ''}> Sob encomenda: pode vender sem estoque (aparece como "encomenda")</label>
    <div class="grid3" style="margin-top:10px">
      <label class="f">Custo (opcional)<input class="in" id="pCusto" inputmode="decimal" value="${p.custo ? money(p.custo) : ''}" placeholder="0,00"></label>
      ${!id ? `<label class="f">Estoque inicial<input class="in" id="pEst" type="number" min="0" value="0"></label>` : `<label class="f">Estoque atual<input class="in" value="${p.estoque || 0}" disabled title="Use o botão Atualizar na lista"></label>`}
      <label class="f">Avisar quando ≤<input class="in" id="pMin" type="number" min="0" value="${p.estoqueMin ?? 1}"></label>
    </div>
    <label class="row small" style="margin-top:12px;gap:6px"><input type="checkbox" id="pAtivo" ${p.ativo !== false ? 'checked' : ''}> Produto ativo (aparece na tela de venda)</label>
  </div><div class="m-foot">
    ${id ? `<button class="btn danger" id="pDel" style="margin-right:auto">${ico('trash')} Excluir</button>` : ''}
    <button class="btn" data-close>Cancelar</button><button class="btn primary" id="pOk">Salvar</button></div>`);
  const preencherMedidas = () => {
    const cat = $('#pCat', m).value, ops = medidasDa(cat).map(medLabel), atual = $('#pMed', m).value || p.medida || '';
    if (atual && !ops.includes(atual) && !SEM_MEDIDA.includes(cat)) ops.push(atual);
    $('#wrapMed', m).classList.toggle('hidden', SEM_MEDIDA.includes(cat));
    $('#pMed', m).innerHTML = `<option value="">— sem medida —</option>` + ops.map(o => `<option ${o === atual ? 'selected' : ''}>${esc(o)}</option>`).join('');
  };
  $('#pCat', m).onchange = preencherMedidas; preencherMedidas();
  $('#pOk', m).onclick = () => {
    const nome = $('#pNome', m).value.trim();
    if (!nome) return toast('Informe o nome do produto.', 'erro');
    const doc = {
      id: id || undefined, nome, categoria: $('#pCat', m).value, marca: $('#pMarca', m).value.trim(), medida: SEM_MEDIDA.includes($('#pCat', m).value) ? '' : $('#pMed', m).value, cor: $('#pCor', m).value.trim(),
      preco: parseMoney($('#pPreco', m).value), custo: parseMoney($('#pCusto', m).value), estoqueMin: parseInt($('#pMin', m).value) || 0, ativo: $('#pAtivo', m).checked,
      altura: parseInt($('#pAlt', m).value) || '', qtdVenda: $('#pPar', m).checked ? 2 : 1, encomenda: $('#pEnc', m).checked,
      precos: $('#pPrecos', m).value.split(/[;\/|]+/).map(parseMoney).filter(v => v > 0)
    };
    if (!id) doc.estoque = 0;
    const nid = save('produtos', doc);
    const ini = !id ? parseInt($('#pEst', m).value) || 0 : 0;
    if (ini) movimentar(nid, ini, 'inicial', 'Estoque inicial');
    closeModal(); toast('Produto salvo.', 'ok');
  };
  if (id) $('#pDel', m).onclick = async () => {
    if (!await confirmar('Excluir produto', `Excluir “${esc(p.nome)}”? As vendas antigas continuam registradas. Se quiser só esconder da venda, desmarque “Produto ativo”.`, { ok: 'Excluir', perigo: true })) return;
    del('produtos', id); closeModal(); toast('Produto excluído.');
  };
}

function modalConjunto(id) {
  const cj = id ? JSON.parse(JSON.stringify(Store.data.conjuntos[id])) : { nome: '', preco: 0, itens: [], ativo: true };
  let itens = (cj.itens || []).map(c => ({ ...c }));
  const opcoes = sel => agruparProdutos(list('produtos')).map(g => `<optgroup label="${esc(g.nome)}">${g.itens.map(p =>
    `<option value="${p.id}" ${p.id === sel ? 'selected' : ''}>${esc([p.nome, medTxt(p), p.cor].filter(Boolean).join(' · '))} — ${precosDe(p).map(brl).join(' / ') || brl(0)}</option>`).join('')}</optgroup>`).join('');
  const m = openModal(`${mHead(id ? 'Editar conjunto' : 'Novo conjunto')}<div class="m-body">
    <div class="grid2">
      <label class="f">Nome do conjunto<input class="in" id="jNome" value="${esc(cj.nome)}" placeholder="Ex.: Conjunto 7" autofocus></label>
      <label class="f">Preço do conjunto (R$)<input class="in" id="jPreco" inputmode="decimal" value="${cj.preco ? money(cj.preco) : ''}" placeholder="0,00"></label>
    </div>
    <h3 class="small muted b" style="margin:14px 0 6px">PRODUTOS DO CONJUNTO</h3>
    <div id="jItens"></div>
    <button class="btn sm" id="jAdd" style="margin-top:6px">${ico('plus')} Adicionar produto</button>
    <p class="note blue small" id="jSoma" style="margin-top:12px"></p>
    <label class="row small" style="margin-top:10px;gap:6px"><input type="checkbox" id="jAtivo" ${cj.ativo !== false ? 'checked' : ''}> Conjunto ativo (aparece no atendimento)</label>
  </div><div class="m-foot">
    ${id ? `<button class="btn danger" id="jDel" style="margin-right:auto">${ico('trash')} Excluir</button>` : ''}
    <button class="btn" data-close>Cancelar</button><button class="btn primary" id="jOk">Salvar</button></div>`, { lg: true });
  const desenhar = () => {
    $('#jItens', m).innerHTML = itens.length ? itens.map((c, k) => `<div class="row" style="flex-wrap:nowrap;margin-bottom:6px">
      <select class="in" data-jp="${k}" style="flex:1">${!c.produtoId ? '<option value="">Escolha o produto…</option>' : ''}${opcoes(c.produtoId)}</select>
      ${(() => { const p = Store.data.produtos[c.produtoId]; const ps = p ? precosDe(p) : []; return ps.length > 1 ? `<select class="in" data-jpr="${k}" style="width:130px" title="Preço desta peça">${ps.map(v => `<option value="${v}" ${v === Number(c.preco ?? p.preco) ? 'selected' : ''}>${brl(v)}</option>`).join('')}</select>` : ''; })()}
      <input class="in" data-jq="${k}" type="number" min="1" value="${c.qtd}" style="width:70px" title="Quantidade">
      <button class="x" data-jr="${k}" title="Remover">${ico('x')}</button></div>`).join('') : '<p class="small muted">Nenhum produto ainda.</p>';
    $$('[data-jp]', m).forEach(e => e.onchange = () => { itens[e.dataset.jp].produtoId = e.value; delete itens[e.dataset.jp].preco; desenhar(); });
    $$('[data-jpr]', m).forEach(e => e.onchange = () => { itens[e.dataset.jpr].preco = +e.value; soma(); });
    $$('[data-jq]', m).forEach(e => e.onchange = () => { itens[e.dataset.jq].qtd = Math.max(1, parseInt(e.value) || 1); soma(); });
    $$('[data-jr]', m).forEach(e => e.onclick = () => { itens.splice(+e.dataset.jr, 1); desenhar(); });
    soma();
  };
  const soma = () => {
    const sep = itens.reduce((t, c) => t + c.qtd * (Number(c.preco ?? Store.data.produtos[c.produtoId]?.preco) || 0), 0);
    const pc = parseMoney($('#jPreco', m).value);
    $('#jSoma', m).textContent = `Comprando separado: ${brl(sep)}${pc ? ` · Preço do conjunto: ${brl(pc)}${sep > pc ? ` (desconto de ${brl(sep - pc)})` : ''}` : ''}`;
  };
  $('#jPreco', m).oninput = soma;
  $('#jAdd', m).onclick = () => { itens.push({ produtoId: '', qtd: 1 }); desenhar(); };
  desenhar();
  $('#jOk', m).onclick = () => {
    const nome = $('#jNome', m).value.trim(), preco = parseMoney($('#jPreco', m).value);
    const its = itens.filter(c => c.produtoId && Store.data.produtos[c.produtoId]);
    if (!nome) return toast('Informe o nome do conjunto.', 'erro');
    if (!its.length) return toast('Adicione pelo menos um produto.', 'erro');
    if (!preco) return toast('Informe o preço do conjunto.', 'erro');
    save('conjuntos', { id: id || undefined, nome, preco, itens: its.map(c => { const ps = precosDe(Store.data.produtos[c.produtoId]); const o = { produtoId: c.produtoId, qtd: c.qtd }; if (ps.length > 1) o.preco = Number(c.preco ?? ps[0]); return o; }), ativo: $('#jAtivo', m).checked });
    closeModal(); toast('Conjunto salvo.', 'ok');
  };
  if (id) $('#jDel', m).onclick = async () => {
    if (!await confirmar('Excluir conjunto', `Excluir “${esc(cj.nome)}”? Os produtos continuam cadastrados.`, { ok: 'Excluir', perigo: true })) return;
    del('conjuntos', id); closeModal(); toast('Conjunto excluído.');
  };
}

/* =========================================================
   TELA: CLIENTES
   ========================================================= */
let fCli = '';
function pgClientes(el) {
  el.innerHTML = `<div class="card">
    <div class="row"><div class="search">${ico('search')}<input class="in" id="cBusca" placeholder="Nome, telefone, CPF ou cidade" value="${esc(fCli)}"></div>
    <button class="btn primary" id="cNovo">${ico('plus')} Novo cliente</button></div>
    <div class="tbl-wrap" style="margin-top:12px"><table class="tbl"><thead><tr><th>Cliente</th><th>Telefone</th><th class="hide-sm">Cidade</th><th class="num">Compras</th><th class="num hide-sm">Total comprado</th></tr></thead><tbody id="cLista"></tbody></table></div></div>`;
  $('#cBusca').oninput = e => { fCli = e.target.value; refreshClientes(); };
  $('#cNovo').onclick = () => modalCliente(null);
  refreshClientes();
}
function comprasDe(cid) { return list('vendas').filter(v => v.cliente.id === cid && v.status !== 'cancelada').sort((a, b) => b.criadoEm - a.criadoEm); }
function refreshClientes() {
  if (!$('#cLista')) return;
  const q = norm(fCli), qd = digits(fCli);
  const cs = list('clientes').filter(c => !q || norm(`${c.nome} ${c.cidade}`).includes(q) || (qd.length >= 3 && (digits(c.telefone).includes(qd) || digits(c.cpf).includes(qd))))
    .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
  $('#cLista').innerHTML = cs.length ? cs.map(c => { const cp = comprasDe(c.id); return `
    <tr class="click" data-c="${c.id}"><td class="b">${esc(c.nome)}</td><td>${esc(fmtPhone(c.telefone))}</td><td class="hide-sm">${esc(c.cidade || '')}</td>
    <td class="num">${cp.length}</td><td class="num hide-sm">${brl(cp.reduce((s, v) => s + v.total, 0))}</td></tr>`; }).join('')
    : `<tr><td colspan="5" class="empty">Nenhum cliente encontrado.</td></tr>`;
  $$('#cLista [data-c]').forEach(r => r.onclick = () => modalCliente(r.dataset.c, { mostrarHistorico: true }));
}
function modalCliente(id, { nomeInicial = '', telInicial = '', aoSalvar, mostrarHistorico } = {}) {
  const c = id ? Store.data.clientes[id] : { nome: nomeInicial, telefone: telInicial, cidade: cfg().cidade };
  const compras = id && mostrarHistorico ? comprasDe(id) : [];
  const m = openModal(`${mHead(id ? 'Cliente' : 'Novo cliente')}<div class="m-body">
    <label class="f">Nome completo<input class="in" id="cNome" value="${esc(c.nome || '')}" autofocus></label>
    <div class="grid2" style="margin-top:10px">
      <label class="f">Telefone / WhatsApp<input class="in" id="cTel" data-phone inputmode="tel" value="${esc(fmtPhone(c.telefone))}" placeholder="(14) 99999-9999"></label>
      <label class="f">CPF (opcional)<input class="in" id="cCpf" inputmode="numeric" value="${esc(c.cpf || '')}"></label>
    </div>
    <label class="f" style="margin-top:10px">Endereço<input class="in" id="cEnd" value="${esc(c.endereco || '')}" placeholder="Rua, número, complemento"></label>
    <div class="grid2" style="margin-top:10px">
      <label class="f">Bairro<input class="in" id="cBairro" value="${esc(c.bairro || '')}"></label>
      <label class="f">Cidade<input class="in" id="cCid" value="${esc(c.cidade || '')}"></label>
    </div>
    <label class="f" style="margin-top:10px">Observação<input class="in" id="cObs" value="${esc(c.obs || '')}"></label>
    ${mostrarHistorico ? `<div class="divider"></div><h3 class="small muted b" style="margin-bottom:6px">HISTÓRICO DE COMPRAS (${compras.length})</h3>
      ${compras.length ? `<table class="tbl">${compras.map(v => `<tr class="click" data-v="${v.id}"><td>${fmtDate(v.criadoEm)}</td><td>${v.itens.map(i => `${i.qtd}x ${esc(i.nome)}`).join(', ')}</td><td class="num b">${brl(v.total)}</td></tr>`).join('')}</table>` : '<p class="small muted">Nenhuma compra ainda.</p>'}` : ''}
  </div><div class="m-foot">
    ${id ? `<button class="btn danger" id="cDel" style="margin-right:auto">${ico('trash')}</button>` : ''}
    ${id && mostrarHistorico ? `<button class="btn" id="cVender">${ico('cart')} Novo atendimento</button>` : ''}
    <button class="btn" data-close>Cancelar</button><button class="btn primary" id="cOk">Salvar</button></div>`);
  $$('[data-v]', m).forEach(r => r.onclick = () => modalVenda(r.dataset.v));
  const coletar = () => ({ id: id || undefined, nome: $('#cNome', m).value.trim(), telefone: fmtPhone($('#cTel', m).value), cpf: $('#cCpf', m).value.trim(), endereco: $('#cEnd', m).value.trim(), bairro: $('#cBairro', m).value.trim(), cidade: $('#cCid', m).value.trim(), obs: $('#cObs', m).value.trim() });
  $('#cOk', m).onclick = () => {
    const d = coletar();
    if (!d.nome) return toast('Informe o nome do cliente.', 'erro');
    const tel = digits(d.telefone);
    if (tel && tel.length < 10) return toast('Telefone incompleto: use DDD + número.', 'erro');
    const dup = tel && list('clientes').find(x => x.id !== id && digits(x.telefone) === tel);
    if (dup) toast(`Aviso: o telefone já está no cadastro de ${dup.nome}.`, 'aviso');
    const nid = save('clientes', d);
    closeModal(); toast('Cliente salvo.', 'ok');
    aoSalvar ? aoSalvar(nid) : (paginaAtual === 'venda' && renderCliente());
  };
  if (id && mostrarHistorico) $('#cVender', m).onclick = () => { closeModal(); venda.clienteId = id; salvarRascunho(); location.hash = 'venda'; renderPage(); };
  if (id) $('#cDel', m).onclick = async () => {
    if (!await confirmar('Excluir cliente', `Excluir o cadastro de ${esc(c.nome)}? As vendas dele continuam no histórico.`, { ok: 'Excluir', perigo: true })) return;
    del('clientes', id); closeModal();
    if (venda.clienteId === id) { venda.clienteId = null; salvarRascunho(); }
  };
}

/* =========================================================
   TELA: MENSAGENS
   Envia orçamento ou recado no WhatsApp na hora do atendimento
   e deixa o telefone registrado (em Clientes) para mensagens depois.
   ========================================================= */
const MODELOS_MSG = {
  orcamento: 'Orçamento do atendimento atual',
  retorno: 'Retorno de orçamento',
  livre: 'Mensagem livre'
};
let msgForm = { tel: '', nome: '', interesse: '', modelo: 'orcamento', texto: '', clienteId: null, editado: false };
let fMsg = '';

const enderecoLoja = () => { const c = cfg(); return [c.endereco || 'Rua São Luiz, 1024', c.cidade || 'Marília/SP'].filter(Boolean).join(' · '); };
const primeiroNome = n => String(n || '').trim().split(/\s+/)[0] || '';
const resumoItens = itens => ordenarItens(itens).flatMap(i => i.conjuntoId ? (i.componentes || []).map(k => ({ ...k, qtd: k.qtd * i.qtd })) : [i])
  .map(i => `${i.qtd > 1 ? i.qtd + 'x ' : ''}${i.nome}${i.medida ? ' ' + i.medida : ''}`).join(' + ');

function textoOrcamento(nome) {
  const c = cfg(), t = calcTotais(venda), L = [];
  const pn = primeiroNome(nome);
  L.push(`*${c.nome.toUpperCase()} COLCHÕES*`.replace('COLCHÕES COLCHÕES', 'COLCHÕES'));
  L.push(`Olá${pn ? ', ' + pn : ''}! Segue o orçamento que conversamos aqui na loja:`);
  L.push('');
  ordenarItens(venda.itens).forEach(i => {
    const ex = [medTxt(i), i.cor].filter(Boolean).join(', ');
    L.push(i.conjuntoId ? `• ${i.qtd}x Conjunto especial: ${brl(i.qtd * i.preco)}` : `• ${i.qtd}x ${i.nome}${ex ? ' (' + ex + ')' : ''}: ${brl(i.qtd * i.preco)}`);
    if (i.conjuntoId) (i.componentes || []).forEach(k => { const e2 = [medTxt(k), k.cor].filter(Boolean).join(', '); L.push(`   - ${k.qtd}x ${k.nome}${e2 ? ' (' + e2 + ')' : ''}`); });
  });
  L.push('');
  if (t.descontoValor || venda.frete) L.push(`Subtotal: ${brl(t.subtotal)}`);
  if (t.valorCadeia) L.push(`Desconto ${t.cadeiaTxt}: - ${brl(t.valorCadeia)}`);
  if (t.descontoExtra) L.push(`Desconto extra: - ${brl(t.descontoExtra)}`);
  if (venda.frete) L.push(`Frete/montagem: ${brl(venda.frete)}`);
  L.push(`*Total: ${brl(t.total)}*`);
  L.push(`Pagamento: ${pagTextoBase({ pagamento: venda.pagamento, parcelas: PARCELAVEL.includes(venda.pagamento) ? venda.parcelas : 1, pagamentos: pagDividido(venda) ? venda.pagamentos : [], total: t.total })}`);
  if (venda.obs) L.push(`Obs.: ${venda.obs}`);
  L.push('');
  L.push('Valores sujeitos à disponibilidade de estoque.');
  if (venda.vendedor) L.push(`Atendimento: ${venda.vendedor}`);
  L.push(`📍 ${enderecoLoja()}`);
  L.push('Qualquer dúvida é só responder aqui. Bons sonhos! 🌙');
  return L.join('\n');
}
function textoModelo(modelo, nome, cli) {
  const pn = primeiroNome(nome), loja = `${cfg().nome} Colchões`.replace('Colchões Colchões', 'Colchões');
  if (modelo === 'orcamento') return venda.itens.length ? textoOrcamento(nome) : '';
  if (modelo === 'retorno') {
    const orc = cli && cli.ultimoOrcamento ? ` do ${cli.ultimoOrcamento.resumo}` : '';
    return `Olá${pn ? ', ' + pn : ''}! Aqui é da ${loja} 🌙\nPassando para saber se ficou alguma dúvida sobre o orçamento${orc}.\nSe quiser, separo o seu e já combinamos a entrega. É só responder aqui!`;
  }
  return `Olá${pn ? ', ' + pn : ''}! Aqui é da ${loja} 🌙\n`;
}
const clientePorTelefone = tel => { const d = digits(tel); return d.length >= 10 ? list('clientes').find(c => digits(c.telefone) === d) : null; };

function prepararMensagem({ clienteId = null, modelo } = {}) {
  const c = clienteId ? Store.data.clientes[clienteId] : null;
  msgForm = { tel: c ? fmtPhone(c.telefone) : '', nome: c ? c.nome : '', interesse: c ? (c.interesse || '') : '', modelo: modelo || (venda.itens.length ? 'orcamento' : 'livre'), texto: '', clienteId, editado: false };
}

function pgMensagens(el, params) {
  if (params.get('orc') === '1') {
    prepararMensagem({ clienteId: venda.clienteId && Store.data.clientes[venda.clienteId] ? venda.clienteId : null, modelo: 'orcamento' });
    history.replaceState(null, '', '#mensagens');
  }
  if (msgForm.modelo === 'orcamento' && !venda.itens.length && !msgForm.editado) msgForm.modelo = 'livre';
  el.innerHTML = `
  <div class="msg-grid">
    <section class="card">
      <h3 style="margin-bottom:10px">${ico('whats')} Nova mensagem</h3>
      <div class="grid2">
        <label class="f">Telefone / WhatsApp do cliente<input class="in" id="mTel" data-phone inputmode="tel" placeholder="(14) 99999-9999" value="${esc(msgForm.tel)}"></label>
        <label class="f">Nome (opcional)<input class="in" id="mNome" placeholder="Nome do cliente" value="${esc(msgForm.nome)}"></label>
      </div>
      <p class="small" id="mAchado" style="min-height:18px;margin:6px 0 0"></p>
      <label class="f" style="margin-top:6px">Interesse (opcional)<input class="in" id="mInt" placeholder="Ex.: colchão casal de molas, box baú" value="${esc(msgForm.interesse)}"></label>
      <div class="chips" id="mModelos" style="margin:12px 0 8px"></div>
      <div id="mOrcInfo"></div>
      <label class="f">Mensagem (pode editar)<textarea class="in" id="mTexto" rows="12"></textarea></label>
      <div class="row" style="margin-top:12px;justify-content:flex-end">
        <button class="btn" id="mSalvar">${ico('check')} Só salvar o contato</button>
        <button class="btn whats" id="mEnviar">${ico('whats')} Salvar e abrir WhatsApp</button>
      </div>
      <p class="note blue small" style="margin-top:10px">O telefone fica salvo em Clientes. Depois é só achar o contato na lista ao lado e tocar em “Mensagem”.</p>
    </section>
    <section class="card">
      <h3 style="margin-bottom:10px">Contatos registrados</h3>
      <div class="search">${ico('search')}<input class="in" id="mBusca" placeholder="Nome, telefone ou interesse" value="${esc(fMsg)}"></div>
      <div class="tbl-wrap" style="margin-top:10px"><table class="tbl"><thead><tr><th>Contato</th><th class="hide-sm">Última mensagem</th><th></th></tr></thead><tbody id="mLista"></tbody></table></div>
    </section>
  </div>`;

  const tel = $('#mTel'), nome = $('#mNome'), inte = $('#mInt'), txt = $('#mTexto');
  const atualizaAchado = () => {
    const c = clientePorTelefone(tel.value);
    msgForm.clienteId = c ? c.id : null;
    $('#mAchado').innerHTML = c ? `<span class="tag ok">Já registrado</span> ${esc(c.nome)}${c.ultimaMensagemEm ? ` · última mensagem em ${fmtDate(c.ultimaMensagemEm)}` : ''}` : '';
    if (c && !nome.value.trim() && !/^\(\d/.test(c.nome)) { nome.value = c.nome; msgForm.nome = c.nome; }
    if (c && !inte.value.trim() && c.interesse) { inte.value = c.interesse; msgForm.interesse = c.interesse; }
  };
  const refazTexto = (forcar = false) => {
    if (msgForm.editado && !forcar) return;
    msgForm.texto = textoModelo(msgForm.modelo, nome.value, Store.data.clientes[msgForm.clienteId]);
    msgForm.editado = false;
    txt.value = msgForm.texto;
  };
  const renderModelos = () => {
    $('#mModelos').innerHTML = Object.entries(MODELOS_MSG).map(([k, t]) => `<button class="chip ${msgForm.modelo === k ? 'on' : ''}" data-mod="${k}">${t}</button>`).join('');
    $$('#mModelos [data-mod]').forEach(b => b.onclick = () => { msgForm.modelo = b.dataset.mod; renderModelos(); refazTexto(true); });
    const t = calcTotais(venda);
    $('#mOrcInfo').innerHTML = msgForm.modelo !== 'orcamento' ? ''
      : venda.itens.length
        ? `<p class="note small" style="margin-bottom:8px">Usando os itens do atendimento aberto: <b>${esc(resumoItens(venda.itens))}</b> · ${brl(t.total)}. Para mudar itens, desconto ou parcelas, ajuste em <a href="#venda">Atendimento</a>.</p>`
        : `<p class="note small" style="margin-bottom:8px">Nenhum item no atendimento. Adicione os produtos em <a href="#venda">Atendimento</a> e volte aqui, ou escolha outro modelo.</p>`;
  };

  tel.oninput = () => { msgForm.tel = tel.value; atualizaAchado(); };
  tel.onchange = () => refazTexto();
  nome.oninput = () => { msgForm.nome = nome.value; refazTexto(); };
  inte.oninput = () => { msgForm.interesse = inte.value; };
  txt.oninput = () => { msgForm.texto = txt.value; msgForm.editado = true; };
  $('#mBusca').oninput = e => { fMsg = e.target.value; refreshMensagens(); };
  $('#mSalvar').onclick = () => enviarMensagem(false);
  $('#mEnviar').onclick = () => enviarMensagem(true);

  atualizaAchado(); renderModelos();
  if (msgForm.texto && msgForm.editado) txt.value = msgForm.texto; else refazTexto(true);
  refreshMensagens();
}

function registrarContato() {
  const d = digits(msgForm.tel);
  if (d.length < 10 || d.length > 11) { toast('Informe o telefone com DDD.', 'erro'); $('#mTel')?.focus(); return null; }
  const existente = clientePorTelefone(msgForm.tel);
  const nome = msgForm.nome.trim();
  const patch = { telefone: fmtPhone(msgForm.tel) };
  if (existente) patch.id = existente.id;
  if (nome) patch.nome = nome; else if (!existente) patch.nome = fmtPhone(msgForm.tel);
  if (msgForm.interesse.trim()) patch.interesse = msgForm.interesse.trim();
  if (!existente) { patch.origem = 'mensagens'; patch.cidade = cfg().cidade; }
  return save('clientes', patch);
}

function enviarMensagem(comWhats) {
  const id = registrarContato(); if (!id) return;
  const c = Store.data.clientes[id];
  if (!comWhats) { toast('Contato salvo em Clientes.', 'ok'); refreshMensagens(); return; }
  const texto = ($('#mTexto')?.value || '').trim();
  if (!texto) return toast('Escreva a mensagem.', 'erro');
  const agora = Date.now();
  const hist = [{ em: agora, tipo: msgForm.modelo, texto }, ...(c.mensagens || [])].slice(0, 20);
  const patch = { id, mensagens: hist };
  if (msgForm.modelo === 'orcamento' && venda.itens.length) patch.ultimoOrcamento = { em: agora, resumo: resumoItens(venda.itens), total: calcTotais(venda).total };
  if (!navigator.onLine) {
    save('clientes', { ...patch, msgPendente: texto, msgPendenteEm: agora });
    toast('Sem internet: contato salvo e mensagem guardada. Envie pela lista quando a internet voltar.', 'aviso');
    prepararMensagem(); renderPage(); return;
  }
  save('clientes', { ...patch, ultimaMensagemEm: agora, msgPendente: '' });
  abrirWhats(urlWhats(waPhone(c.telefone), texto));
  toast('Contato salvo. Conversa aberta no WhatsApp.', 'ok');
  prepararMensagem(); renderPage();
}

function refreshMensagens() {
  const box = $('#mLista'); if (!box) return;
  const q = norm(fMsg), qd = digits(fMsg);
  const cs = list('clientes').filter(c => digits(c.telefone).length >= 10)
    .filter(c => !q || norm(`${c.nome} ${c.interesse || ''}`).includes(q) || (qd.length >= 3 && digits(c.telefone).includes(qd)))
    .sort((a, b) => (b.msgPendente ? 1 : 0) - (a.msgPendente ? 1 : 0) || (b.ultimaMensagemEm || b.criadoEm || 0) - (a.ultimaMensagemEm || a.criadoEm || 0))
    .slice(0, 300);
  box.innerHTML = cs.length ? cs.map(c => `<tr>
      <td><b>${esc(c.nome)}</b><br><span class="small muted">${esc(fmtPhone(c.telefone))}${c.interesse ? ' · ' + esc(c.interesse) : ''}</span>
        ${c.ultimoOrcamento ? `<br><span class="small">Orçamento: ${esc(c.ultimoOrcamento.resumo)} · ${brl(c.ultimoOrcamento.total)}</span>` : ''}</td>
      <td class="hide-sm small">${c.msgPendente ? '<span class="tag yellow">Aguardando envio</span>' : c.ultimaMensagemEm ? fmtDateTime(c.ultimaMensagemEm) : '<span class="muted">—</span>'}</td>
      <td class="num"><button class="btn sm whats" data-msg="${c.id}">${ico('whats')} ${c.msgPendente ? 'Enviar' : 'Mensagem'}</button></td></tr>`).join('')
    : `<tr><td colspan="3" class="empty">Nenhum contato com telefone ainda.</td></tr>`;
  $$('[data-msg]', box).forEach(b => b.onclick = () => {
    const c = Store.data.clientes[b.dataset.msg];
    prepararMensagem({ clienteId: c.id, modelo: c.msgPendente ? 'livre' : (c.ultimoOrcamento ? 'retorno' : 'livre') });
    if (c.msgPendente) { msgForm.texto = c.msgPendente; msgForm.editado = true; }
    renderPage();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
}

/* =========================================================
   TELA: CALCULADORA (clique ou teclado do computador)
   ========================================================= */
const Calc = { acc: null, op: null, cur: '0', novo: true, fita: [] };
const OPS = { '+': '+', '-': '−', '*': '×', '/': '÷' };
const r10 = n => Math.round(n * 1e10) / 1e10;
const calcFmt = s => {
  if (s === 'Erro') return s;
  const neg = s.startsWith('-'); let [i, d] = s.replace('-', '').split('.');
  i = (i || '0').replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return (neg ? '-' : '') + i + (d !== undefined ? ',' + d : '');
};
const calcNum = () => parseFloat(Calc.cur) || 0;
const calcStr = n => (!isFinite(n) ? 'Erro' : String(r10(n)));
function calcAplica(a, op, b) {
  switch (op) { case '+': return a + b; case '-': return a - b; case '*': return a * b; case '/': return b === 0 ? NaN : a / b; }
  return b;
}
function calcTecla(k) {
  if (Calc.cur === 'Erro' && k !== 'C') calcTecla('C');
  if (/^\d$/.test(k)) {
    if (Calc.novo) { Calc.cur = k; Calc.novo = false; }
    else if (Calc.cur.replace(/[-.]/g, '').length < 15) Calc.cur = Calc.cur === '0' ? k : (Calc.cur === '-0' ? '-' + k : Calc.cur + k);
  } else if (k === '.') {
    if (Calc.novo) { Calc.cur = '0.'; Calc.novo = false; }
    else if (!Calc.cur.includes('.')) Calc.cur += '.';
  } else if (k === 'back') {
    if (Calc.novo) return calcRender();
    Calc.cur = Calc.cur.length > 1 && Calc.cur !== '-0' ? Calc.cur.slice(0, -1) : '0';
    if (Calc.cur === '-') Calc.cur = '0';
  } else if (k === 'C') {
    Object.assign(Calc, { acc: null, op: null, cur: '0', novo: true });
  } else if (k === 'CE') {
    Calc.cur = '0'; Calc.novo = true;
  } else if (k === 'neg') {
    Calc.cur = Calc.cur.startsWith('-') ? Calc.cur.slice(1) : (Calc.cur === '0' ? '0' : '-' + Calc.cur);
  } else if (OPS[k]) {
    if (Calc.op && !Calc.novo) {
      const res = calcAplica(Calc.acc, Calc.op, calcNum());
      Calc.fita.unshift(`${calcFmt(calcStr(Calc.acc))} ${OPS[Calc.op]} ${calcFmt(Calc.cur)} = ${calcFmt(calcStr(res))}`);
      Calc.cur = calcStr(res);
    }
    Calc.acc = calcNum(); Calc.op = k; Calc.novo = true;
  } else if (k === '%') {
    // como calculadora de balcão: 1000 − 10% = 900; 1000 + 10% = 1100; 1000 × 10% = 100
    const b = calcNum(), a = Calc.acc;
    let res, txt;
    if (Calc.op === '+' || Calc.op === '-') { const parte = a * b / 100; res = calcAplica(a, Calc.op, parte); txt = `${calcFmt(calcStr(a))} ${OPS[Calc.op]} ${calcFmt(calcStr(b))}% (${calcFmt(calcStr(parte))})`; }
    else if (Calc.op === '*') { res = a * b / 100; txt = `${calcFmt(calcStr(b))}% de ${calcFmt(calcStr(a))}`; }
    else if (Calc.op === '/') { res = b === 0 ? NaN : a / (b / 100); txt = `${calcFmt(calcStr(a))} ÷ ${calcFmt(calcStr(b))}%`; }
    else { res = b / 100; txt = `${calcFmt(calcStr(b))}%`; }
    Calc.fita.unshift(`${txt} = ${calcFmt(calcStr(res))}`);
    Object.assign(Calc, { cur: calcStr(res), acc: null, op: null, novo: true });
  } else if (k === '=') {
    if (Calc.op) {
      const b = calcNum(), res = calcAplica(Calc.acc, Calc.op, b);
      Calc.fita.unshift(`${calcFmt(calcStr(Calc.acc))} ${OPS[Calc.op]} ${calcFmt(calcStr(b))} = ${calcFmt(calcStr(res))}`);
      Object.assign(Calc, { cur: calcStr(res), acc: null, op: null, novo: true });
    }
  }
  Calc.fita = Calc.fita.slice(0, 30);
  calcRender();
}
function calcRender() {
  const d = $('#calcVisor'); if (!d) return;
  d.textContent = calcFmt(Calc.cur);
  d.style.fontSize = Calc.cur.length > 12 ? '17px' : Calc.cur.length > 9 ? '21px' : '';
  $('#calcConta').textContent = Calc.op ? `${calcFmt(calcStr(Calc.acc))} ${OPS[Calc.op]}` : (Calc.fita[0] || '');
}
/* Calculadora fixa na barra roxa do menu. O teclado vai para ela depois de clicar nela. */
let calcAtiva = false;
function ativarCalc(on) { calcAtiva = on; $('#calcBox')?.classList.toggle('ativa', on); }
function montarCalc() {
  const box = $('#calcBox'); if (!box || box.dataset.ok) return;
  box.dataset.ok = '1';
  const T = [
    ['C', 'C', 'fn'], ['back', '⌫', 'fn'], ['%', '%', 'op'], ['/', '÷', 'op'],
    ['7', '7'], ['8', '8'], ['9', '9'], ['*', '×', 'op'],
    ['4', '4'], ['5', '5'], ['6', '6'], ['-', '−', 'op'],
    ['1', '1'], ['2', '2'], ['3', '3'], ['+', '+', 'op'],
    ['neg', '±', 'fn'], ['0', '0'], ['.', ',', ''], ['=', '=', 'eq']
  ];
  box.innerHTML = `<div class="calc-tit">${ico('calc')} Calculadora <span class="calc-dica">clique e use o teclado</span><button type="button" class="calc-fechar" data-calc-fechar title="Fechar">${ico('x')}</button></div>
    <div class="calc-tela" id="calcTela" title="Clique para copiar o resultado"><small id="calcConta"></small><div id="calcVisor">0</div></div>
    <div class="calc-teclas">${T.map(([k, t, c = '']) => `<button type="button" class="ck ${c}" data-k="${k}">${t}</button>`).join('')}</div>`;
  $$('[data-k]', box).forEach(b => b.onclick = () => calcTecla(b.dataset.k));
  $('#calcTela').onclick = async () => {
    const t = calcFmt(Calc.cur);
    try { await navigator.clipboard.writeText(t); toast('Copiado: ' + t, 'ok'); } catch { }
  };
  $('[data-calc-fechar]', box).onclick = e => { e.stopPropagation(); box.classList.remove('aberta'); ativarCalc(false); };
  calcRender();
}
document.addEventListener('mousedown', e => ativarCalc(!!e.target.closest('#calcBox')), true);
document.addEventListener('focusin', e => { if (!e.target.closest('#calcBox')) ativarCalc(false); });
document.addEventListener('keydown', e => {
  if (!calcAtiva || e.ctrlKey || e.metaKey || e.altKey || modais.length) return;
  if (e.target.matches('input, textarea, select')) return;
  const mapa = { Enter: '=', '=': '=', Backspace: 'back', Delete: 'CE', Escape: 'C', ',': '.', '.': '.', '+': '+', '-': '-', '*': '*', x: '*', X: '*', '/': '/', '%': '%' };
  const k = /^\d$/.test(e.key) ? e.key : mapa[e.key];
  if (!k) return;
  e.preventDefault();
  calcTecla(k);
  const b = $(`#calcBox .ck[data-k="${CSS.escape(k)}"]`);
  if (b) { b.classList.add('pressed'); setTimeout(() => b.classList.remove('pressed'), 120); }
});

/* =========================================================
   TELA: ITINERÁRIO DAS ENTREGAS
   Monta a rota no Google Maps saindo da loja. Pode puxar as entregas
   pendentes do sistema e organizar pela menor distância.
   ========================================================= */
const ORIGEM_PADRAO = 'Rua São Luiz, 1024, Marília - SP';
let itin = (() => { try { return JSON.parse(localStorage.getItem('db_itin')) || null; } catch { return null; } })() || { origem: '', paradas: [], voltar: true };
const salvarItin = () => localStorage.setItem('db_itin', JSON.stringify(itin));
const origemItin = () => (itin.origem || '').trim() || ((cfg().endereco || '').trim() ? [cfg().endereco, cfg().cidade].filter(Boolean).join(', ') : ORIGEM_PADRAO);
const comCidade = e => {
  const s = String(e || '').trim();
  const temCidade = /mar[ií]lia/i.test(s) || /[-,]\s*[A-Z]{2}\s*$/.test(s) || /\b(SP|PR|MG|RJ|MS|GO)\b/.test(s);
  return temCidade ? s : `${s}, ${cfg().cidade || 'Marília - SP'}`;
};

function urlMaps(pontos) {
  // pontos: [origem, ...paradas, destino]
  const enc = encodeURIComponent;
  let u = `https://www.google.com/maps/dir/?api=1&travelmode=driving&origin=${enc(pontos[0])}&destination=${enc(pontos[pontos.length - 1])}`;
  const meio = pontos.slice(1, -1);
  if (meio.length) u += `&waypoints=${meio.map(enc).join('%7C')}`;
  const conta = (cfg().mapsConta || '').trim();
  if (conta) u += `&authuser=${enc(conta)}`;
  return u;
}
// O Google Maps aceita até 9 paradas no meio da rota: acima disso a rota é dividida em partes
function rotasItin() {
  const origem = origemItin();
  const pts = [origem, ...itin.paradas.map(p => comCidade(p.endereco))];
  if (itin.voltar) pts.push(origem);
  if (pts.length < 2) return [];
  const rotas = []; let i = 0;
  while (i < pts.length - 1) { const fim = Math.min(i + 10, pts.length - 1); rotas.push(pts.slice(i, fim + 1)); i = fim; }
  return rotas;
}

// --- Organizar pela menor distância (geocodificação gratuita do OpenStreetMap) ---
const geoCache = (() => { try { return JSON.parse(localStorage.getItem('db_geo')) || {}; } catch { return {}; } })();
const espera = ms => new Promise(r => setTimeout(r, ms));
async function geocodificar(end) {
  const k = norm(end);
  if (geoCache[k]) return geoCache[k];
  const r = await fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=br&q=${encodeURIComponent(end)}`, { headers: { 'Accept-Language': 'pt-BR' } });
  const j = await r.json();
  const g = j && j[0] ? [+j[0].lat, +j[0].lon] : null;
  if (g) { geoCache[k] = g; localStorage.setItem('db_geo', JSON.stringify(geoCache)); }
  return g;
}
const distKm = (a, b) => {
  const R = 6371, rad = x => x * Math.PI / 180;
  const dLa = rad(b[0] - a[0]), dLo = rad(b[1] - a[1]);
  const h = Math.sin(dLa / 2) ** 2 + Math.cos(rad(a[0])) * Math.cos(rad(b[0])) * Math.sin(dLo / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
};
async function organizarItin() {
  if (itin.paradas.length < 2) return toast('Coloque pelo menos duas paradas para organizar.', 'erro');
  if (!navigator.onLine) return toast('Sem internet: não dá para organizar agora.', 'erro');
  const btn = $('#itOrg'); if (btn) { btn.disabled = true; btn.textContent = 'Localizando endereços…'; }
  try {
    const o = await geocodificar(origemItin());
    if (!o) throw new Error('Não encontrei o ponto de partida no mapa.');
    const geos = [];
    for (const p of itin.paradas) {
      const k = norm(comCidade(p.endereco)), novo = !geoCache[k];
      geos.push(await geocodificar(comCidade(p.endereco)));
      if (novo) await espera(1100); // limite do serviço gratuito: 1 pesquisa por segundo
    }
    const ok = itin.paradas.map((p, i) => ({ p, g: geos[i] })).filter(x => x.g);
    const semMapa = itin.paradas.filter((p, i) => !geos[i]);
    // vizinho mais próximo + melhoria 2-opt
    let rota = [], resto = ok.slice(), atual = o;
    while (resto.length) {
      let m = 0; resto.forEach((x, i) => { if (distKm(atual, x.g) < distKm(atual, resto[m].g)) m = i; });
      atual = resto[m].g; rota.push(resto.splice(m, 1)[0]);
    }
    const custo = r => { let d = 0, a = o; r.forEach(x => { d += distKm(a, x.g); a = x.g; }); if (itin.voltar) d += distKm(a, o); return d; };
    let melhorou = true;
    while (melhorou) {
      melhorou = false;
      for (let i = 0; i < rota.length - 1; i++) for (let j = i + 1; j < rota.length; j++) {
        const nova = [...rota.slice(0, i), ...rota.slice(i, j + 1).reverse(), ...rota.slice(j + 1)];
        if (custo(nova) + 1e-9 < custo(rota)) { rota = nova; melhorou = true; }
      }
    }
    itin.paradas = [...rota.map(x => x.p), ...semMapa];
    salvarItin(); renderItin();
    toast(semMapa.length ? `Rota organizada. ${semMapa.length} endereço(s) não encontrado(s) no mapa ficaram no fim: confira a ordem deles.` : `Rota organizada pela menor distância (cerca de ${custo(rota).toFixed(1).replace('.', ',')} km em linha reta).`, semMapa.length ? 'aviso' : 'ok');
  } catch (e) {
    toast(e.message || 'Não consegui organizar agora. Tente de novo em instantes.', 'erro');
  } finally { if (btn) { btn.disabled = false; btn.innerHTML = `${ico('map')} Organizar pela menor distância`; } }
}

function textoItin() {
  const L = [`*Rota de entregas · ${fmtDate(Date.now())}*`, `Saída: ${origemItin()}`, ''];
  itin.paradas.forEach((p, i) => {
    L.push(`${i + 1}. ${p.nome ? p.nome + ' – ' : ''}${p.endereco}${p.tel ? ' · ' + fmtPhone(p.tel) : ''}`);
    if (p.itens) L.push(`   ${p.itens}`);
  });
  if (itin.voltar) L.push('', 'Volta para a loja no final.');
  L.push('');
  rotasItin().forEach((r, i, a) => L.push(`${a.length > 1 ? `Mapa parte ${i + 1}: ` : 'Mapa: '}${urlMaps(r)}`));
  return L.join('\n');
}

function pgItinerario(el) {
  el.innerHTML = `
  <div class="msg-grid">
    <div style="display:flex;flex-direction:column;gap:16px">
      <section class="card">
        <h3 style="margin-bottom:10px">${ico('map')} Ponto de partida</h3>
        <input class="in" id="itOrigem" placeholder="${esc(ORIGEM_PADRAO)}" value="${esc(itin.origem || '')}">
        <p class="small muted" style="margin-top:6px">Em branco, a rota sai do endereço da loja: <b>${esc(origemItin())}</b></p>
      </section>
      <section class="card">
        <h3 style="margin-bottom:10px">Entregas pendentes do sistema</h3>
        <div id="itPend"></div>
      </section>
      <section class="card">
        <h3 style="margin-bottom:10px">Adicionar endereço</h3>
        <div class="row" style="flex-wrap:nowrap;gap:8px">
          <input class="in" id="itNovo" placeholder="Rua, nº, bairro">
          <button class="btn primary" id="itAdd">${ico('plus')} Adicionar</button>
        </div>
        <p class="small muted" style="margin-top:6px">Pode colar vários endereços de uma vez, um por linha. Se não tiver cidade, o sistema completa com ${esc(cfg().cidade || 'Marília - SP')}.</p>
      </section>
    </div>
    <section class="card">
      <h3 style="margin-bottom:10px">Paradas da rota</h3>
      <ol class="it-lista" id="itLista"></ol>
      <label class="chk" style="margin:10px 0 4px"><input type="checkbox" id="itVoltar" ${itin.voltar ? 'checked' : ''}> Voltar para a loja no final</label>
      <div class="row" style="gap:8px;margin-top:10px;flex-wrap:wrap">
        <button class="btn" id="itOrg">${ico('map')} Organizar pela menor distância</button>
        <button class="btn" id="itLimpar">${ico('trash')} Limpar paradas</button>
      </div>
      <div id="itRotas" style="margin-top:14px"></div>
      <div class="it-mapa"><iframe id="itMapa" title="Mapa da rota" loading="lazy" referrerpolicy="no-referrer-when-downgrade"></iframe></div>
      <p class="small muted" style="margin-top:6px">O mapa mostra como o Google entendeu cada endereço. Se algum ponto cair no lugar errado, clique no endereço da parada e acrescente o bairro ou o número.</p>
      ${!(cfg().mapsConta || '').trim() ? `<p class="note small" style="margin-top:10px">Para o Google Maps abrir já na sua conta, coloque o seu e-mail do Google em <a href="#config">Configurações</a> › "Conta do Google para o Maps". Esse computador também precisa estar logado nessa conta do Google.</p>` : ''}
    </section>
  </div>`;
  $('#itOrigem').oninput = e => { itin.origem = e.target.value; salvarItin(); renderRotas(); renderMapa(); };
  const add = () => {
    const linhas = $('#itNovo').value.split('\n').map(s => s.trim()).filter(Boolean);
    if (!linhas.length) return $('#itNovo').focus();
    linhas.forEach(l => itin.paradas.push({ id: uid(), endereco: l }));
    $('#itNovo').value = ''; salvarItin(); renderItin(); $('#itNovo').focus();
  };
  $('#itAdd').onclick = add;
  $('#itNovo').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); add(); } };
  $('#itNovo').onpaste = () => setTimeout(() => { if ($('#itNovo').value.includes('\n')) add(); }, 0);
  $('#itVoltar').onchange = e => { itin.voltar = e.target.checked; salvarItin(); renderRotas(); renderMapa(); };
  $('#itOrg').onclick = organizarItin;
  $('#itLimpar').onclick = async () => { if (itin.paradas.length && await confirmar('Limpar paradas', 'Tirar todas as paradas desta rota?', { ok: 'Limpar' })) { itin.paradas = []; salvarItin(); renderItin(); } };
  renderItin();
}
function renderItin() { renderPendItin(); renderParadas(); renderRotas(); renderMapa(); }
let mapaTimer = null;
function renderMapa() {
  clearTimeout(mapaTimer);
  mapaTimer = setTimeout(() => {
    const fr = $('#itMapa'); if (!fr) return;
    const enc = encodeURIComponent, origem = origemItin();
    const destinos = itin.paradas.map(p => comCidade(p.endereco));
    if (itin.voltar && destinos.length) destinos.push(origem);
    const src = destinos.length
      ? `https://maps.google.com/maps?saddr=${enc(origem)}&daddr=${destinos.map(enc).join('+to:')}&dirflg=d&hl=pt-BR&output=embed`
      : `https://maps.google.com/maps?q=${enc(origem)}&z=14&hl=pt-BR&output=embed`;
    if (fr.dataset.src !== src) { fr.dataset.src = src; fr.src = src; }
  }, 500);
}
function renderPendItin() {
  const box = $('#itPend'); if (!box) return;
  const naRota = new Set(itin.paradas.map(p => p.vendaId).filter(Boolean));
  const pend = entregasPendentes().sort((a, b) => (a.entrega?.data || '9').localeCompare(b.entrega?.data || '9') || a.criadoEm - b.criadoEm);
  if (!pend.length) { box.innerHTML = `<p class="small muted">Nenhuma entrega pendente. As vendas marcadas como "Entrega" e ainda não entregues aparecem aqui.</p>`; return; }
  box.innerHTML = pend.map(v => {
    const end = v.entrega?.tipo === 'entrega' && v.entrega.endereco ? v.entrega.endereco : enderecoCliente(v.cliente);
    return `<label class="it-pend ${naRota.has(v.id) ? 'na-rota' : ''}">
      <input type="checkbox" data-pv="${v.id}" ${naRota.has(v.id) ? 'checked disabled' : ''}>
      <span><b>${esc(v.cliente.nome)}</b> · pedido ${v.numero}${v.entrega?.data ? ` · entrega ${fmtISO(v.entrega.data)}` : ''}<br>
      <span class="small ${end ? 'muted' : ''}" style="${end ? '' : 'color:var(--vermelho)'}">${esc(end || 'Sem endereço cadastrado')}</span></span></label>`;
  }).join('') + `<div class="row" style="gap:8px;margin-top:10px"><button class="btn sm primary" id="itAddPend">${ico('plus')} Colocar as marcadas na rota</button><button class="btn sm" id="itTodas">Marcar todas</button></div>`;
  $('#itTodas').onclick = () => $$('#itPend [data-pv]:not(:disabled)').forEach(c => c.checked = true);
  $('#itAddPend').onclick = () => {
    const ids = $$('#itPend [data-pv]:checked:not(:disabled)').map(c => c.dataset.pv);
    if (!ids.length) return toast('Marque as entregas que vão nesta rota.', 'erro');
    let sem = 0;
    ids.forEach(id => {
      const v = Store.data.vendas[id];
      const end = v.entrega?.tipo === 'entrega' && v.entrega.endereco ? v.entrega.endereco : enderecoCliente(v.cliente);
      if (!end) { sem++; return; }
      itin.paradas.push({ id: uid(), vendaId: id, endereco: end, nome: v.cliente.nome, tel: v.cliente.telefone || '', itens: resumoItens(v.itens) });
    });
    salvarItin(); renderItin();
    if (sem) toast(`${sem} entrega(s) sem endereço ficaram de fora. Coloque o endereço na venda ou no cliente.`, 'aviso');
  };
}
function renderParadas() {
  const box = $('#itLista'); if (!box) return;
  if (!itin.paradas.length) { box.innerHTML = `<li class="empty" style="list-style:none">Nenhuma parada ainda. Puxe as entregas pendentes ou adicione endereços.</li>`; return; }
  box.innerHTML = itin.paradas.map((p, i) => {
    const v = p.vendaId && Store.data.vendas[p.vendaId];
    const entregue = v && v.entregue === true;
    return `<li class="${entregue ? 'feita' : ''}">
      <div class="it-txt">${p.nome ? `<b>${esc(p.nome)}</b>` : ''}
        <span class="it-end ${p.nome ? 'small' : 'b'}" data-ed="${i}" title="Clique para corrigir o endereço">${esc(p.endereco)} <span class="it-lapis">✎</span></span>
        ${p.itens ? `<span class="small">${esc(p.itens)}</span>` : ''}
        ${p.tel ? `<span class="small muted">${esc(fmtPhone(p.tel))}</span>` : ''}</div>
      <div class="it-acoes">
        ${v ? (entregue ? `<span class="tag ok">Entregue</span>` : `<button class="btn sm" data-ent="${p.vendaId}" title="Marcar a venda como entregue">${ico('check')} Entregue</button>`) : ''}
        <button class="btn sm" data-up="${i}" ${i === 0 ? 'disabled' : ''} title="Subir">↑</button>
        <button class="btn sm" data-dn="${i}" ${i === itin.paradas.length - 1 ? 'disabled' : ''} title="Descer">↓</button>
        <button class="btn sm" data-rm="${i}" title="Tirar da rota">${ico('x')}</button>
      </div></li>`;
  }).join('');
  const mexe = (i, j) => { const a = itin.paradas; [a[i], a[j]] = [a[j], a[i]]; salvarItin(); renderItin(); };
  $$('[data-up]', box).forEach(b => b.onclick = () => mexe(+b.dataset.up, +b.dataset.up - 1));
  $$('[data-dn]', box).forEach(b => b.onclick = () => mexe(+b.dataset.dn, +b.dataset.dn + 1));
  $$('[data-rm]', box).forEach(b => b.onclick = () => { itin.paradas.splice(+b.dataset.rm, 1); salvarItin(); renderItin(); });
  $$('[data-ent]', box).forEach(b => b.onclick = () => { marcarEntrega(b.dataset.ent, true); });
  $$('[data-ed]', box).forEach(el => el.onclick = () => {
    const i = +el.dataset.ed, inp = document.createElement('input');
    inp.className = 'in'; inp.value = itin.paradas[i].endereco; inp.style.marginTop = '2px';
    el.replaceWith(inp); inp.focus(); inp.select();
    const ok = () => { const v = inp.value.trim(); if (v) itin.paradas[i].endereco = v; salvarItin(); renderItin(); };
    inp.onkeydown = e => { if (e.key === 'Enter') ok(); if (e.key === 'Escape') renderItin(); };
    inp.onblur = ok;
  });
}
function renderRotas() {
  const box = $('#itRotas'); if (!box) return;
  const rotas = rotasItin();
  if (!itin.paradas.length) { box.innerHTML = ''; return; }
  box.innerHTML = `${rotas.length > 1 ? `<p class="note small" style="margin-bottom:8px">O Google Maps aceita até 10 paradas por rota. Esta rota foi dividida em ${rotas.length} partes: abra uma depois da outra.</p>` : ''}
    <div class="row" style="gap:8px;flex-wrap:wrap">
      ${rotas.map((r, i) => `<a class="btn primary" href="${esc(urlMaps(r))}" target="_blank" rel="noopener">${ico('map')} Abrir no Google Maps${rotas.length > 1 ? ` · parte ${i + 1}` : ''}</a>`).join('')}
      <button class="btn" id="itCopiar">Copiar rota</button>
      <button class="btn whats" id="itWa">${ico('whats')} Enviar rota no WhatsApp</button>
    </div>`;
  $('#itCopiar').onclick = async () => { try { await navigator.clipboard.writeText(textoItin()); toast('Rota copiada.', 'ok'); } catch { toast('Não foi possível copiar.', 'erro'); } };
  $('#itWa').onclick = () => abrirWhats(urlWhats('', textoItin()));
}
function refreshItinerario() { if ($('#itLista')) renderItin(); }

/* =========================================================
   TELA: CONFIGURAÇÕES
   ========================================================= */
function pgConfig(el) {
  const c = cfg();
  const fb = Store.mode === 'firebase';
  const user = fb && firebase.auth().currentUser;
  el.innerHTML = `
  <div class="grid2" style="align-items:start;gap:16px">
    <div class="card">
      <h3>Dados da loja (aparecem no PDF e no WhatsApp)</h3>
      <label class="f">Nome da loja<input class="in" id="kNome" value="${esc(c.nome)}"></label>
      <div class="grid2" style="margin-top:10px">
        <label class="f">CNPJ<input class="in" id="kCnpj" value="${esc(c.cnpj)}"></label>
        <label class="f">Telefone / WhatsApp<input class="in" id="kTel" data-phone value="${esc(c.telefone)}"></label>
      </div>
      <label class="f" style="margin-top:10px">Endereço<input class="in" id="kEnd" value="${esc(c.endereco)}" placeholder="Rua, nº, bairro"></label>
      <div class="grid2" style="margin-top:10px">
        <label class="f">Cidade<input class="in" id="kCid" value="${esc(c.cidade)}"></label>
        <label class="f">Instagram<input class="in" id="kInsta" value="${esc(c.instagram)}" placeholder="@sualoja"></label>
      </div>
      <div class="grid2" style="margin-top:10px">
        <label class="f">Vendedores (separe por vírgula)<input class="in" id="kVend" value="${esc(c.vendedores)}" placeholder="Ana, Carlos"></label>
        <label class="f">Máximo de parcelas<input class="in" id="kParc" type="number" min="1" max="24" value="${c.maxParcelas}"></label>
      </div>
      <label class="f" style="margin-top:10px">Abrir WhatsApp no computador pelo
        <select class="in" id="kWa"><option value="web" ${c.whatsAbrir === 'web' ? 'selected' : ''}>WhatsApp Web (navegador)</option><option value="app" ${c.whatsAbrir === 'app' ? 'selected' : ''}>Aplicativo WhatsApp instalado</option></select></label>
      <label class="f" style="margin-top:10px">Conta do Google para o Maps (itinerário das entregas)<input class="in" id="kMaps" type="email" value="${esc(c.mapsConta || '')}" placeholder="seuemail@gmail.com"></label>
      <label class="f" style="margin-top:10px">Frase de abertura do WhatsApp<input class="in" id="kMsg" value="${esc(c.msgWhats)}"></label>
      <label class="f" style="margin-top:10px">Frase final do WhatsApp<input class="in" id="kRodWa" value="${esc(c.rodapeWhats)}"></label>
      <label class="f" style="margin-top:10px">Rodapé do PDF<textarea class="in" id="kRodPdf" rows="2">${esc(c.rodapePdf)}</textarea></label>
      <button class="btn primary" id="kSalvar" style="margin-top:14px">Salvar dados da loja</button>
    </div>
    <div style="display:flex;flex-direction:column;gap:16px">
      <div class="card">
        <h3>Acesso e sincronização</h3>
        ${fb ? `<p>Conectado à nuvem como <b>${esc(emailParaUsuario(user?.email))}</b>.</p>
          <p class="small muted" style="margin:6px 0 12px">Tudo o que você faz aqui aparece nos outros computadores. Sem internet, o sistema continua funcionando e envia as alterações quando a conexão voltar.</p>
          <button class="btn" id="kSair">Sair desta conta</button>`
      : `<p class="note">Modo local: os dados ficam só neste computador. Para usar em outros computadores com sincronização automática, preencha o arquivo <b>config.js</b> com os dados do Firebase (veja o LEIA-ME).</p>`}
      </div>
      <div class="card">
        <h3>Descontos em cadeia</h3>
        <p class="small muted" style="margin-bottom:10px">Cada desconto é aplicado sobre o valor que sobrou do anterior. "À vista" sempre vem junto com o de parcelamento.</p>
        <div class="grid3">
          <label class="f">Parcelamento (%)<input class="in" id="kD1" inputmode="decimal" value="${String(c.descParcelamento).replace('.', ',')}"></label>
          <label class="f">À vista, adicional (%)<input class="in" id="kD2" inputmode="decimal" value="${String(c.descAvista).replace('.', ',')}"></label>
          <label class="f">Desconto especial (%)<input class="in" id="kD3" inputmode="decimal" value="${String(c.descEspecial).replace('.', ',')}"></label>
        </div>
        <div class="grid2" style="margin-top:10px">
          <label class="f">Limite para roupa de cama (%)<input class="in" id="kL1" inputmode="decimal" value="${String(c.limRoupa).replace('.', ',')}"></label>
          <label class="f">Limite para colchonete (%)<input class="in" id="kL2" inputmode="decimal" value="${String(c.limColchonete).replace('.', ',')}"></label>
        </div>
        <button class="btn primary" id="kSalvarDesc" style="margin-top:12px">Salvar descontos</button>
      </div>
      <div class="card">
        <h3>Backup</h3>
        <p class="small muted" style="margin-bottom:10px">Gera um arquivo com produtos, clientes e vendas. Serve como cópia de segurança ou para levar os dados do modo local para outro computador.</p>
        <div class="row"><button class="btn" id="kExp">Baixar backup</button><label class="btn">Restaurar backup<input type="file" id="kImp" accept=".json" hidden></label></div>
      </div>
      <div class="card">
        <h3>Produtos de exemplo</h3>
        <p class="small muted" style="margin-bottom:10px">Cria alguns produtos (um de cada categoria) para testar o sistema. Depois é só editar ou excluir.</p>
        <button class="btn" id="kSeed" ${list('produtos').length ? 'disabled title="Já existem produtos cadastrados"' : ''}>Criar produtos de exemplo</button>
      </div>
      <div class="card">
        <h3>Sistema</h3>
        <p class="small muted" style="margin-bottom:10px">Versão ${VERSAO}. Quando uma nova versão é publicada, ela é baixada automaticamente na próxima vez que o sistema abrir com internet.</p>
        <button class="btn" id="kReload">${ico('up')} Recarregar sistema</button>
      </div>
    </div>
  </div>`;
  $('#kSalvar').onclick = () => {
    save('config', {
      id: 'loja', nome: $('#kNome').value.trim() || 'Durma Bem', cnpj: $('#kCnpj').value.trim(), telefone: $('#kTel').value.trim(), endereco: $('#kEnd').value.trim(),
      cidade: $('#kCid').value.trim(), instagram: $('#kInsta').value.trim(), vendedores: $('#kVend').value, maxParcelas: Math.max(1, parseInt($('#kParc').value) || 12),
      whatsAbrir: $('#kWa').value, mapsConta: $('#kMaps').value.trim(), msgWhats: $('#kMsg').value.trim(), rodapeWhats: $('#kRodWa').value.trim(), rodapePdf: $('#kRodPdf').value.trim()
    });
    toast('Dados da loja salvos.', 'ok');
  };
  $('#kSalvarDesc').onclick = () => {
    save('config', { id: 'loja', descParcelamento: parseMoney($('#kD1').value), descAvista: parseMoney($('#kD2').value), descEspecial: parseMoney($('#kD3').value), limRoupa: parseMoney($('#kL1').value), limColchonete: parseMoney($('#kL2').value) });
    toast('Descontos salvos.', 'ok');
  };
  if (fb) $('#kSair').onclick = async () => { if (await confirmar('Sair', 'Sair da conta neste computador?', { ok: 'Sair' })) { Store.unsubs.forEach(u => u()); await firebase.auth().signOut(); } };
  $('#kExp').onclick = () => {
    const blob = new Blob([JSON.stringify({ app: 'durmabem', versao: VERSAO, data: new Date().toISOString(), dados: Store.data }, null, 1)], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `backup-durmabem-${new Date().toISOString().slice(0, 10)}.json`; a.click();
  };
  $('#kImp').onchange = async e => {
    const f = e.target.files[0]; if (!f) return;
    try {
      const j = JSON.parse(await f.text());
      if (j.app !== 'durmabem' || !j.dados) throw new Error('Arquivo não é um backup deste sistema.');
      const n = Object.values(j.dados).reduce((s, o) => s + Object.keys(o).length, 0);
      if (!await confirmar('Restaurar backup', `Importar ${n} registros? Registros com o mesmo código serão substituídos.`, { ok: 'Importar' })) return;
      Object.entries(j.dados).forEach(([col, docs]) => { if (Store.data[col]) Object.values(docs).forEach(d => save(col, d)); });
      toast('Backup restaurado.', 'ok'); renderPage();
    } catch (err) { toast(err.message, 'erro'); }
    e.target.value = '';
  };
  $('#kSeed').onclick = () => { seedProdutos(); toast('Produtos de exemplo criados.', 'ok'); location.hash = 'estoque'; };
  $('#kReload').onclick = () => location.reload();
}
function seedProdutos() {
  [
    ['colchao', 'Colchão Molas Ensacadas Pillow Top', 'Casal 1,38x1,88', 'Ortobom', 1899, 4],
    ['colchao', 'Colchão Espuma D33', 'Solteiro 0,88x1,88', 'Castor', 699, 6],
    ['colchonete', 'Colchonete Dobrável D20', 'Solteiro 0,88x1,88', '', 149.9, 10],
    ['box', 'Base Box Sintético Preto', 'Casal 1,38x1,88', '', 799, 3],
    ['box', 'Box Baú Pistão a Gás', 'Queen 1,58x1,98', '', 1599, 2],
    ['travesseiro', 'Travesseiro Viscoelástico NASA', '', '', 129.9, 15],
    ['roupa_cama', 'Jogo de Lençol 200 fios 4 peças', 'Casal 1,38x1,88', '', 189.9, 8],
    ['protetor_imp', 'Protetor de Colchão Impermeável', 'Casal 1,38x1,88', '', 99.9, 7],
    ['protetor_trav', 'Protetor de Travesseiro Impermeável', '', '', 34.9, 12]
  ].forEach(([categoria, nome, medida, marca, preco, est]) => {
    const id = save('produtos', { nome, categoria, medida, marca, preco, custo: 0, estoque: 0, estoqueMin: 2, ativo: true });
    movimentar(id, est, 'inicial', 'Estoque inicial (exemplo)');
  });
}

/* =========================================================
   CARGA DOS PRODUTOS DA LOJA (lista de 30/11/2026)
   Roda uma única vez. Usa códigos fixos, então nunca duplica
   e nunca mexe em produto que já existe.
   ========================================================= */
const CARGA_ID = 'carga_2026_11_30';
function itensCarga() {
  const L = [], M = n => n ? medLabel(MEDIDAS.find(m => m.nome === n)) : '';
  const add = (categoria, nome, medida, cor, qtd) => L.push({ categoria, nome, medida: M(medida), cor, qtd });
  [['Solteiro', 10], ['Casal', 9], ['King', 4]].forEach(([m, q]) => add('saia_box', 'Saia Box', m, '', q));
  add('protetor_trav', 'Protetor Impermeável de Travesseiro', '', '', 20);
  [['Solteiro', ['Creme', 'Branco', 'Cinza']], ['Casal', ['Vermelho', 'Creme', 'Branco']], ['Queen', ['Creme', 'Azul', 'Branco']], ['King', ['Cinza', 'Salmão', 'Branco']]]
    .forEach(([m, cores]) => cores.forEach(c => add('roupa_cama', 'Lençol Avulso 200 fios', m, c, 1)));
  add('capa_colchao', 'Capa para Colchão', 'Solteiro', '', 20);
  add('capa_colchao', 'Capa para Colchão', 'Casal', '', 21);
  add('capa_colchao', 'Capa para Colchão', 'Queen', 'Bege', 2);
  add('capa_colchao', 'Capa para Colchão', 'Queen', 'Azul', 3);
  ['Solteiro especial', 'Solteiro', 'Casal', 'Queen', 'King'].forEach(m => add('protetor_imp', 'Protetor Impermeável de Colchão', m, '', 5));
  [['Casal', ['Rosa', 'Bege', 'Cinza']], ['Queen', ['Marrom', 'Bege', 'Cinza']], ['King', ['Cinza', 'Marrom', 'Rosa']]]
    .forEach(([m, cores]) => cores.forEach(c => add('roupa_cama', 'Roupa de Cama 400 fios', m, c, 1)));
  [['Solteiro', 30], ['Casal', 20], ['Queen', 30], ['King', 10]].forEach(([m, q]) => add('roupa_cama', 'Jogo de Cama 200 fios', m, '', q));
  ['Solteiro', 'Casal', 'Queen', 'King'].forEach(m => ['Verde', 'Azul', 'Bege'].forEach(c => add('roupa_cama', 'Jogo de Cama 150 fios', m, c, 1)));
  [['Travesseiro Abraço (de corpo)', 4], ['Travesseiro Sonhos', 20], ['Travesseiro Toque de Pluma', 9], ['Travesseiro Firme', 9], ['Travesseiro Tradicional', 10]]
    .forEach(([n, q]) => add('travesseiro', n, '', '', q));
  return L;
}
function itensCarga2() {
  const M = n => n ? medLabel(MEDIDAS.find(m => m.nome === n)) : '';
  const P = (id, categoria, nome, medida, altura, preco, extra = {}) => ({ id: 'c2-' + id, categoria, nome, medida: M(medida), altura, preco, cor: '', qtd: (extra.qtdVenda || 1) > 1 ? 2 : 1, ...extra });
  return [
    P('colchonete-sm-8', 'colchonete', 'Colchonete', 'Solteiro menor', 8, 200),
    P('colchonete-sm-6', 'colchonete', 'Colchonete', 'Solteiro menor', 6, 170),
    P('colchonete-s-8', 'colchonete', 'Colchonete', 'Solteiro', 8, 230),
    P('orth-d20-sm-12', 'colchao', 'Orthoflex D20', 'Solteiro menor', 12, 318),
    P('orth-d20-s-13', 'colchao', 'Orthoflex D20', 'Solteiro', 13, 330, { precos: [398] }),
    P('orth-d33-sm-17', 'colchao', 'Orthoflex D33', 'Solteiro menor', 17, 568),
    P('orth-d33-s-17', 'colchao', 'Orthoflex D33', 'Solteiro', 17, 668),
    P('orth-d33-s-14', 'colchao', 'Orthoflex D33', 'Solteiro', 14, 578),
    P('orth-d28-s-17', 'colchao', 'Orthoflex D28', 'Solteiro', 17, 628),
    P('orth-d20-liso-c-12', 'colchao', 'Orthoflex D20 Liso', 'Casal', 12, 648),
    P('orth-d20-bordado-c-14', 'colchao', 'Orthoflex D20 Bordado', 'Casal', 14, 768),
    P('orth-comfortpedic-c-17', 'colchao', 'Orthoflex Comfortpedic Line D33', 'Casal', 17, 1098),
    P('gazin-d23-s-16', 'colchao', 'Gazin D23', 'Solteiro', 16, 638),
    P('gazin-d23-c-20', 'colchao', 'Gazin D23', 'Casal', 20, 1338),
    P('gazin-d23-c-16', 'colchao', 'Gazin D23', 'Casal', 16, 1098),
    P('gazin-d33-c-17', 'colchao', 'Gazin D33', 'Casal', 17, 1298),
    P('orth-starflex-c-30', 'colchao', 'Orthoflex Starflex Double Face', 'Casal', 30, 2200),
    P('gazin-titanfirm-c', 'colchao', 'Gazin Titanfirm', 'Casal', '', 1998, { qtd: 2 }),
    P('gazin-d45-c-18', 'colchao', 'Gazin D45 150 kg', 'Casal', 18, 1300),
    P('gazin-d45-c-26', 'colchao', 'Gazin D45 150 kg', 'Casal', 26, 2630),
    P('orth-bergamo-c-30', 'colchao', 'Orthoflex Bergamo Hand Pocket 2.0 (120 kg, 200 molas/m²)', 'Casal', 30, 1800),
    P('orth-comfortpedic-cm-17', 'colchao', 'Orthoflex Comfortpedic Line D33', 'Casal menor', 17, 998),
    P('gazin-d45-cm-18', 'colchao', 'Gazin D45', 'Casal menor', 18, 1298),
    P('orth-starflex-q-30', 'colchao', 'Orthoflex Starflex Double Face', 'Queen', 30, 2638),
    P('gazin-titanfirm-q', 'colchao', 'Gazin Titanfirm Mola Powerblue', 'Queen', '', 2400),
    P('box-lobbox-s', 'box', 'Box Lobbox', 'Solteiro', '', 468),
    P('box-quality-c', 'box', 'Box Quality', 'Casal', '', 498, { precos: [568] }),
    P('box-lobbox-suede-c', 'box', 'Box Lobbox Suede', 'Casal', '', 498, { cor: 'Marrom' }),
    P('box-lobbox-qb', 'box', 'Box Lobbox', 'Queen bipartido', '', 440, { qtdVenda: 2 }),
    P('box-lobbox-saturno-qb', 'box', 'Box Lobbox Saturno', 'Queen bipartido', '', 428, { cor: 'Bege', qtdVenda: 2 }),
    P('gazin-titanfirm-k', 'colchao', 'Gazin Titanfirm', 'King', '', 3518),
    P('box-quality-kb', 'box', 'Box Gazin', 'King bipartido', '', 440, { qtdVenda: 2 }),
    P('encosto-triangulo', 'encosto', 'Encosto Triângulo', '', '', 150)
  ];
}
function conjuntosCarga2() {
  const C = (n, preco, its) => ({ id: 'cj-' + n, nome: `Conjunto ${n}`, preco, itens: its.map(([i, qtd, pr]) => pr ? { produtoId: 'c2-' + i, qtd, preco: pr } : { produtoId: 'c2-' + i, qtd }) });
  return [
    C(1, 1598, [['orth-comfortpedic-c-17', 1], ['box-quality-c', 1, 568]]),
    C(2, 4398, [['gazin-titanfirm-k', 1], ['box-quality-kb', 2]]),
    C(3, 2698, [['orth-starflex-c-30', 1], ['box-quality-c', 1, 498]]),
    C(4, 2298, [['orth-bergamo-c-30', 1], ['box-quality-c', 1, 498]]),
    C(5, 3498, [['orth-starflex-q-30', 1], ['box-lobbox-saturno-qb', 2]]),
    C(6, 3198, [['gazin-d45-c-26', 1], ['box-quality-c', 1, 568]])
  ];
}
/* Ajuste de 30/11: junta produtos de dois preços, estoque 1 (par = 2) e conjuntos 2 e 5 corrigidos */
function ajusteCarga3() {
  const P = Store.data.produtos;
  ['c2-orth-d20-s-13-330', 'c2-orth-d20-s-13-398', 'c2-box-quality-c-498', 'c2-box-quality-c-568'].forEach(id => { if (P[id]) del('produtos', id); });
  itensCarga2().forEach(x => {
    const p = P[x.id];
    if (!p || (Number(p.estoque) || 0) !== 0) return;
    const q = x.qtdVenda > 1 ? 2 : (x.id === 'c2-gazin-titanfirm-c' ? 2 : 1);
    inc('produtos', x.id, 'estoque', q);
    save('movimentos', { produtoId: x.id, produtoNome: descProd(p), tipo: 'ajuste', qtd: q, obs: 'Estoque inicial (ajuste 30/11)' });
  });
  conjuntosCarga2().forEach(cj => { if (Store.data.conjuntos[cj.id]) save('conjuntos', { id: cj.id, itens: cj.itens }); });
}
/* Ajuste: preços do conjunto King (Titanfirm King R$ 3.518 + Box Gazin 0,96x2,03 R$ 440 cada) */
function ajusteCarga4() {
  if (Store.data.produtos['c2-gazin-titanfirm-k']) save('produtos', { id: 'c2-gazin-titanfirm-k', preco: 3518 });
  if (Store.data.produtos['c2-box-quality-kb']) save('produtos', { id: 'c2-box-quality-kb', nome: 'Box Gazin', preco: 440 });
}
function itensCarga5() {
  const M = n => medLabel(MEDIDAS.find(m => m.nome === n));
  const B = (id, nome, medida, preco, qtd, encomenda = false) => ({ id: 'c3-' + id, categoria: 'box', nome, medida: M(medida), altura: '', preco, cor: '', qtd, encomenda });
  return [
    B('box-bau-quality-s', 'Box Baú Quality', 'Solteiro', 1100, 1),
    B('box-bau-quality-c', 'Box Baú Quality', 'Casal', 1200, 0, true),
    B('box-bau-quality-q', 'Box Baú Quality', 'Queen', 1980, 0, true),
    B('box-bau-quality-k', 'Box Baú Quality', 'King', 2100, 0, true),
    B('box-bau-lobbox-c', 'Box Baú Lobbox', 'Casal', 1402, 1)
  ];
}
const conjuntosCarga5 = () => [{ id: 'cj-7', nome: 'Conjunto 7', preco: 2800, itens: [{ produtoId: 'c2-gazin-titanfirm-c', qtd: 1 }, { produtoId: 'c3-box-bau-lobbox-c', qtd: 1 }] }];
const CARGAS = [
  { id: 'carga_2026_11_30', produtos: itensCarga },
  { id: 'carga_2026_11_30b', produtos: itensCarga2, conjuntos: conjuntosCarga2 },
  { id: 'carga_2026_11_30c', produtos: itensCarga2, conjuntos: conjuntosCarga2, ajuste: ajusteCarga3 },
  { id: 'carga_2026_11_30d', produtos: () => [], ajuste: ajusteCarga4 },
  { id: 'carga_2026_12_01', produtos: itensCarga5, conjuntos: conjuntosCarga5 },
  { id: 'carga_2026_12_03_whatsapp_app', produtos: () => [], ajuste: () => save('config', { id: 'loja', whatsAbrir: 'app' }) }
];
const idCarga = x => 'c-' + norm(`${x.nome} ${x.medida.split(' ').filter(w => !/\d/.test(w)).join(' ')} ${x.cor}`).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
let cargaVerificada = false;
function aplicarCarga() {
  if (cargaVerificada) return;
  // na nuvem, só decide depois de receber os dados do servidor (não do cache)
  if (Store.mode === 'firebase' && !(Store.loaded.produtos && Store.loaded.config && Store.loaded.conjuntos)) return;
  cargaVerificada = true;
  const feito = Store.data.config.loja || {};
  let n = 0, nc = 0;
  CARGAS.forEach(cg => {
    if (feito[cg.id]) return;
    cg.produtos().forEach(x => {
      const id = x.id || idCarga(x);
      if (Store.data.produtos[id]) return;
      save('produtos', { id, nome: x.nome, categoria: x.categoria, medida: x.medida, cor: x.cor || '', altura: x.altura || '', qtdVenda: x.qtdVenda || 1, precos: x.precos || [], encomenda: !!x.encomenda, marca: '', preco: x.preco || 0, custo: 0, estoque: x.qtd || 0, estoqueMin: x.qtd >= 5 ? 2 : 0, ativo: true });
      if (x.qtd) save('movimentos', { produtoId: id, produtoNome: descProd(x), tipo: 'inicial', qtd: x.qtd, obs: 'Cadastro inicial (lista de 30/11)' });
      n++;
    });
    (cg.conjuntos ? cg.conjuntos() : []).forEach(cj => {
      if (Store.data.conjuntos[cj.id]) return;
      save('conjuntos', { ...cj, ativo: true }); nc++;
    });
    if (cg.ajuste) cg.ajuste();
    save('config', { id: 'loja', [cg.id]: true });
  });
  if (n || nc) toast(`${n} ${n === 1 ? 'produto' : 'produtos'}${nc ? ` e ${nc} ${nc === 1 ? 'conjunto' : 'conjuntos'}` : ''} cadastrados. Confira preços e estoque no Estoque.`, 'ok');
}

/* =========================================================
   INICIALIZAÇÃO
   ========================================================= */
function mostrarApp() { $('#login').classList.add('hidden'); $('#app').classList.remove('hidden'); renderPage(); }
function mostrarLogin() { $('#app').classList.add('hidden'); $('#login').classList.remove('hidden'); }

function boot() {
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(e => console.warn('SW', e));
  const fc = window.FIREBASE_CONFIG || {};
  if (!fc.apiKey) { Store.mode = 'local'; localLoad(); aplicarCarga(); mostrarApp(); return; }

  Store.mode = 'firebase';
  firebase.initializeApp(fc);
  Store.fs = firebase.firestore();
  Store.fs.enablePersistence({ synchronizeTabs: true }).catch(e => console.warn('Cache offline indisponível:', e.code));
  firebase.auth().onAuthStateChanged(u => {
    if (u) { mostrarApp(); fbListen(); }
    else { Store.unsubs.forEach(f => f()); Store.unsubs = []; Object.keys(Store.data).forEach(k => Store.data[k] = {}); mostrarLogin(); }
  });
  $('#loginForm').onsubmit = async e => {
    e.preventDefault();
    const btn = $('#loginBtn'); btn.disabled = true; btn.textContent = 'Entrando…'; $('#loginErro').textContent = '';
    try { await firebase.auth().signInWithEmailAndPassword(usuarioParaEmail($('#loginEmail').value), $('#loginSenha').value); }
    catch (err) {
      $('#loginErro').textContent = {
        'auth/invalid-credential': 'Usuário ou senha incorretos.', 'auth/wrong-password': 'Usuário ou senha incorretos.', 'auth/user-not-found': 'Usuário ou senha incorretos.', 'auth/invalid-email': 'Usuário inválido. Use só letras e números.',
        'auth/network-request-failed': 'Sem internet. O primeiro acesso em cada computador precisa de conexão.', 'auth/too-many-requests': 'Muitas tentativas. Aguarde alguns minutos.'
      }[err.code] || err.message;
    }
    btn.disabled = false; btn.textContent = 'Entrar';
  };
}
boot();
