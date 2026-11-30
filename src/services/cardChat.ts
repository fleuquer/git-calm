/**
 * Conversa nos cards: mensagens da equipe presas a um card, guardadas no Supabase por 30 dias
 * e que não vão para o GitHub.
 *
 * Quem recebe o aviso de cada mensagem: quem está ligado ao card (abriu a issue, é responsável,
 * comentou no GitHub ou já falou na conversa) e quem foi mencionado com @. A lista vai na coluna
 * "mencoes" da mensagem; quem foi mencionado de fato sai do próprio texto (parseMentions).
 */
import { supabaseRest } from './supabase';
import { sendOrgEvent } from './orgEvents';
import { presenceCardKey } from './presence';

export interface ChatMessage {
  id: string;
  org: string;
  card_key: string;
  card_numero: number;
  card_repo: string;
  card_titulo: string;
  autor: string;
  autor_nome: string;
  autor_avatar: string;
  texto: string;
  mencoes: string[];
  criado_em: string;
}

export interface ChatCard { number: number; repo?: string; title: string }
export interface ChatAuthor { login: string; nome: string; avatar: string }

const TABLE = 'gitcalm_card_chat';
export const CHAT_RETENTION_DAYS = 30;

const since = (days: number) => new Date(Date.now() - days * 86_400_000).toISOString();

/** Logins mencionados com @ (sem repetir, sem a própria pessoa) */
export function parseMentions(texto: string, me?: string): string[] {
  const out = new Set<string>();
  for (const m of texto.matchAll(/(^|[^\w`])@([A-Za-z0-9](?:[A-Za-z0-9-]{0,38}))/g)) out.add(m[2].toLowerCase());
  if (me) out.delete(me.toLowerCase());
  return [...out];
}

/** Quem vai receber o aviso: os ligados ao card mais os mencionados, sem quem escreveu */
export function chatRecipients(texto: string, autor: string, participantes: string[]): string[] {
  const me = autor.toLowerCase();
  const out = new Set(participantes.map(l => l.toLowerCase()).filter(l => l && !l.endsWith('[bot]')));
  for (const l of parseMentions(texto)) out.add(l);
  out.delete(me);
  return [...out];
}

/** A mensagem me chamou com @ (e não só me avisou por eu estar no card) */
export function mentionsMe(m: ChatMessage, login: string): boolean {
  return parseMentions(m.texto).includes(login.toLowerCase());
}

export function listCardMessages(githubToken: string, org: string, card: { number: number; repo?: string }): Promise<ChatMessage[]> {
  const key = encodeURIComponent(presenceCardKey(card.repo, card.number));
  return supabaseRest<ChatMessage[]>(
    githubToken,
    org,
    `${TABLE}?card_key=eq.${key}&criado_em=gte.${encodeURIComponent(since(CHAT_RETENTION_DAYS))}&order=criado_em.asc&limit=500`,
  );
}

export async function postCardMessage(
  githubToken: string,
  org: string,
  card: ChatCard,
  autor: ChatAuthor,
  texto: string,
  /** Quem está ligado ao card e deve ser avisado mesmo sem @ */
  participantes: string[] = [],
): Promise<ChatMessage> {
  const [msg] = await supabaseRest<ChatMessage[]>(githubToken, org, TABLE, {
    method: 'POST',
    prefer: 'return=representation',
    body: {
      org: org.toLowerCase(),
      card_key: presenceCardKey(card.repo, card.number),
      card_numero: card.number,
      card_repo: card.repo ?? '',
      card_titulo: card.title,
      autor: autor.login,
      autor_nome: autor.nome,
      autor_avatar: autor.avatar,
      texto,
      mencoes: chatRecipients(texto, autor.login, participantes),
    },
  });
  sendOrgEvent({ tipo: 'chat', msg });
  return msg;
}

export async function deleteCardMessage(githubToken: string, org: string, msg: ChatMessage): Promise<void> {
  await supabaseRest(githubToken, org, `${TABLE}?id=eq.${msg.id}`, { method: 'DELETE' });
  sendOrgEvent({ tipo: 'chat-apagada', cardKey: msg.card_key, id: msg.id });
}

/** Mensagens que me avisaram depois de um momento (para avisar do que chegou enquanto estava fora) */
export function listMyMentions(githubToken: string, org: string, login: string, after: string): Promise<ChatMessage[]> {
  return supabaseRest<ChatMessage[]>(
    githubToken,
    org,
    `${TABLE}?mencoes=cs.${encodeURIComponent(`{${login.toLowerCase()}}`)}&criado_em=gt.${encodeURIComponent(after)}&order=criado_em.desc&limit=50`,
  );
}

/**
 * Mensagens recentes para a lista de conversas: as minhas (escrevi ou fui avisado) ou as de toda
 * a equipe. A lista agrupa por card.
 */
export function listRecentMessages(githubToken: string, org: string, login: string, todas: boolean): Promise<ChatMessage[]> {
  const me = login.toLowerCase();
  const filtro = todas ? '' : `&or=${encodeURIComponent(`(mencoes.cs.{${me}},autor.ilike.${me})`)}`;
  return supabaseRest<ChatMessage[]>(
    githubToken,
    org,
    `${TABLE}?criado_em=gte.${encodeURIComponent(since(CHAT_RETENTION_DAYS))}${filtro}&order=criado_em.desc&limit=400`,
  );
}

export interface ChatThread {
  cardKey: string;
  numero: number;
  repo: string;
  titulo: string;
  /** Mensagem mais recente */
  ultima: ChatMessage;
  total: number;
  /** Quem já falou na conversa (mais recente primeiro) */
  autores: { login: string; nome: string; avatar: string }[];
}

/** Agrupa as mensagens por card, da conversa mais recente para a mais antiga */
export function groupThreads(msgs: ChatMessage[]): ChatThread[] {
  const map = new Map<string, ChatThread>();
  for (const m of [...msgs].sort((a, b) => (a.criado_em < b.criado_em ? 1 : -1))) {
    let t = map.get(m.card_key);
    if (!t) {
      t = { cardKey: m.card_key, numero: m.card_numero, repo: m.card_repo, titulo: m.card_titulo, ultima: m, total: 0, autores: [] };
      map.set(m.card_key, t);
    }
    t.total++;
    if (!t.autores.some(a => a.login.toLowerCase() === m.autor.toLowerCase())) {
      t.autores.push({ login: m.autor, nome: m.autor_nome || m.autor, avatar: m.autor_avatar });
    }
  }
  return [...map.values()];
}

// ── Menções já vistas (por navegador) ───────────────────────────────────────────────────────
const seenKey = (org: string, login: string) => `gitcalm_conversa_mencoes_vistas:${org.toLowerCase()}:${login.toLowerCase()}`;

/** Até quando as menções já foram vistas; na primeira vez, os últimos 7 dias contam como novos */
export function getMentionsSeenAt(org: string, login: string): string {
  try { return localStorage.getItem(seenKey(org, login)) ?? since(7); } catch { return since(7); }
}

export function setMentionsSeenAt(org: string, login: string, iso: string): void {
  try {
    const prev = localStorage.getItem(seenKey(org, login));
    if (!prev || prev < iso) localStorage.setItem(seenKey(org, login), iso);
  } catch { /* sem armazenamento: avisa de novo na próxima vez */ }
}

// ── Conversas já lidas, por card (por navegador) ────────────────────────────────────────────
// "base": antes disso tudo conta como lido (na primeira vez, os últimos 7 dias contam como novos)
type ReadState = { base: string; cards: Record<string, string> };
const readKey = (org: string, login: string) => `gitcalm_conversa_lidas:${org.toLowerCase()}:${login.toLowerCase()}`;
const readListeners = new Set<() => void>();

function loadRead(org: string, login: string): ReadState {
  try {
    const raw = localStorage.getItem(readKey(org, login));
    if (raw) {
      const r = JSON.parse(raw) as ReadState;
      if (r && typeof r.base === 'string' && r.cards) return r;
    }
  } catch { /* começa do zero */ }
  const r: ReadState = { base: since(7), cards: {} };
  try { localStorage.setItem(readKey(org, login), JSON.stringify(r)); } catch { /* sem armazenamento */ }
  return r;
}

/** Para conferir várias mensagens de uma vez: lê o que já foi lido uma vez só */
export function unreadChecker(org: string, login: string): (m: ChatMessage) => boolean {
  const r = loadRead(org, login);
  const me = login.toLowerCase();
  return m => m.autor.toLowerCase() !== me && m.criado_em > (r.cards[m.card_key] ?? r.base);
}

/** A mensagem é de outra pessoa e chegou depois da última vez que abri a conversa do card */
export function isUnread(org: string, login: string, m: ChatMessage): boolean {
  return unreadChecker(org, login)(m);
}

/** Abri a conversa do card e vi até esta mensagem */
export function markCardRead(org: string, login: string, cardKey: string, iso: string): void {
  const r = loadRead(org, login);
  if ((r.cards[cardKey] ?? r.base) >= iso) return;
  r.cards[cardKey] = iso;
  // o que passou dos 30 dias já foi apagado do Supabase
  const old = since(CHAT_RETENTION_DAYS + 1);
  for (const [k, v] of Object.entries(r.cards)) if (v < old) delete r.cards[k];
  try { localStorage.setItem(readKey(org, login), JSON.stringify(r)); } catch { /* sem armazenamento */ }
  readListeners.forEach(fn => fn());
}

export function onChatReadChange(fn: () => void): () => void {
  readListeners.add(fn);
  return () => { readListeners.delete(fn); };
}

// ── Abrir o card direto na conversa (ex.: ao clicar no aviso de menção) ─────────────────────
let chatTabRequest: string | null = null;

export function requestChatTab(cardKey: string): void {
  chatTabRequest = cardKey;
}

/** O card que está abrindo pediu para começar na conversa? (vale uma vez) */
export function consumeChatTabRequest(cardKey: string): boolean {
  if (chatTabRequest !== cardKey) return false;
  chatTabRequest = null;
  return true;
}
