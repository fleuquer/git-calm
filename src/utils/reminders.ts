import { useSyncExternalStore } from 'react';
import { sameIssue } from './cardHistory';

/**
 * Lembretes presos a um card ("lembrar que preciso fazer tal coisa aqui"): passageiros, somem
 * quando marcados como feitos. Pessoais e por navegador, como os cards fixados. Com hora marcada,
 * o git-calm avisa na tela quando chega a hora.
 */
export interface Reminder {
  id: string;
  number: number;
  repo?: string;
  title: string;
  url: string;
  texto: string;
  /** Quando avisar (ISO); sem hora, fica só no card */
  quando: string | null;
  criadoEm: string;
  /** Já avisou desta hora (dispensado sem adiar nem concluir) */
  avisado?: boolean;
}

export type ReminderCard = { number: number; repo?: string; title: string; url: string };

const KEY = 'gitcalm_lembretes';

function load(): Reminder[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(parsed)
      ? parsed.filter(r => r && typeof r.id === 'string' && typeof r.number === 'number' && typeof r.texto === 'string')
      : [];
  } catch {
    return [];
  }
}

let items: Reminder[] = load();
const listeners = new Set<() => void>();

function save(next: Reminder[]) {
  items = next;
  try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* só em memória */ }
  listeners.forEach(l => l());
}

// outra aba do navegador mexeu nos lembretes
if (typeof window !== 'undefined') {
  window.addEventListener('storage', e => {
    if (e.key !== KEY) return;
    items = load();
    listeners.forEach(l => l());
  });
}

const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };

/** Todos os lembretes, os com hora mais próxima primeiro e os sem hora no fim */
export function useReminders(): Reminder[] {
  return useSyncExternalStore(subscribe, () => items, () => items);
}

/** O card tem algum lembrete meu */
export function useHasCardReminders(card: { number: number; repo?: string } | null): boolean {
  const all = useReminders();
  return !!card && all.some(r => sameIssue(r, card));
}

export function sortReminders(list: Reminder[]): Reminder[] {
  return [...list].sort((a, b) =>
    (a.quando ?? '9') < (b.quando ?? '9') ? -1 : (a.quando ?? '9') > (b.quando ?? '9') ? 1 : a.criadoEm.localeCompare(b.criadoEm));
}

export function remindersOf(list: Reminder[], card: { number: number; repo?: string }): Reminder[] {
  return sortReminders(list.filter(r => sameIssue(r, card)));
}

export function isDue(r: Reminder, now = Date.now()): boolean {
  return !!r.quando && new Date(r.quando).getTime() <= now;
}

export function addReminder(card: ReminderCard, texto: string, quando: Date | null): void {
  save([...items, {
    id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
    number: card.number,
    repo: card.repo,
    title: card.title,
    url: card.url,
    texto: texto.trim(),
    quando: quando ? quando.toISOString() : null,
    criadoEm: new Date().toISOString(),
  }]);
}

export function updateReminder(id: string, patch: Partial<Pick<Reminder, 'texto' | 'quando' | 'avisado'>>): void {
  save(items.map(r => {
    if (r.id !== id) return r;
    const next = { ...r, ...patch };
    // hora nova: avisa de novo
    if ('quando' in patch) next.avisado = false;
    return next;
  }));
}

/** Feito: o lembrete some */
export function removeReminder(id: string): void {
  save(items.filter(r => r.id !== id));
}

/** Card aberto de novo: atualiza o título guardado, se mudou no GitHub */
export function refreshReminderCard(card: ReminderCard): void {
  if (!items.some(r => sameIssue(r, card) && (r.title !== card.title || r.url !== card.url))) return;
  save(items.map(r => (sameIssue(r, card) ? { ...r, title: card.title, url: card.url } : r)));
}

// ── Atalhos de hora ─────────────────────────────────────────────────────────────────────────
export interface WhenOption { rotulo: string; quando: () => Date }

const at = (dias: number, hora: number) => {
  const d = new Date();
  d.setDate(d.getDate() + dias);
  d.setHours(hora, 0, 0, 0);
  return d;
};

/** "Daqui 1 hora", "Hoje às 17h" (se ainda não passou), "Amanhã às 9h", "Segunda às 9h" */
export function whenOptions(): WhenOption[] {
  const out: WhenOption[] = [{ rotulo: 'Daqui 1 hora', quando: () => new Date(Date.now() + 3_600_000) }];
  if (new Date().getHours() < 16) out.push({ rotulo: 'Hoje às 17h', quando: () => at(0, 17) });
  out.push({ rotulo: 'Amanhã às 9h', quando: () => at(1, 9) });
  const dow = new Date().getDay();
  // sexta, sábado ou domingo: a próxima segunda
  if (dow === 5 || dow === 6 || dow === 0) out.push({ rotulo: 'Segunda às 9h', quando: () => at(((8 - dow) % 7) || 7, 9) });
  return out;
}

/** "hoje 17:00", "amanhã 09:00", "seg 02/12 09:00" */
export function formatWhen(iso: string): string {
  const d = new Date(iso);
  const hora = d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  const dia = new Date(d); dia.setHours(0, 0, 0, 0);
  const hoje = new Date(); hoje.setHours(0, 0, 0, 0);
  const diff = Math.round((dia.getTime() - hoje.getTime()) / 86_400_000);
  if (diff === 0) return `hoje ${hora}`;
  if (diff === 1) return `amanhã ${hora}`;
  if (diff === -1) return `ontem ${hora}`;
  return `${d.toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit' }).replace('.', '')} ${hora}`;
}

/** Valor para o <input type="datetime-local"> */
export function toLocalInput(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}
