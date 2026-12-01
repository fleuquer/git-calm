/**
 * Formatação de Markdown num <textarea>: cada ação devolve só o trecho a trocar (de/até/texto)
 * e a seleção final, para o editor aplicar com "insertText" e manter o Ctrl+Z funcionando.
 */
export interface TextEdit {
  /** Trecho do texto atual a substituir */
  from: number;
  to: number;
  text: string;
  /** Seleção depois da troca (posições no texto novo) */
  selStart: number;
  selEnd: number;
}

export type InlineFormat = 'bold' | 'italic' | 'strike' | 'code';
export type LineFormat = 'ul' | 'ol' | 'task' | 'quote' | 'h1' | 'h2' | 'h3';
export type FormatAction = InlineFormat | LineFormat | 'link' | 'codeblock' | 'hr';

// ── Atalhos de teclado ─────────────────────────────────────────────────────────────────────
const MAC = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform);
const MOD = MAC ? '⌘' : 'Ctrl';

/** Atalhos (também aparecem nas dicas dos botões e no rodapé do comentário) */
export const SHORTCUTS: { action: FormatAction; label: string; keys: string }[] = [
  { action: 'bold', label: 'Negrito', keys: `${MOD}+B` },
  { action: 'italic', label: 'Itálico', keys: `${MOD}+I` },
  { action: 'strike', label: 'Tachado', keys: `${MOD}+Shift+X` },
  { action: 'code', label: 'Código', keys: `${MOD}+E` },
  { action: 'link', label: 'Link', keys: `${MOD}+K` },
  { action: 'quote', label: 'Citação', keys: `${MOD}+Shift+.` },
  { action: 'ul', label: 'Lista', keys: `${MOD}+Shift+8` },
  { action: 'ol', label: 'Lista numerada', keys: `${MOD}+Shift+7` },
  { action: 'task', label: 'Lista de etapas', keys: `${MOD}+Shift+9` },
];
export const keysOf = (a: FormatAction) => SHORTCUTS.find(s => s.action === a)?.keys;

/** Tecla → ação (pelo código físico da tecla, para funcionar em qualquer layout de teclado) */
export function shortcutAction(e: { ctrlKey: boolean; metaKey: boolean; altKey: boolean; shiftKey: boolean; code: string }): FormatAction | null {
  if (!(MAC ? e.metaKey : e.ctrlKey) || e.altKey) return null;
  if (!e.shiftKey) {
    switch (e.code) {
      case 'KeyB': return 'bold';
      case 'KeyI': return 'italic';
      case 'KeyE': return 'code';
      case 'KeyK': return 'link';
    }
    return null;
  }
  switch (e.code) {
    case 'KeyX': return 'strike';
    case 'Period': return 'quote';
    case 'Digit8': return 'ul';
    case 'Digit7': return 'ol';
    case 'Digit9': return 'task';
  }
  return null;
}


const MARKER: Record<InlineFormat, string> = { bold: '**', italic: '_', strike: '~~', code: '`' };
const PLACEHOLDER: Record<InlineFormat, string> = { bold: 'texto', italic: 'texto', strike: 'texto', code: 'código' };

export function formatText(value: string, start: number, end: number, action: FormatAction): TextEdit {
  switch (action) {
    case 'bold': case 'italic': case 'strike': case 'code':
      // código em várias linhas vira bloco
      if (action === 'code' && value.slice(start, end).includes('\n')) return codeBlock(value, start, end);
      return toggleInline(value, start, end, MARKER[action], PLACEHOLDER[action]);
    case 'link': return link(value, start, end);
    case 'codeblock': return codeBlock(value, start, end);
    case 'hr': return hr(value, start, end);
    default: return toggleLines(value, start, end, action);
  }
}

// ── Negrito, itálico, tachado, código ──────────────────────────────────────────────────────
function toggleInline(value: string, start: number, end: number, m: string, placeholder: string): TextEdit {
  // não envolve os espaços das pontas (o duplo clique às vezes pega o espaço depois da palavra)
  let s = start, e = end;
  while (s < e && /\s/.test(value[s])) s++;
  while (e > s && /\s/.test(value[e - 1])) e--;
  const sel = value.slice(s, e);
  const L = m.length;

  // já formatado por fora da seleção: **|texto|**
  if (s >= L && value.slice(s - L, s) === m && value.slice(e, e + L) === m) {
    return { from: s - L, to: e + L, text: sel, selStart: s - L, selEnd: e - L };
  }
  // a seleção inclui os marcadores: |**texto**|
  if (sel.length >= 2 * L && sel.startsWith(m) && sel.endsWith(m)) {
    const inner = sel.slice(L, sel.length - L);
    return { from: s, to: e, text: inner, selStart: s, selEnd: s + inner.length };
  }
  if (!sel) {
    // sem seleção: insere com um texto de exemplo já selecionado, para digitar por cima
    const text = `${m}${placeholder}${m}`;
    return { from: start, to: end, text, selStart: start + L, selEnd: start + L + placeholder.length };
  }
  return { from: s, to: e, text: `${m}${sel}${m}`, selStart: s + L, selEnd: e + L };
}

// ── Link ───────────────────────────────────────────────────────────────────────────────────
function link(value: string, start: number, end: number): TextEdit {
  const sel = value.slice(start, end).trim();
  if (/^https?:\/\/\S+$/.test(sel)) {
    // colou um endereço: falta só o texto
    const text = `[](${sel})`;
    return { from: start, to: end, text, selStart: start + 1, selEnd: start + 1 };
  }
  const label = sel || 'texto';
  const text = `[${label}](url)`;
  // com texto: seleciona o "url" para colar o endereço; sem: seleciona o "texto"
  return sel
    ? { from: start, to: end, text, selStart: start + label.length + 3, selEnd: start + label.length + 6 }
    : { from: start, to: end, text, selStart: start + 1, selEnd: start + 1 + label.length };
}

// ── Bloco de código e linha horizontal (sempre em linhas próprias) ─────────────────────────
function codeBlock(value: string, start: number, end: number): TextEdit {
  const sel = value.slice(start, end);
  const pre = start > 0 && value[start - 1] !== '\n' ? '\n' : '';
  const post = end < value.length && value[end] !== '\n' ? '\n' : '';
  const inner = sel || 'código';
  const text = `${pre}\`\`\`\n${inner}\n\`\`\`${post}`;
  const innerStart = start + pre.length + 4;
  return { from: start, to: end, text, selStart: innerStart, selEnd: innerStart + inner.length };
}

function hr(value: string, start: number, end: number): TextEdit {
  const pre = start === 0 ? '' : value[start - 1] === '\n' ? '\n' : '\n\n';
  const text = `${pre}---\n\n`;
  return { from: start, to: end, text, selStart: start + text.length, selEnd: start + text.length };
}

// ── Listas, etapas, citação e títulos (por linha) ──────────────────────────────────────────
const LIST_PREFIX = /^(\s*)(?:[-*+]\s+\[[ xX]\]\s+|[-*+]\s+|\d+[.)]\s+)/;
const HEADING_PREFIX = /^(\s*)#{1,6}\s+/;
const QUOTE_PREFIX = /^(\s*)>\s?/;

/** Tem exatamente esse tipo de marcador */
function hasFormat(line: string, f: LineFormat): boolean {
  switch (f) {
    case 'task': return /^\s*[-*+]\s+\[[ xX]\]\s/.test(line);
    case 'ul': return /^\s*[-*+]\s+(?!\[[ xX]\]\s)/.test(line);
    case 'ol': return /^\s*\d+[.)]\s+/.test(line);
    case 'quote': return QUOTE_PREFIX.test(line);
    case 'h1': return /^\s*#\s+/.test(line);
    case 'h2': return /^\s*##\s+/.test(line);
    case 'h3': return /^\s*###\s+/.test(line);
  }
}

/** Tira qualquer marcador da mesma família (lista troca por lista, título por título) */
function strip(line: string, f: LineFormat): { indent: string; rest: string } {
  const re = f === 'quote' ? QUOTE_PREFIX : f.startsWith('h') ? HEADING_PREFIX : LIST_PREFIX;
  const m = line.match(re);
  if (m) return { indent: m[1], rest: line.slice(m[0].length) };
  const indent = line.match(/^\s*/)![0];
  return { indent, rest: line.slice(indent.length) };
}

function prefixFor(f: LineFormat, n: number): string {
  switch (f) {
    case 'ul': return '- ';
    case 'ol': return `${n}. `;
    case 'task': return '- [ ] ';
    case 'quote': return '> ';
    case 'h1': return '# ';
    case 'h2': return '## ';
    case 'h3': return '### ';
  }
}

function toggleLines(value: string, start: number, end: number, f: LineFormat): TextEdit {
  const lineStart = value.lastIndexOf('\n', start - 1) + 1;
  // seleção que termina logo no começo de uma linha não inclui essa linha
  const endAdj = end > start && value[end - 1] === '\n' ? end - 1 : end;
  let lineEnd = value.indexOf('\n', endAdj);
  if (lineEnd === -1) lineEnd = value.length;
  const block = value.slice(lineStart, lineEnd);
  const lines = block.split('\n');
  const filled = lines.filter(l => l.trim());
  const remove = filled.length > 0 && filled.every(l => hasFormat(l, f));

  let n = 0;
  const out = lines.map(l => {
    if (!l.trim() && lines.length > 1) return l;
    const { indent, rest } = strip(l, f);
    if (remove) return indent + rest;
    n++;
    return indent + prefixFor(f, n) + rest;
  });
  const text = out.join('\n');

  if (lines.length > 1) {
    // várias linhas: mantém todas selecionadas
    return { from: lineStart, to: lineEnd, text, selStart: lineStart, selEnd: lineStart + text.length };
  }
  // uma linha: só o marcador do começo mudou; cursor e seleção andam junto com o texto
  const rest = strip(block, f).rest;
  const oldPrefix = block.length - rest.length;
  const newPrefix = text.length - rest.length;
  const move = (pos: number) => (pos - lineStart <= oldPrefix ? lineStart + newPrefix : pos + (newPrefix - oldPrefix));
  return { from: lineStart, to: lineEnd, text, selStart: move(start), selEnd: move(end) };
}

// ── Enter dentro de lista: continua a lista (ou encerra, se o item estiver vazio) ───────────
const CONTINUE = /^(\s*)(>\s?)?(?:([-*+])\s+(\[[ xX]\]\s+)?|(\d+)([.)])\s+)/;

export function continueList(value: string, start: number, end: number): TextEdit | null {
  if (start !== end) return null;
  const lineStart = value.lastIndexOf('\n', start - 1) + 1;
  let lineEnd = value.indexOf('\n', start);
  if (lineEnd === -1) lineEnd = value.length;
  const line = value.slice(lineStart, lineEnd);
  const m = line.match(CONTINUE);
  let prefix: string;
  if (m && (m[3] || m[5])) {
    const [whole, indent, quote = '', bullet, task, num, sep] = m;
    if (start - lineStart < whole.length) return null; // cursor antes do marcador
    if (!line.slice(whole.length).trim()) {
      // item vazio: Enter encerra a lista (apaga o marcador)
      return { from: lineStart, to: lineEnd, text: indent + quote.trimEnd(), selStart: lineStart + (indent + quote.trimEnd()).length, selEnd: lineStart + (indent + quote.trimEnd()).length };
    }
    prefix = bullet ? `${indent}${quote}${bullet} ${task ? '[ ] ' : ''}` : `${indent}${quote}${Number(num) + 1}${sep} `;
  } else {
    // citação sem lista
    const q = line.match(/^(\s*>\s?)/);
    if (!q) return null;
    if (start - lineStart < q[1].length) return null;
    if (!line.slice(q[1].length).trim()) {
      return { from: lineStart, to: lineEnd, text: '', selStart: lineStart, selEnd: lineStart };
    }
    prefix = q[1].endsWith(' ') ? q[1] : `${q[1]} `;
  }
  const text = `\n${prefix}`;
  return { from: start, to: end, text, selStart: start + text.length, selEnd: start + text.length };
}

// ── Tab / Shift+Tab dentro de lista: muda o nível ──────────────────────────────────────────
export function indentList(value: string, start: number, end: number, outdent: boolean): TextEdit | null {
  const lineStart = value.lastIndexOf('\n', start - 1) + 1;
  const endAdj = end > start && value[end - 1] === '\n' ? end - 1 : end;
  let lineEnd = value.indexOf('\n', endAdj);
  if (lineEnd === -1) lineEnd = value.length;
  const block = value.slice(lineStart, lineEnd);
  const lines = block.split('\n');
  if (!lines.every(l => !l.trim() || LIST_PREFIX.test(l))) return null;
  let firstDelta = 0;
  const out = lines.map((l, i) => {
    if (!l.trim()) return l;
    const next = outdent ? l.replace(/^( {1,2}|\t)/, '') : `  ${l}`;
    if (i === 0) firstDelta = next.length - l.length;
    return next;
  });
  const text = out.join('\n');
  if (text === block) return null;
  if (start === end) {
    const caret = Math.max(lineStart, start + firstDelta);
    return { from: lineStart, to: lineEnd, text, selStart: caret, selEnd: caret };
  }
  return { from: lineStart, to: lineEnd, text, selStart: lineStart, selEnd: lineStart + text.length };
}
