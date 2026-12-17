// TRANSFORM 21 — dados, regras e pontuação (compartilhado entre a área do participante e o painel da equipe).
// Firebase do i9Treino. Coleções próprias, prefixo "t21_", para não misturar com a plataforma.
import { initializeApp, getApps } from "https://www.gstatic.com/firebasejs/12.2.1/firebase-app.js";
import {
  getFirestore, collection, doc, getDoc, getDocs, setDoc, deleteDoc, query, where, writeBatch
} from "https://www.gstatic.com/firebasejs/12.2.1/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyC6xUfFJ59fXT1_eR1HDD7UPiQ8aakSkHY",
  authDomain: "i9fit-4b643.firebaseapp.com",
  projectId: "i9fit-4b643",
  storageBucket: "i9fit-4b643.firebasestorage.app",
  messagingSenderId: "60375557935",
  appId: "1:60375557935:web:b761c243672d50c7c263da"
};
const app = getApps()[0] || initializeApp(firebaseConfig);
export const db = getFirestore(app);

export const COL = { config: "t21_config", part: "t21_participantes", check: "t21_checkins", equipe: "t21_equipe" };
export const ADMIN_SENHA = "admin123"; // mesma senha do painel /admin
export const WHATS = "5514991042051";

// ---------- Categorias, testes e treino padrão ----------
export const CATEGORIAS = {
  A: { nome: "Livre", quem: "Até 59 anos, sem dor ou limitação que impeça exercícios com impacto." },
  B: { nome: "Adaptada", quem: "Dor articular, lesão já liberada, sobrepeso importante ou retorno depois de muito tempo parado(a)." },
  C: { nome: "60+", quem: "60 anos ou mais, ou quem precisa de apoio para manter o equilíbrio." }
};

export const TESTES = [
  { id: "cadeira", nome: "Sentar e levantar em 30 s", unidade: "repetições", curto: "Cadeira", maior: true,
    mede: "Força de pernas",
    como: {
      A: "Cadeira sem braços encostada na parede. Braços cruzados no peito. Conte quantas vezes levanta por completo em 30 segundos.",
      B: "Cadeira sem braços encostada na parede. Braços cruzados no peito ou, se precisar, mãos nas coxas (use a mesma forma no dia 21). Conte quantas vezes levanta em 30 segundos.",
      C: "Cadeira sem braços encostada na parede. Braços cruzados no peito ou, se precisar, mãos nas coxas (use a mesma forma no dia 21). Conte quantas vezes levanta em 30 segundos."
    } },
  { id: "flexao", nome: "Flexão em 30 s", unidade: "repetições", curto: "Flexão", maior: true,
    mede: "Força de braços e peito",
    como: {
      A: "No solo, completa ou com joelhos apoiados (escolha no dia 1 e repita a mesma no dia 21). Conte as repetições com o peito descendo perto do chão.",
      B: "Inclinada, com as mãos em um banco, mesa ou sofá firme. Conte as repetições em 30 segundos.",
      C: "Na parede, mãos na altura dos ombros e pés a um passo de distância. Conte as repetições em 30 segundos."
    } },
  { id: "prancha", nome: "Prancha", unidade: "segundos", curto: "Prancha", maior: true, teto: 180,
    mede: "Força do core",
    como: {
      A: "Prancha nos antebraços, corpo alinhado. Conte o tempo até perder a posição. Limite de 3 minutos.",
      B: "Prancha nos antebraços com os joelhos apoiados. Limite de 3 minutos.",
      C: "Prancha inclinada com as mãos apoiadas na mesa ou na parede. Limite de 3 minutos."
    } },
  { id: "marcha", nome: "Marcha parada em 2 min", unidade: "repetições", curto: "Marcha", maior: true,
    mede: "Condicionamento",
    como: {
      A: "Marche no lugar por 2 minutos elevando o joelho até o meio da coxa. Conte só as vezes que o joelho direito sobe.",
      B: "Marche no lugar por 2 minutos elevando o joelho até o meio da coxa, no seu ritmo, sem parar o cronômetro. Conte as vezes que o joelho direito sobe.",
      C: "Marche no lugar por 2 minutos elevando o joelho até o meio da coxa, com uma mão apoiada na parede ou no encosto da cadeira se precisar. Conte as vezes que o joelho direito sobe."
    } }
];

export const PADRAO = {
  nome: "Treino padrão T21",
  formato: "3 voltas de 5 exercícios, contra o relógio. O descanso é livre, mas o cronômetro não para.",
  limite: 20 * 60, penalidade: 5,
  exercicios: [
    { qtd: "10", nome: "Agachamento", A: "Agachamento livre, descendo o mais baixo que conseguir com a coluna firme.", B: "Agachar até sentar no banco ou na cadeira e levantar, sem quicar.", C: "Sentar e levantar da cadeira, podendo apoiar as mãos nas coxas." },
    { qtd: "10", nome: "Flexão", A: "No solo, completa ou com joelhos apoiados (a mesma no dia 21).", B: "Inclinada, mãos em um banco, mesa ou sofá firme.", C: "Na parede." },
    { qtd: "10 (5 cada perna)", nome: "Afundo", A: "Afundo alternado para trás.", B: "Afundo para trás segurando no encosto de uma cadeira.", C: "Subida no degrau baixo, com apoio no corrimão ou na parede." },
    { qtd: "20", nome: "Polichinelo", A: "Polichinelo.", B: "Polichinelo sem salto, um pé de cada vez.", C: "Marcha no lugar elevando os braços acima da cabeça (20 passos)." },
    { qtd: "10", nome: "Core", A: "Prancha alta com toque no ombro, alternando.", B: "Dead bug alternado, deitado(a) de costas.", C: "Sentado(a) na cadeira, elevação de joelho alternada com o tronco firme." }
  ],
  regra: "Limite de 20 minutos. Quem não terminar anota o tempo de 20:00 e quantas repetições faltaram: cada repetição faltando soma 5 segundos ao tempo."
};

export const DESAFIOS_PADRAO = [
  ["Ponto de partida", "Registre sua medida de cintura e tire a foto do dia 1 (só pra você). Hoje também tem os testes e o treino padrão."],
  ["Garrafa por perto", "Deixe a garrafa de água sempre à vista e encha pelo menos 3 vezes hoje."],
  ["Caminhada da digestão", "Faça 10 minutos de caminhada depois de uma das refeições."],
  ["Refeição sem tela", "Faça uma refeição sem celular e sem TV, prestando atenção no sabor e na saciedade."],
  ["Dormir mais cedo", "Vá para a cama 30 minutos antes do seu horário de costume."],
  ["Alongar para dormir", "5 minutos de alongamento antes de dormir."],
  ["Vitória da semana 1", "Escreva no grupo uma vitória da sua primeira semana, por menor que pareça."],
  ["Prato colorido", "Inclua pelo menos 3 cores diferentes no almoço ou no jantar."],
  ["Escada", "Troque o elevador pela escada hoje, ou suba e desça um lance de escada 5 vezes."],
  ["Pausa ativa", "A cada hora sentado(a), levante e se movimente por 2 minutos. Pelo menos 3 vezes no dia."],
  ["Proteína no café", "Inclua uma fonte de proteína no café da manhã: ovo, iogurte, queijo ou outra que você goste."],
  ["20 minutos a pé", "Caminhe 20 minutos hoje, de uma vez ou somando ao longo do dia."],
  ["Mobilidade", "10 minutos de mobilidade de quadril, ombros e tornozelos."],
  ["Como está sua disposição?", "Conte no grupo o que mudou na sua disposição e no seu sono nessas 2 semanas."],
  ["Fome ou vontade?", "Antes de beliscar, faça uma pausa de 1 minuto e pergunte a si mesmo(a): é fome ou é vontade?"],
  ["Comida de casa", "Prepare pelo menos uma refeição em casa hoje."],
  ["Respirar devagar", "3 minutos de respiração lenta antes de dormir: inspire em 4 segundos e solte em 6."],
  ["Em dupla", "Treine ou caminhe com alguém hoje e conte no grupo quem foi."],
  ["Troca inteligente", "Troque a bebida açucarada do dia por água, água com gás ou chá."],
  ["Carta para o dia 1", "Escreva para quem você era no dia 1: o que mudou?"],
  ["Linha de chegada", "Refaça os testes e o treino padrão e registre sua medida de cintura. Você chegou ao dia 21."]
].map(([titulo, desc], i) => ({ dia: i + 1, titulo, desc }));

export const PONTOS_PADRAO = {
  treinos: 280, semana: 20, desafio: 10,
  testePorPct: 2, testeTeto: 25,
  padraoPorPct: 6, padraoTeto: 25,
  cinturaPorCm: 25, cinturaTeto: 4
};

export const CONFIG_PADRAO = {
  inicio: "2027-01-04", dias: 21, encerramento: "2027-01-25",
  treinosPrevistos: 15, treinosPorSemana: 5,
  validacao: "automatica",      // "automatica": marca e já conta | "manual": a equipe aprova
  rankingVisivel: true,
  autoavaliacao: true,          // participante pode lançar os próprios testes (a equipe pode corrigir)
  linkApp: "https://www.i9treino.com.br/",
  grupo: "",
  // alunos e pacientes só fazem a inscrição; novos pagam conforme a modalidade
  valores: { online: 60, presencial: 160 },
  linkPagamento: { online: "", presencial: "" },
  pontos: PONTOS_PADRAO,
  desafios: DESAFIOS_PADRAO
};

/** Sugere a categoria pelo que a pessoa informou na inscrição. A equipe confirma. */
export const pagaInscricao = p => p.perfil !== "aluno";
export const ehPresencial = p => /presencial/i.test(p.modalidade || "");
/** Valor da inscrição: 0 para aluno/paciente; online ou presencial para quem é novo. */
export function valorInscricao(p, cfg) {
  if (!pagaInscricao(p)) return 0;
  return ehPresencial(p) ? cfg.valores.presencial : cfg.valores.online;
}
export function sugerirCategoria(idade, limitacao) {
  if (Number(idade) >= 60) return "C";
  if (limitacao) return "B";
  return "A";
}

// ---------- Datas ----------
const DIA_MS = 86400000;
function meiaNoite(iso) { const [y, m, d] = iso.split("-").map(Number); return new Date(y, m - 1, d); }
export function hojeISO(base = new Date()) {
  return `${base.getFullYear()}-${String(base.getMonth() + 1).padStart(2, "0")}-${String(base.getDate()).padStart(2, "0")}`;
}
/** Dia do desafio (1..21). 0 = antes de começar; > dias = terminou. */
export function diaAtual(cfg, base = new Date()) {
  return Math.floor((meiaNoite(hojeISO(base)) - meiaNoite(cfg.inicio)) / DIA_MS) + 1;
}
export function dataDoDia(cfg, n) {
  const d = meiaNoite(cfg.inicio); d.setDate(d.getDate() + n - 1); return d;
}
export function dataBR(d) { return `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}`; }
export const SEMANA = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];

// ---------- Utilidades ----------
export const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
export const soDigitos = s => String(s || "").replace(/\D/g, "");
export function telBR(s) {
  const d = soDigitos(s).replace(/^55(?=\d{10,11}$)/, "");
  if (d.length === 11) return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
  if (d.length === 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return s || "";
}
export function waLink(tel, texto) {
  let d = soDigitos(tel);
  if (d.length === 10 || d.length === 11) d = "55" + d;
  return `https://wa.me/${d}?text=${encodeURIComponent(texto)}`;
}
const ALFA = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
export function novoCodigo() {
  const b = new Uint8Array(6); crypto.getRandomValues(b);
  return "T21-" + Array.from(b, x => ALFA[x % ALFA.length]).join("");
}
export function normCodigo(s) {
  let c = String(s || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (c.startsWith("T21")) c = c.slice(3);
  return c ? "T21-" + c : "";
}
export function segParaMMSS(s) {
  if (s == null || s === "" || isNaN(s)) return "";
  s = Math.round(Number(s)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}
export function mmssParaSeg(t) {
  if (t == null || String(t).trim() === "") return null;
  const p = String(t).trim().split(":").map(Number);
  if (p.some(isNaN)) return null;
  return p.length === 1 ? p[0] : p[0] * 60 + (p[1] || 0);
}
export const num = v => (v === "" || v == null || isNaN(Number(v)) ? null : Number(v));
export function primeiroNome(nome) {
  const p = String(nome || "").trim().split(/\s+/);
  return p.length > 1 ? `${p[0]} ${p[p.length - 1][0]}.` : (p[0] || "");
}

// ---------- Firestore ----------
export async function carregarConfig() {
  try {
    const s = await getDoc(doc(db, COL.config, "geral"));
    const c = s.exists() ? s.data() : {};
    return { ...CONFIG_PADRAO, ...c, pontos: { ...PONTOS_PADRAO, ...(c.pontos || {}) },
      valores: { ...CONFIG_PADRAO.valores, ...(c.valores || {}) }, linkPagamento: { ...CONFIG_PADRAO.linkPagamento, ...(c.linkPagamento || {}) },
      desafios: (c.desafios && c.desafios.length ? c.desafios : DESAFIOS_PADRAO) };
  } catch (e) { console.warn(e); return { ...CONFIG_PADRAO }; }
}
export async function salvarConfig(cfg) { await setDoc(doc(db, COL.config, "geral"), JSON.parse(JSON.stringify(cfg))); }

export async function obterParticipante(codigo) {
  const s = await getDoc(doc(db, COL.part, codigo));
  return s.exists() ? { id: s.id, ...s.data() } : null;
}
export async function listarParticipantes() {
  const s = await getDocs(collection(db, COL.part));
  return s.docs.map(d => ({ id: d.id, ...d.data() }));
}
export async function salvarParticipante(p) {
  const id = p.id || novoCodigo();
  const agora = new Date().toISOString();
  const rid = p.rid || novoCodigo().slice(4) + novoCodigo().slice(4);
  const reg = JSON.parse(JSON.stringify({ ...p, id, rid, criadoEm: p.criadoEm || agora, atualizadoEm: agora }));
  await setDoc(doc(db, COL.part, id), reg);
  return reg;
}
export async function excluirParticipante(id) {
  const cs = await getDocs(query(collection(db, COL.check), where("participanteId", "==", id)));
  const b = writeBatch(db);
  cs.docs.forEach(d => b.delete(d.ref));
  b.delete(doc(db, COL.part, id));
  await b.commit();
}

export const idCheck = (pid, dia, tipo) => `${pid}__${dia}__${tipo}`;
export async function checkinsDe(pid) {
  const s = await getDocs(query(collection(db, COL.check), where("participanteId", "==", pid)));
  return s.docs.map(d => ({ id: d.id, ...d.data() }));
}
export async function todosCheckins() {
  const s = await getDocs(collection(db, COL.check));
  return s.docs.map(d => ({ id: d.id, ...d.data() }));
}
export async function marcarCheckin(pid, dia, tipo, status, por, obs = "") {
  const reg = { participanteId: pid, dia, tipo, status, por, obs, em: new Date().toISOString() };
  await setDoc(doc(db, COL.check, idCheck(pid, dia, tipo)), reg);
  return { id: idCheck(pid, dia, tipo), ...reg };
}
export async function removerCheckin(pid, dia, tipo) { await deleteDoc(doc(db, COL.check, idCheck(pid, dia, tipo))); }

export async function listarEquipe() {
  const s = await getDocs(collection(db, COL.equipe));
  return s.docs.map(d => ({ id: d.id, ...d.data() }));
}
export async function salvarMembro(m) {
  const id = m.id || ("eq-" + Date.now().toString(36));
  await setDoc(doc(db, COL.equipe, id), { ...m, id });
  return { ...m, id };
}
export async function excluirMembro(id) { await deleteDoc(doc(db, COL.equipe, id)); }

// ---------- Pontuação ----------
const conta = c => c && c.status === "aprovado";
function pct(ini, fim, maiorMelhor) {
  if (ini == null || fim == null) return null;
  if (maiorMelhor) return ((fim - ini) / Math.max(ini, 1)) * 100;
  if (!ini) return null;
  return ((ini - fim) / ini) * 100;
}
export function tempoPadrao(av) {
  if (!av) return null;
  const t = num(av.padraoSeg);
  if (t == null) return null;
  return t + (num(av.padraoFaltou) || 0) * PADRAO.penalidade;
}

/** Calcula a pontuação de um participante. checks = checkins dele. */
export function pontuar(p, checks, cfg) {
  const P = cfg.pontos, dias = cfg.dias;
  const treinos = checks.filter(c => c.tipo === "treino" && conta(c) && c.dia >= 1 && c.dia <= dias);
  const desafios = checks.filter(c => c.tipo === "desafio" && conta(c) && c.dia >= 1 && c.dia <= dias);
  const nTreinos = Math.min(treinos.length, cfg.treinosPrevistos);
  const ptTreinos = cfg.treinosPrevistos ? (nTreinos / cfg.treinosPrevistos) * P.treinos : 0;

  const semanas = [];
  for (let s = 0; s < Math.ceil(dias / 7); s++) {
    const n = treinos.filter(c => c.dia > s * 7 && c.dia <= s * 7 + 7).length;
    semanas.push(n >= cfg.treinosPorSemana);
  }
  const ptSemanas = semanas.filter(Boolean).length * P.semana;
  const ptDesafios = desafios.length * P.desafio;

  const ini = (p.avaliacoes && p.avaliacoes.inicial) || {};
  const fim = (p.avaliacoes && p.avaliacoes.final) || {};
  const testes = TESTES.map(t => {
    let a = num(ini[t.id]), b = num(fim[t.id]);
    if (t.teto) { if (a != null) a = Math.min(a, t.teto); if (b != null) b = Math.min(b, t.teto); }
    const v = pct(a, b, true);
    const pts = v == null ? 0 : Math.max(0, Math.min(v, P.testeTeto)) * P.testePorPct;
    return { id: t.id, ini: a, fim: b, pct: v, pts };
  });
  const ptTestes = testes.reduce((s, t) => s + t.pts, 0);

  const tA = tempoPadrao(ini), tB = tempoPadrao(fim);
  const vPad = pct(tA, tB, false);
  const ptPadrao = vPad == null ? 0 : Math.max(0, Math.min(vPad, P.padraoTeto)) * P.padraoPorPct;

  const cA = num(ini.cintura), cB = num(fim.cintura);
  const cm = cA != null && cB != null ? cA - cB : null;
  const ptCintura = cm == null ? 0 : Math.max(0, Math.min(cm, P.cinturaTeto)) * P.cinturaPorCm;

  const total = ptTreinos + ptSemanas + ptDesafios + ptTestes + ptPadrao + ptCintura;
  return {
    total: Math.round(total * 10) / 10,
    treinos: { n: treinos.length, contam: nTreinos, pts: ptTreinos },
    semanas: { lista: semanas, pts: ptSemanas },
    desafios: { n: desafios.length, pts: ptDesafios },
    testes: { lista: testes, pts: ptTestes },
    padrao: { ini: tA, fim: tB, pct: vPad, pts: ptPadrao },
    cintura: { ini: cA, fim: cB, cm, pts: ptCintura }
  };
}

export function maxPontos(cfg) {
  const P = cfg.pontos;
  return P.treinos + Math.ceil(cfg.dias / 7) * P.semana + cfg.dias * P.desafio
    + TESTES.length * P.testeTeto * P.testePorPct + P.padraoTeto * P.padraoPorPct + P.cinturaTeto * P.cinturaPorCm;
}

/** Ranking: participantes ativos, ordenados por total; desempate por desafios e depois testes. */
export function ranking(parts, checks, cfg) {
  const porP = {};
  checks.forEach(c => { (porP[c.participanteId] = porP[c.participanteId] || []).push(c); });
  return parts.filter(p => p.status === "ativo")
    .map(p => ({ p, s: pontuar(p, porP[p.id] || [], cfg) }))
    .sort((a, b) => b.s.total - a.s.total || b.s.desafios.n - a.s.desafios.n || b.s.testes.pts - a.s.testes.pts)
    .map((r, i) => ({ ...r, pos: i + 1 }));
}

// Ranking público: só primeiro nome e números, sem código nem WhatsApp. Atualizado pelo painel da equipe.
export async function salvarRankingPublico(r) {
  const lista = r.map(x => ({ rid: x.p.rid || "", nome: primeiroNome(x.p.nome), categoria: x.p.categoria || "A",
    treinos: x.s.treinos.n, desafios: x.s.desafios.n, testes: Math.round(x.s.testes.pts * 10) / 10, total: x.s.total }));
  await setDoc(doc(db, COL.config, "ranking"), { atualizadoEm: new Date().toISOString(), lista });
}
export async function carregarRankingPublico() {
  const s = await getDoc(doc(db, COL.config, "ranking"));
  return s.exists() ? s.data() : { atualizadoEm: "", lista: [] };
}

export const fmt = n => (Math.round(n * 10) / 10).toLocaleString("pt-BR", { maximumFractionDigits: 1 });
