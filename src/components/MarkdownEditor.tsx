import React, { useLayoutEffect, useRef } from 'react';
import {
  Bold, Code, Code2, Italic, Link2, List, ListChecks, ListOrdered, Minus, Quote, Strikethrough,
} from 'lucide-react';
import { continueList, formatText, indentList, keysOf, shortcutAction, type FormatAction, type TextEdit } from '../utils/markdownEditing';

/**
 * Aplica a troca no textarea como se tivesse sido digitada: o Ctrl+Z desfaz a formatação
 * (trocar o "value" direto apagaria o histórico do desfazer) e o React recebe o onChange normal.
 */
function applyEdit(ta: HTMLTextAreaElement, edit: TextEdit) {
  ta.focus();
  ta.setSelectionRange(edit.from, edit.to);
  let ok: boolean;
  try {
    ok = edit.text
      ? document.execCommand('insertText', false, edit.text)
      : edit.from === edit.to || document.execCommand('delete');
  } catch { ok = false; }
  if (!ok) {
    ta.setRangeText(edit.text, edit.from, edit.to, 'end');
    ta.dispatchEvent(new Event('input', { bubbles: true }));
  }
  ta.setSelectionRange(edit.selStart, edit.selEnd);
}

/** Rolagens em volta do textarea (para não pular quando ele muda de altura) */
function scrollParents(el: HTMLElement): HTMLElement[] {
  const out: HTMLElement[] = [];
  for (let p = el.parentElement; p; p = p.parentElement) {
    if (p.scrollHeight > p.clientHeight && /(auto|scroll)/.test(getComputedStyle(p).overflowY)) out.push(p);
  }
  return out;
}

type ToolbarMode = 'sempre' | 'ao-focar' | 'nunca';

interface Props extends Omit<React.TextareaHTMLAttributes<HTMLTextAreaElement>, 'value' | 'onChange'> {
  value: string;
  onValueChange: (value: string) => void;
  /** Barra de formatação: sempre visível, só com o campo em foco, ou nenhuma (os atalhos valem igual) */
  toolbar?: ToolbarMode;
  /** Altura mínima em linhas (a caixa cresce com o texto, sem barra de rolagem) */
  minRows?: number;
  /** Ref do textarea, para quem está de fora (ex.: autocompletar de @) */
  textareaRef?: React.RefObject<HTMLTextAreaElement | null>;
  /** Classes do textarea */
  inputClassName?: string;
  /** Classes da barra de formatação (ex.: presa no topo ao rolar) */
  toolbarClassName?: string;
  /** Algo por cima do textarea (ex.: a lista do @), posicionado em relação a ele */
  children?: React.ReactNode;
  className?: string;
}

/**
 * Caixa de texto em Markdown usada nos comentários e nos campos dos modelos: cresce conforme o
 * texto, tem atalhos de formatação (negrito, itálico, link, código, listas, lista de etapas…) e
 * continua a lista ao dar Enter.
 */
export function MarkdownEditor({
  value, onValueChange, toolbar = 'sempre', minRows = 3, textareaRef, inputClassName = '', toolbarClassName = '', children, className = '',
  onKeyDown, ...rest
}: Props) {
  const own = useRef<HTMLTextAreaElement | null>(null);
  const inner = textareaRef ?? own;

  // cresce com o texto
  useLayoutEffect(() => {
    const ta = inner.current;
    if (!ta) return;
    const parents = scrollParents(ta);
    const tops = parents.map(p => p.scrollTop);
    ta.style.height = 'auto';
    ta.style.height = `${ta.scrollHeight + (ta.offsetHeight - ta.clientHeight)}px`;
    parents.forEach((p, i) => { p.scrollTop = tops[i]; });
  }, [value, inner]);

  const run = (action: FormatAction) => {
    const ta = inner.current;
    if (!ta) return;
    applyEdit(ta, formatText(ta.value, ta.selectionStart, ta.selectionEnd, action));
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    onKeyDown?.(e);
    if (e.defaultPrevented || e.nativeEvent.isComposing) return;
    const ta = e.currentTarget;
    const action = shortcutAction(e);
    if (action) {
      e.preventDefault();
      e.stopPropagation(); // não abre a busca do Ctrl+K nem outros atalhos da tela
      run(action);
      return;
    }
    if (e.key === 'Enter' && !e.shiftKey && !e.ctrlKey && !e.metaKey && !e.altKey) {
      const edit = continueList(ta.value, ta.selectionStart, ta.selectionEnd);
      if (edit) { e.preventDefault(); applyEdit(ta, edit); }
      return;
    }
    if (e.key === 'Tab' && !e.ctrlKey && !e.metaKey && !e.altKey) {
      // só dentro de lista; fora dela o Tab continua indo para o próximo campo
      const edit = indentList(ta.value, ta.selectionStart, ta.selectionEnd, e.shiftKey);
      if (edit) { e.preventDefault(); applyEdit(ta, edit); }
    }
  };

  const bar = toolbar !== 'nunca' && <Toolbar onAction={run} />;

  return (
    <div className={`group/md ${className}`}>
      {bar && (
        <div className={`${toolbar === 'ao-focar' ? 'hidden group-focus-within/md:block' : ''} ${toolbarClassName}`}>{bar}</div>
      )}
      <div className="relative">
        <textarea
          ref={inner}
          value={value}
          onChange={e => onValueChange(e.target.value)}
          onKeyDown={handleKeyDown}
          rows={minRows}
          className={`block w-full resize-none overflow-hidden ${inputClassName}`}
          {...rest}
        />
        {children}
      </div>
    </div>
  );
}

const btn = 'p-1 text-gray-500 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700 hover:text-gray-900 dark:hover:text-gray-100 rounded transition-colors';
const sep = <span className="w-px h-4 bg-gray-300 dark:bg-gray-600 mx-0.5" />;

function ToolButton({ a, icon: Icon, label, onAction }: {
  a: FormatAction; icon: React.ComponentType<{ size?: number }>; label: string; onAction: (a: FormatAction) => void;
}) {
  const k = keysOf(a);
  return (
    <button
      type="button"
      onMouseDown={e => e.preventDefault()}
      onClick={() => onAction(a)}
      className={btn}
      title={k ? `${label} (${k})` : label}
      aria-label={label}
    >
      <Icon size={13} />
    </button>
  );
}

/** Barra de formatação; os botões não tiram o foco nem a seleção do texto */
export function Toolbar({ onAction, className = '' }: { onAction: (a: FormatAction) => void; className?: string }) {
  const p = { onAction };
  return (
    <div className={`flex items-center gap-0.5 px-2 py-1 bg-gray-50 dark:bg-gray-900/50 border-b border-gray-200 dark:border-gray-700 flex-wrap ${className}`}>
      {(['h1', 'h2', 'h3'] as const).map(h => (
        <button
          key={h}
          type="button"
          onMouseDown={e => e.preventDefault()}
          onClick={() => onAction(h)}
          className="px-1.5 py-0.5 text-xs font-bold text-gray-500 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700 hover:text-gray-900 dark:hover:text-gray-100 rounded transition-colors"
          title={`Título ${h.slice(1)}`}
        >
          {h.toUpperCase()}
        </button>
      ))}
      {sep}
      <ToolButton a="bold" icon={Bold} label="Negrito" {...p} />
      <ToolButton a="italic" icon={Italic} label="Itálico" {...p} />
      <ToolButton a="strike" icon={Strikethrough} label="Tachado" {...p} />
      <ToolButton a="code" icon={Code} label="Código" {...p} />
      <ToolButton a="link" icon={Link2} label="Link" {...p} />
      {sep}
      <ToolButton a="quote" icon={Quote} label="Citação" {...p} />
      <ToolButton a="ul" icon={List} label="Lista" {...p} />
      <ToolButton a="ol" icon={ListOrdered} label="Lista numerada" {...p} />
      <ToolButton a="task" icon={ListChecks} label="Lista de etapas" {...p} />
      {sep}
      <ToolButton a="codeblock" icon={Code2} label="Bloco de código" {...p} />
      <ToolButton a="hr" icon={Minus} label="Linha horizontal" {...p} />
    </div>
  );
}
