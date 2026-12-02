import { useEffect, useSyncExternalStore } from 'react';
import { GitHubService } from '../services/github';
import { parseTasks } from './taskProgress';

/**
 * Etapas escritas nos comentários dos cards, para o quadro mostrar o total do card (descrição +
 * comentários). A lista de cards não traz os comentários: eles são buscados em segundo plano, em
 * lotes, só para cards com comentários, e ficam guardados no navegador até o card mudar
 * (updatedAt). O card aberto também atualiza a contagem na hora.
 */
interface Entry { u: string; done: number; total: number }
type CardRef = { repo?: string; number: number; updatedAt: string; totalComments?: number };

const KEY = 'gitcalm_etapas_comentarios';
const MAX_ENTRIES = 1500;
const BATCH = 20;

const keyOf = (c: { repo?: string; number: number }) => `${(c.repo ?? '').toLowerCase()}#${c.number}`;

function load(): Record<string, Entry> {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? '{}');
    return v && typeof v === 'object' ? v : {};
  } catch {
    return {};
  }
}

let cache: Record<string, Entry> = load();
const listeners = new Set<() => void>();
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };

function persist() {
  const keys = Object.keys(cache);
  if (keys.length > MAX_ENTRIES) {
    // guarda só os mais recentes
    const keep = keys.sort((a, b) => cache[b].u.localeCompare(cache[a].u)).slice(0, MAX_ENTRIES);
    cache = Object.fromEntries(keep.map(k => [k, cache[k]]));
  }
  try { localStorage.setItem(KEY, JSON.stringify(cache)); } catch { /* só em memória */ }
}

function put(updates: Array<[string, Entry]>) {
  if (!updates.length) return;
  cache = { ...cache };
  for (const [k, e] of updates) cache[k] = e;
  persist();
  listeners.forEach(l => l());
}

// ── Busca em segundo plano ─────────────────────────────────────────────────────────────────
let auth: { token: string; org: string } | null = null;
const queue = new Map<string, CardRef>();
const inflight = new Set<string>();
let timer: ReturnType<typeof setTimeout> | undefined;

/** Token e organização para buscar os comentários (o App chama ao entrar) */
export function configureCommentSteps(token: string, org: string) {
  auth = token && org ? { token, org } : null;
  // cards que pediram a contagem antes do login
  if (auth && queue.size) { clearTimeout(timer); timer = setTimeout(flush, 400); }
}

function enqueue(card: CardRef) {
  const k = keyOf(card);
  if (inflight.has(k) || !card.repo) return;
  queue.set(k, card);
  clearTimeout(timer);
  timer = setTimeout(flush, 400);
}

async function flush() {
  if (!auth || !queue.size) return;
  const { token, org } = auth;
  const cards = [...queue.values()];
  queue.clear();
  cards.forEach(c => inflight.add(keyOf(c)));
  const service = new GitHubService(token);
  for (let i = 0; i < cards.length; i += BATCH) {
    const batch = cards.slice(i, i + BATCH);
    try {
      const bodies = await service.getCommentBodiesBatch(org, batch.map(c => ({ repo: c.repo ?? '', number: c.number })));
      put(batch.flatMap(c => {
        const list = bodies.get(keyOf(c));
        if (!list) return [];
        const tasks = list.flatMap(b => parseTasks(b));
        return [[keyOf(c), { u: c.updatedAt, done: tasks.filter(t => t.checked).length, total: tasks.length }] as [string, Entry]];
      }));
    } catch {
      /* sem acesso ou limite da API: fica só a contagem da descrição */
    } finally {
      batch.forEach(c => inflight.delete(keyOf(c)));
    }
  }
}

/**
 * Etapas nos comentários do card ({done, total}), ou null se ainda não sabe. Pede a contagem
 * quando falta ou o card mudou desde a última vez (enquanto isso, mostra a anterior).
 */
export function useCommentSteps(card: CardRef): { done: number; total: number } | null {
  const k = keyOf(card);
  const entry = useSyncExternalStore(subscribe, () => cache[k], () => cache[k]);
  const noComments = card.totalComments === 0;
  const fresh = !!entry && entry.u === card.updatedAt;
  useEffect(() => {
    if (!noComments && !fresh) enqueue(card);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- basta reagir à chave e à data do card
  }, [k, card.updatedAt, noComments, fresh]);
  if (noComments) return null;
  return entry ? { done: entry.done, total: entry.total } : null;
}

/** O card aberto contou as etapas dos comentários: atualiza o quadro na hora */
export function setCommentSteps(card: { repo?: string; number: number; updatedAt: string }, done: number, total: number) {
  const k = keyOf(card);
  const cur = cache[k];
  if (cur && cur.done === done && cur.total === total && cur.u === card.updatedAt) return;
  put([[k, { u: card.updatedAt, done, total }]]);
}
