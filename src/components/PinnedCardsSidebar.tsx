import React, { useEffect, useRef, useState } from 'react';
import { Check, ChevronLeft, Pin, PinOff, StickyNote } from 'lucide-react';
import { loadPinnedCollapsed, savePinnedCollapsed, unpin, usePinnedCards } from '../utils/pinnedCards';
import { formatWhen, isDue, removeReminder, sortReminders, useReminders, type Reminder } from '../utils/reminders';

interface Props {
  onOpen: (card: { number: number; repo?: string; url: string }) => void;
  /** Card aberto agora, para destacar na lista */
  current?: { number: number; repo?: string } | null;
}

/**
 * Canto inferior esquerdo: dois painéis independentes, "Lembretes" (os meus) e "Fixados". Cada
 * um recolhe para a sua aba na borda (o estado fica salvo); recolhido, passar o mouse na aba
 * mostra só aquele painel até o mouse sair. Só aparece o painel que tem algo.
 */
export function PinnedCardsSidebar({ onOpen, current }: Props) {
  const pins = usePinnedCards();
  const reminders = sortReminders(useReminders());
  // o que venceu fica em destaque; reavalia a cada meio minuto
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(t);
  }, []);

  if (!pins.length && !reminders.length) return null;
  const vencidos = reminders.filter(r => isDue(r, now)).length;
  const isCurrent = (p: { number: number; repo?: string }) =>
    !!current && current.number === p.number && (current.repo ?? '').toLowerCase() === (p.repo ?? '').toLowerCase();

  return (
    // a coluna cresce para cima a partir do rodapé; cada painel encolhe e rola se faltar espaço
    <div className="fixed z-[55] left-0 bottom-12 max-h-[calc(100vh-10rem)] flex flex-col items-start gap-2 pointer-events-none">
      {reminders.length > 0 && (
        <SidePanel
          nome="Lembretes"
          storageKey="gitcalm_lembretes_collapsed"
          icon={<StickyNote size={14} className={vencidos ? 'text-red-500' : 'text-amber-500'} />}
          count={reminders.length}
          alerta={vencidos > 0 ? `${vencidos} na hora` : undefined}
          headerClass="bg-amber-50 dark:bg-[#3a3220] border-amber-200 dark:border-amber-500/30"
          titleClass="text-amber-900 dark:text-amber-100"
          tabClass={vencidos ? 'bg-red-50 dark:bg-[#3b2226] text-red-600 dark:text-red-300' : 'bg-amber-50 dark:bg-[#3a3220] text-amber-700 dark:text-amber-200'}
        >
          {reminders.map(r => (
            <ReminderItem key={r.id} r={r} due={isDue(r, now)} current={isCurrent(r)} onOpen={() => onOpen(r)} />
          ))}
        </SidePanel>
      )}
      {pins.length > 0 && (
        <SidePanel
          nome="Fixados"
          load={loadPinnedCollapsed}
          save={savePinnedCollapsed}
          icon={<Pin size={14} className="text-amber-500" />}
          count={pins.length}
          headerClass="bg-gray-50 dark:bg-gray-800 border-gray-200 dark:border-gray-700"
          titleClass="text-gray-800 dark:text-gray-100"
          tabClass="bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300"
        >
          {pins.map(p => (
            <li key={`${p.repo ?? ''}#${p.number}`} className="group relative">
              <button
                onClick={() => onOpen(p)}
                title={`${p.repo ? `${p.repo} ` : ''}#${p.number} ${p.title}`}
                className={`w-full text-left pl-3 pr-8 py-1.5 hover:bg-gray-100 dark:hover:bg-gray-700/60 ${isCurrent(p) ? 'bg-blue-50 dark:bg-blue-900/20' : ''}`}
              >
                <span className="block text-xs text-gray-800 dark:text-gray-100 line-clamp-2">
                  <span className="font-mono text-gray-400 mr-1">#{p.number}</span>
                  {p.title}
                </span>
                {p.repo && <span className="block text-[10px] text-gray-400 truncate">{p.repo}</span>}
              </button>
              <button
                onClick={() => unpin(p)}
                title="Desafixar"
                className="absolute right-1.5 top-1.5 p-1 rounded text-gray-400 opacity-0 group-hover:opacity-100 hover:bg-gray-200 dark:hover:bg-gray-600 hover:text-gray-700 dark:hover:text-gray-200"
              >
                <PinOff size={12} />
              </button>
            </li>
          ))}
        </SidePanel>
      )}
    </div>
  );
}

const readFlag = (key: string) => { try { return localStorage.getItem(key) === '1'; } catch { return false; } };
const writeFlag = (key: string, v: boolean) => { try { localStorage.setItem(key, v ? '1' : '0'); } catch { /* ignora */ } };

/** Um painel do canto: aberto de vez, recolhido numa aba, ou espiando (mouse em cima da aba) */
function SidePanel({ nome, storageKey, load, save, icon, count, alerta, headerClass, titleClass, tabClass, children }: {
  nome: string;
  storageKey?: string;
  load?: () => boolean;
  save?: (v: boolean) => void;
  icon: React.ReactNode;
  count: number;
  alerta?: string;
  headerClass: string;
  titleClass: string;
  tabClass: string;
  children: React.ReactNode;
}) {
  const [collapsed, setCollapsed] = useState(() => (load ? load() : readFlag(storageKey ?? '')));
  // Recolhido e com o mouse em cima: mostra o painel só enquanto o mouse estiver nele
  const [peek, setPeek] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const setC = (v: boolean) => {
    clearTimeout(timer.current);
    setPeek(false);
    setCollapsed(v);
    if (save) save(v); else if (storageKey) writeFlag(storageKey, v);
  };
  const peekIn = (delay: number) => { clearTimeout(timer.current); timer.current = setTimeout(() => setPeek(true), delay); };
  const peekOut = (delay: number) => { clearTimeout(timer.current); timer.current = setTimeout(() => setPeek(false), delay); };

  if (collapsed && !peek) {
    return (
      <button
        onClick={() => setC(false)}
        onMouseEnter={() => peekIn(150)}
        onMouseLeave={() => clearTimeout(timer.current)}
        title={`Passe o mouse para ver ${nome.toLowerCase()}; clique para deixar aberto`}
        className={`pointer-events-auto shrink-0 flex flex-col items-center gap-1.5 px-1.5 py-2.5 rounded-r-lg border border-l-0 border-gray-200 dark:border-gray-700 shadow-lg backdrop-blur-sm hover:brightness-95 dark:hover:brightness-125 ${tabClass}`}
      >
        {icon}
        <span className="text-[11px] font-semibold">{count}</span>
        <span className="text-[10px] [writing-mode:vertical-rl] rotate-180 tracking-wide">{nome}</span>
      </button>
    );
  }

  return (
    <section
      aria-label={nome}
      onMouseEnter={peek ? () => clearTimeout(timer.current) : undefined}
      onMouseLeave={peek ? () => peekOut(300) : undefined}
      className="pointer-events-auto ml-2 w-64 min-h-0 flex flex-col overflow-hidden rounded-xl border border-gray-200 dark:border-gray-700 bg-white/95 dark:bg-gray-800/95 shadow-xl backdrop-blur-sm"
    >
      <header className={`shrink-0 flex items-center gap-2 px-3 py-2 border-b ${headerClass}`}>
        {icon}
        <span className={`text-sm font-semibold ${titleClass}`}>{nome}</span>
        <span className="text-xs opacity-60">{count}</span>
        {alerta && <span className="px-1.5 rounded-full bg-red-500 text-white text-[10px] font-semibold">{alerta}</span>}
        {peek ? (
          <button
            onClick={() => setC(false)}
            title="Deixar aberto"
            className="ml-auto px-1.5 py-0.5 rounded text-[11px] text-gray-500 dark:text-gray-400 hover:bg-black/5 dark:hover:bg-white/10 hover:text-gray-700 dark:hover:text-gray-200"
          >
            Manter aberto
          </button>
        ) : (
          <button
            onClick={() => setC(true)}
            title="Esconder (fica uma aba na borda; passar o mouse mostra de novo)"
            className="ml-auto p-1 rounded text-gray-400 hover:bg-black/5 dark:hover:bg-white/10 hover:text-gray-700 dark:hover:text-gray-200"
          >
            <ChevronLeft size={15} />
          </button>
        )}
      </header>
      <ul className="flex-1 min-h-0 overflow-y-auto py-1">{children}</ul>
    </section>
  );
}

function ReminderItem({ r, due, current, onOpen }: { r: Reminder; due: boolean; current: boolean; onOpen: () => void }) {
  return (
    <li className="group relative">
      <button
        onClick={onOpen}
        title={`${r.repo ? `${r.repo} ` : ''}#${r.number} ${r.title}`}
        className={`w-full text-left pl-3 pr-8 py-1.5 hover:bg-gray-100 dark:hover:bg-gray-700/60 ${current ? 'bg-blue-50 dark:bg-blue-900/20' : ''}`}
      >
        <span className="block text-xs text-gray-800 dark:text-gray-100 line-clamp-2">
          <StickyNote size={11} className={`inline mr-1 -mt-0.5 ${due ? 'text-red-500' : 'text-amber-500'}`} />
          {r.texto}
        </span>
        <span className="block text-[10px] text-gray-400 truncate">
          <span className="font-mono">#{r.number}</span> {r.title}
        </span>
        {r.quando && (
          <span className={`block text-[10px] ${due ? 'text-red-600 dark:text-red-400 font-medium' : 'text-amber-600 dark:text-amber-400'}`}>
            {formatWhen(r.quando)}
          </span>
        )}
      </button>
      <button
        onClick={() => removeReminder(r.id)}
        title="Feito (apaga o lembrete)"
        className="absolute right-1.5 top-1.5 p-1 rounded text-gray-400 opacity-0 group-hover:opacity-100 hover:bg-emerald-100 dark:hover:bg-emerald-500/20 hover:text-emerald-700 dark:hover:text-emerald-300"
      >
        <Check size={12} />
      </button>
    </li>
  );
}
