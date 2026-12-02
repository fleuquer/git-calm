import { useEffect, useRef, useState } from 'react';
import { AlarmClock, Check, Minus, Pencil, Plus, StickyNote } from 'lucide-react';
import {
  addReminder,
  formatWhen,
  isDue,
  remindersOf,
  removeReminder,
  toLocalInput,
  updateReminder,
  useReminders,
  whenOptions,
  type Reminder,
  type ReminderCard,
} from '../utils/reminders';

/** O relógio anda: reavalia o que já venceu a cada meio minuto */
function useNow(ms = 30_000): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(t);
  }, [ms]);
  return now;
}

// ── Formulário (novo ou editar) ─────────────────────────────────────────────────────────────
function ReminderForm({ initial, onSave, onCancel }: {
  initial?: Reminder;
  onSave: (texto: string, quando: Date | null) => void;
  onCancel: () => void;
}) {
  const [texto, setTexto] = useState(initial?.texto ?? '');
  const [quando, setQuando] = useState<Date | null>(initial?.quando ? new Date(initial.quando) : null);
  const [custom, setCustom] = useState(false);
  const ref = useRef<HTMLTextAreaElement>(null);
  useEffect(() => { ref.current?.focus(); }, []);
  const opts = whenOptions();
  const save = () => { if (texto.trim()) onSave(texto.trim(), quando); };

  const chip = (ativo: boolean) =>
    `px-2 py-0.5 rounded-full text-[11px] border transition-colors ${
      ativo
        ? 'bg-amber-500 border-amber-500 text-white'
        : 'border-amber-300 dark:border-amber-500/40 text-amber-800 dark:text-amber-200 hover:bg-amber-100 dark:hover:bg-amber-500/20'
    }`;

  return (
    // fundo sólido: também aparece por cima do quadro, na coluna ao lado do card
    <div className="rounded-lg bg-amber-50 dark:bg-[#2e281a] border border-amber-200 dark:border-amber-500/40 p-2.5 space-y-2 shadow-md">
      <textarea
        ref={ref}
        value={texto}
        onChange={e => setTexto(e.target.value)}
        onKeyDown={e => {
          if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); save(); }
          if (e.key === 'Escape') { e.stopPropagation(); onCancel(); }
        }}
        rows={2}
        maxLength={500}
        placeholder="Lembrar de… (ex.: cobrar o retorno do cliente)"
        className="w-full resize-none bg-transparent text-sm text-amber-950 dark:text-amber-50 placeholder:text-amber-700/50 dark:placeholder:text-amber-200/40 outline-none"
      />
      <div className="flex flex-wrap items-center gap-1.5">
        <AlarmClock size={12} className="text-amber-600 dark:text-amber-400" />
        <button type="button" onClick={() => { setQuando(null); setCustom(false); }} className={chip(!quando && !custom)}>Sem hora</button>
        {opts.map(o => (
          <button key={o.rotulo} type="button" onClick={() => { setQuando(o.quando()); setCustom(false); }} className={chip(false)}>
            {o.rotulo}
          </button>
        ))}
        <button type="button" onClick={() => { setCustom(true); if (!quando) setQuando(new Date(Date.now() + 3_600_000)); }} className={chip(custom)}>
          Escolher…
        </button>
      </div>
      {custom && (
        <input
          type="datetime-local"
          value={quando ? toLocalInput(quando) : ''}
          onChange={e => setQuando(e.target.value ? new Date(e.target.value) : null)}
          className="px-2 py-1 rounded border border-amber-300 dark:border-amber-500/40 bg-white dark:bg-gray-900 text-xs text-gray-800 dark:text-gray-100"
        />
      )}
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <span className="text-[11px] text-amber-800 dark:text-amber-200">
          {quando ? <>Aviso na tela {formatWhen(quando.toISOString())}</> : 'Fica só no card, sem aviso'}
        </span>
        <button type="button" onClick={onCancel} className="ml-auto px-2 py-1 text-xs text-amber-800 dark:text-amber-200 hover:underline">Cancelar</button>
        <button
          type="button"
          onClick={save}
          disabled={!texto.trim()}
          className="px-2.5 py-1 rounded-md bg-amber-500 hover:bg-amber-600 disabled:opacity-40 text-white text-xs font-medium"
        >
          {initial ? 'Salvar' : 'Criar lembrete'}
        </button>
      </div>
    </div>
  );
}

// ── Adiar ───────────────────────────────────────────────────────────────────────────────────
export function SnoozeMenu({ reminder, onDone, className = '', up = false, paper = false }: { reminder: Reminder; onDone?: () => void; className?: string; up?: boolean; /** sobre a nota amarela clara, também no tema escuro */ paper?: boolean }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [open]);
  return (
    <div className={`relative ${className}`} ref={ref}>
      <button
        type="button"
        onClick={() => setOpen(v => !v)}
        title="Adiar"
        className={`flex items-center gap-1 px-1.5 py-0.5 rounded text-[11px] ${paper ? 'text-amber-900 hover:bg-amber-300/50' : 'text-amber-800 dark:text-amber-200 hover:bg-amber-200/60 dark:hover:bg-amber-500/20'}`}
      >
        <AlarmClock size={12} /> Adiar
      </button>
      {open && (
        <div className={`absolute right-0 z-20 w-40 ${up ? 'bottom-full mb-1' : 'top-full mt-1'} py-1 rounded-lg bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 shadow-xl`}>
          {whenOptions().map(o => (
            <button
              key={o.rotulo}
              type="button"
              onClick={() => { updateReminder(reminder.id, { quando: o.quando().toISOString() }); setOpen(false); onDone?.(); }}
              className="w-full text-left px-3 py-1.5 text-xs text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700/60"
            >
              {o.rotulo}
            </button>
          ))}
          <button
            type="button"
            onClick={() => { updateReminder(reminder.id, { quando: null }); setOpen(false); onDone?.(); }}
            className="w-full text-left px-3 py-1.5 text-xs text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-700/60"
          >
            Tirar a hora
          </button>
        </div>
      )}
    </div>
  );
}

// ── Dentro do card: botão no cabeçalho ──────────────────────────────────────────────────────
export function CardReminderButton({ card, onClick }: { card: { number: number; repo?: string }; onClick: () => void }) {
  const list = remindersOf(useReminders(), card);
  const now = useNow();
  const vencido = list.some(r => isDue(r, now));
  return (
    <button
      onClick={onClick}
      className="relative p-1.5 hover:bg-gray-100 dark:hover:bg-gray-700 rounded transition-colors"
      title={list.length ? `Novo lembrete (${list.length} neste card)` : 'Criar lembrete neste card (só você vê)'}
    >
      <StickyNote size={16} className={list.length ? 'text-amber-500 fill-amber-100 dark:fill-amber-500/20' : 'text-gray-600 dark:text-gray-400'} />
      {list.length > 0 && (
        <span className={`absolute -top-0.5 -right-0.5 min-w-3.5 h-3.5 px-0.5 rounded-full text-[9px] font-semibold text-white flex items-center justify-center ${vencido ? 'bg-red-500' : 'bg-amber-500'}`}>
          {list.length}
        </span>
      )}
    </button>
  );
}

// ── Dentro do card: as notas adesivas ───────────────────────────────────────────────────────
/**
 * Lembretes do card como notas adesivas. "lado": quadro flutuante sobre o canto do card (não
 * empurra o card), que recolhe num selo pequeno; "dentro": faixa abaixo do cabeçalho.
 */
export function CardReminderNotes({ card, adding, onAddingChange, variant = 'lado', className = '', collapsed = false, onCollapsedChange }: {
  card: ReminderCard;
  adding: boolean;
  onAddingChange: (v: boolean) => void;
  variant?: 'lado' | 'dentro';
  className?: string;
  /** "lado": recolhido num selo com a quantidade (clique abre de novo) */
  collapsed?: boolean;
  onCollapsedChange?: (v: boolean) => void;
}) {
  const list = remindersOf(useReminders(), card);
  const now = useNow();
  const [editing, setEditing] = useState<string | null>(null);

  if (!list.length && !adding) return null;
  const lado = variant === 'lado';

  if (lado && collapsed && !adding) {
    const vencido = list.some(r => isDue(r, now));
    return (
      <button
        onClick={e => { e.stopPropagation(); onCollapsedChange?.(false); }}
        title={`${tooltip(list)}\n\nClique para mostrar`}
        className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg shadow-lg text-xs font-semibold text-white ${
          vencido ? 'bg-red-500 hover:bg-red-600' : 'bg-yellow-500 hover:bg-yellow-600'
        }`}
      >
        <NoteIcon size={13} />
        {list.length === 1 ? '1 lembrete' : `${list.length} lembretes`}
      </button>
    );
  }

  return (
    <div
      className={`${lado ? 'space-y-3 rounded-xl bg-gray-900/80 backdrop-blur-md ring-1 ring-white/10 shadow-2xl' : 'space-y-1.5'} ${className}`}
      onClick={e => e.stopPropagation()}
    >
      {lado && (
        <div className="flex items-center gap-1.5 px-1 text-[11px] font-semibold uppercase tracking-wider text-white/90">
          <StickyNote size={12} /> Meus lembretes
          {!adding && (
            <button
              onClick={() => onAddingChange(true)}
              title="Novo lembrete neste card"
              className="ml-auto p-0.5 rounded text-white/70 hover:text-white hover:bg-white/15"
            >
              <Plus size={14} />
            </button>
          )}
          {onCollapsedChange && (
            <button
              onClick={() => { onAddingChange(false); onCollapsedChange(true); }}
              title="Recolher (fica só um selo no canto; vale para os próximos cards)"
              className={`${adding ? 'ml-auto ' : ''}p-0.5 rounded text-white/70 hover:text-white hover:bg-white/15`}
            >
              <Minus size={14} />
            </button>
          )}
        </div>
      )}
      {list.map((r, i) => editing === r.id ? (
        <ReminderForm
          key={r.id}
          initial={r}
          onSave={(texto, quando) => { updateReminder(r.id, { texto, quando: quando ? quando.toISOString() : null }); setEditing(null); }}
          onCancel={() => setEditing(null)}
        />
      ) : (
        <div
          key={r.id}
          className={`group relative border ${
            lado
              ? `rounded-sm px-3 pt-3 pb-2 shadow-lg transition-transform hover:rotate-0 ${i % 2 ? 'rotate-1' : '-rotate-1'}`
              : 'flex items-start gap-2 rounded-lg px-2.5 py-1.5 shadow-sm'
          } ${
            isDue(r, now)
              ? 'bg-amber-200 dark:bg-amber-300 border-red-400'
              : lado ? 'bg-amber-100 dark:bg-amber-200 border-amber-200' : 'bg-amber-50 dark:bg-amber-500/10 border-amber-200 dark:border-amber-500/30'
          }`}
        >
          {lado && <span aria-hidden className="absolute -top-1.5 left-1/2 -translate-x-1/2 w-10 h-3 rounded-sm bg-white/50 dark:bg-white/40 shadow-sm" />}
          {!lado && <StickyNote size={14} className="shrink-0 mt-0.5 text-amber-500" />}
          <div className="min-w-0 flex-1">
            <p className={`text-sm whitespace-pre-wrap break-words ${lado ? 'text-amber-950' : 'text-amber-950 dark:text-amber-50'}`}>{r.texto}</p>
            <p className={`mt-0.5 text-[11px] ${isDue(r, now) ? 'text-red-700 font-semibold' : lado ? 'text-amber-800/80' : 'text-amber-700 dark:text-amber-300/80'}`}>
              {r.quando ? <>{isDue(r, now) ? 'Era para ' : 'Aviso '}{formatWhen(r.quando)}</> : 'Sem hora'}
            </p>
          </div>
          <div className={`flex items-center gap-0.5 ${lado ? 'mt-1.5 -mx-1' : 'shrink-0'}`}>
            <button
              onClick={() => setEditing(r.id)}
              title="Editar"
              className={`p-1 rounded ${lado ? 'text-amber-900 hover:bg-amber-300/50' : 'text-amber-700 dark:text-amber-300 hover:bg-amber-200/60 dark:hover:bg-amber-500/20 opacity-0 group-hover:opacity-100'}`}
            >
              <Pencil size={12} />
            </button>
            <SnoozeMenu reminder={r} className={lado ? 'ml-auto' : ''} paper={lado} />
            <button
              onClick={() => removeReminder(r.id)}
              title="Feito (apaga o lembrete)"
              className={`flex items-center gap-1 px-1.5 py-0.5 rounded text-[11px] font-medium ${lado ? 'text-emerald-800 hover:bg-emerald-200/60' : 'text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-500/20'}`}
            >
              <Check size={12} /> Feito
            </button>
          </div>
        </div>
      ))}
      {adding && (
        <ReminderForm
          onSave={(texto, quando) => { addReminder(card, texto, quando); onAddingChange(false); }}
          onCancel={() => onAddingChange(false)}
        />
      )}
      {lado && (
        <p className="px-1 text-[10px] text-white/70">Só você vê. Somem ao marcar "Feito".</p>
      )}
    </div>
  );
}

// ── No quadro ───────────────────────────────────────────────────────────────────────────────
/** Selo no cabeçalho do card do quadro: nota amarela com quantos lembretes (vermelha se venceu) */
export function CardRemindersBadge({ repo, number }: { repo?: string; number: number }) {
  const list = remindersOf(useReminders(), { number, repo });
  const now = useNow();
  if (!list.length) return null;
  const vencido = list.some(r => isDue(r, now));
  const n = list.length;
  return (
    <span
      title={tooltip(list)}
      className={`flex items-center justify-center gap-0.5 h-5 rounded-md text-white text-[11px] font-bold shadow-sm ${n > 1 ? 'px-1' : 'w-5'} ${
        vencido ? 'bg-red-500 animate-pulse' : 'bg-yellow-500'
      }`}
    >
      <NoteIcon size={15} />
      {n > 1 && n}
    </span>
  );
}

/** Nota adesiva cheia (Font Awesome Free "note-sticky", licença CC BY 4.0), no tamanho dos ícones do lucide */
function NoteIcon({ size = 12 }: { size?: number }) {
  return (
    <svg viewBox="0 0 640 640" width={size} height={size} fill="currentColor" aria-hidden className="shrink-0">
      <path d="M160 544C124.7 544 96 515.3 96 480L96 160C96 124.7 124.7 96 160 96L480 96C515.3 96 544 124.7 544 160L544 373.5C544 390.5 537.3 406.8 525.3 418.8L418.7 525.3C406.7 537.3 390.4 544 373.4 544L160 544zM485.5 368L392 368C378.7 368 368 378.7 368 392L368 485.5L485.5 368z" />
    </svg>
  );
}

/** Nota adesiva abaixo do título do card: o texto do lembrete mais próximo, e quantos mais */
export function CardReminderStrip({ repo, number }: { repo?: string; number: number }) {
  const list = remindersOf(useReminders(), { number, repo });
  const now = useNow();
  if (!list.length) return null;
  const r = list[0];
  const vencido = list.some(x => isDue(x, now));
  return (
    <div
      title={tooltip(list)}
      className={`mb-1.5 flex items-center gap-1.5 px-2 py-1 rounded-sm border-l-[3px] shadow-sm text-[11px] ${
        vencido
          ? 'bg-red-50 dark:bg-red-500/15 border-red-500 text-red-800 dark:text-red-200'
          : 'bg-amber-100 dark:bg-amber-400/15 border-amber-400 text-amber-900 dark:text-amber-100'
      }`}
    >
      <StickyNote size={12} className={`shrink-0 ${vencido ? 'text-red-500' : 'text-amber-500'}`} />
      <span className="truncate">{r.texto}</span>
      {r.quando && <span className={`shrink-0 ${isDue(r, now) ? 'font-semibold' : 'opacity-70'}`}>{formatWhen(r.quando)}</span>}
      {list.length > 1 && <span className="shrink-0 font-semibold opacity-80">+{list.length - 1}</span>}
    </div>
  );
}

function tooltip(list: Reminder[]): string {
  const linhas = list.map(r => `• ${r.texto}${r.quando ? ` (${formatWhen(r.quando)})` : ''}`).join('\n');
  return `${list.length === 1 ? 'Meu lembrete' : `Meus ${list.length} lembretes`}:\n${linhas}`;
}
