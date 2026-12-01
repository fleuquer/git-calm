/**
 * "Citar no comentário" na caixinha do texto selecionado: o card aberto se registra aqui
 * enquanto está aberto, e a caixinha (SelectionTools, montada no App) mostra o botão só
 * quando há um card para receber a citação.
 */
type QuoteHandler = (text: string) => void;

let handler: QuoteHandler | null = null;

/** O card aberto recebe as citações; devolve a função que tira o registro */
export function setCommentQuoteHandler(h: QuoteHandler): () => void {
  handler = h;
  return () => { if (handler === h) handler = null; };
}

export function canQuoteInComment(): boolean {
  return !!handler;
}

export function quoteInComment(text: string): void {
  handler?.(text);
}

/** Texto selecionado como citação em Markdown ("> " em cada linha) */
export function toQuote(text: string): string {
  return text
    .replace(/\r/g, '')
    .trim()
    .split('\n')
    .map(l => (l.trim() ? `> ${l.trimEnd()}` : '>'))
    .join('\n');
}
