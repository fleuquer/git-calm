import { useEffect, useRef, useState } from 'react';
import { Check, StickyNote, X } from 'lucide-react';
import { formatWhen, isDue, removeReminder, sortReminders, updateReminder, useReminders, type Reminder } from '../utils/reminders';
import { sameIssue } from '../utils/cardHistory';
import { SnoozeMenu } from './CardReminders';

interface Props {
  /** Card aberto agora: o lembrete dele já aparece lá dentro */
  openCard?: { number: number; repo?: string } | null;
  onOpen: (r: Reminder) => void;
}

const MAX = 3;

/**
 * Chegou a hora de um lembrete: aviso na tela (e do sistema, se a aba estiver em segundo plano
 * e as notificações liberadas). Abrir, adiar, marcar como feito ou dispensar (o lembrete continua
 * no card, sem novo aviso).
 */
export function ReminderToasts({ openCard, onOpen }: Props) {
  const all = useReminders();
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 20_000);
    // voltou para a aba: confere na hora
    const vis = () => { if (document.visibilityState === 'visible') setNow(Date.now()); };
    document.addEventListener('visibilitychange', vis);
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', vis); };
  }, []);

  const due = sortReminders(all.filter(r => isDue(r, now) && !r.avisado && !(openCard && sameIssue(r, openCard))));

  // notificação do sistema uma vez por lembrete (e por hora marcada)
  const notified = useRef(new Set<string>());
  const onOpenRef = useRef(onOpen);
  useEffect(() => { onOpenRef.current = onOpen; }, [onOpen]);
  useEffect(() => {
    for (const r of due) {
      const k = `${r.id}|${r.quando}`;
      if (notified.current.has(k)) continue;
      notified.current.add(k);
      if (document.visibilityState === 'hidden' && typeof Notification !== 'undefined' && Notification.permission === 'granted') {
        try {
          const n = new Notification(`Lembrete · #${r.number}`, { body: r.texto, icon: `${window.location.origin}/favicon.svg`, tag: `gitcalm-lembrete-${r.id}` });
          n.onclick = () => { window.focus(); onOpenRef.current(r); n.close(); };
        } catch { /* fica só o aviso na tela */ }
      }
    }
  }, [due]);

  if (!due.length) return null;

  return (
    <>
      {due.slice(0, MAX).map(r => (
        <div key={r.id} role="status" className="rounded-xl border border-amber-300 dark:border-amber-500/40 bg-amber-50 dark:bg-gray-800 shadow-xl p-3">
          <div className="flex items-start gap-2.5">
            <span className="shrink-0 p-1.5 rounded-lg bg-amber-400 text-white"><StickyNote size={14} /></span>
            <div className="min-w-0 flex-1">
              <p className="text-xs text-amber-800 dark:text-amber-300">
                <strong>Lembrete</strong> · {r.quando && formatWhen(r.quando)}
              </p>
              <p className="text-[11px] text-gray-500 dark:text-gray-400 truncate">
                <span className="font-mono">#{r.number}</span> {r.title}
              </p>
              <p className="mt-1 text-sm text-gray-800 dark:text-gray-100 line-clamp-3 whitespace-pre-wrap break-words">{r.texto}</p>
              <div className="mt-2 flex items-center gap-1.5">
                <button
                  onClick={() => { updateReminder(r.id, { avisado: true }); onOpen(r); }}
                  className="whitespace-nowrap px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-xs font-medium"
                >
                  Abrir card
                </button>
                <SnoozeMenu reminder={r} up />
                <button
                  onClick={() => removeReminder(r.id)}
                  title="Feito (apaga o lembrete)"
                  className="flex items-center gap-1 px-1.5 py-0.5 rounded text-[11px] font-medium text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-500/20"
                >
                  <Check size={12} /> Feito
                </button>
              </div>
            </div>
            <button
              onClick={() => updateReminder(r.id, { avisado: true })}
              title="Dispensar (o lembrete continua no card)"
              className="p-0.5 text-gray-300 hover:text-gray-600 dark:hover:text-gray-200"
            >
              <X size={14} />
            </button>
          </div>
        </div>
      ))}
      {due.length > MAX && (
        <div className="px-3 py-1.5 rounded-lg bg-gray-900/85 text-white text-xs">
          e mais {due.length - MAX} {due.length - MAX === 1 ? 'lembrete' : 'lembretes'} na hora
        </div>
      )}
    </>
  );
}
