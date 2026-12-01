import React from 'react';

export interface RailItem<T extends string> {
  id: T;
  label: string;
  /** Explicação curta que aparece junto do nome ao passar o mouse */
  hint?: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
  /** Número pequeno no canto do ícone (ex.: 3 vinculados, 1/3 etapas) */
  badge?: string | number | null;
  /** Destaque no número (ex.: mensagem nova na conversa) */
  alert?: boolean;
}

interface Props<T extends string> {
  items: RailItem<T>[];
  active: T;
  /** Painel recolhido: só o trilho aparece */
  collapsed: boolean;
  /** Clique num ícone: abre aquele painel; no ícone do painel aberto, recolhe */
  onSelect: (id: T) => void;
}

/**
 * Trilho de ícones na borda direita do card aberto: um ícone por painel (o nome aparece ao
 * passar o mouse). Cabe quantos painéis forem precisos, e clicar no ícone ativo recolhe o
 * painel para dar mais espaço à descrição e aos comentários.
 */
export function CardSidebarRail<T extends string>({ items, active, collapsed, onSelect }: Props<T>) {
  return (
    <nav
      aria-label="Painéis do card"
      className="w-12 shrink-0 flex flex-col items-center gap-1 py-2 border-l border-gray-200 dark:border-gray-700 bg-gray-100 dark:bg-gray-900/70"
    >
      {items.map(it => {
        const on = it.id === active && !collapsed;
        const Icon = it.icon;
        return (
          <button
            key={it.id}
            onClick={() => onSelect(it.id)}
            aria-label={it.label}
            aria-pressed={on}
            className={`group relative w-9 h-9 flex items-center justify-center rounded-lg transition-colors ${
              on
                ? 'bg-white dark:bg-gray-800 text-blue-600 dark:text-blue-400 shadow-sm ring-1 ring-gray-200 dark:ring-gray-700'
                : 'text-gray-500 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-800 hover:text-gray-900 dark:hover:text-gray-100'
            }`}
          >
            <Icon size={17} />
            {it.badge != null && it.badge !== '' && it.badge !== 0 && (
              <span
                className={`absolute -top-0.5 -right-1 min-w-4 h-4 px-1 rounded-full text-[9px] font-semibold leading-4 tabular-nums ${
                  it.alert ? 'bg-amber-500 text-white' : 'bg-gray-300 dark:bg-gray-600 text-gray-700 dark:text-gray-100'
                }`}
              >
                {it.badge}
              </span>
            )}
            {/* nome ao passar o mouse (aparece na hora, sem a demora do title) */}
            <span className="pointer-events-none absolute right-full mr-2 top-1/2 -translate-y-1/2 z-50 hidden group-hover:block group-focus-visible:block whitespace-nowrap rounded-md bg-gray-900 dark:bg-gray-700 px-2 py-1 text-xs text-white shadow-lg">
              {it.label}
              {it.hint && <span className="block text-[10px] text-gray-300">{it.hint}</span>}
              {on && <span className="block text-[10px] text-gray-400">clique para recolher</span>}
            </span>
          </button>
        );
      })}
    </nav>
  );
}
