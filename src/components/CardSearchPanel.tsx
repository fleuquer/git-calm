import { useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, ChevronDown, CircleDot, CircleSlash, Link2, Loader2, MessageSquareQuote, Search, X } from 'lucide-react';
import { GitHubService, type SearchedIssue } from '../services/github';
import type { ProjectCard } from '../types';
import { LINK_OPTIONS, issueKey, type IssueLinkRef, type LinkKind } from '../utils/issueLinks';

interface Props {
  token: string;
  org: string;
  /** Card aberto (fica de fora dos resultados; é a ele que os vínculos se referem) */
  card: ProjectCard;
  /** Cards do quadro: aparecem primeiro, com a coluna */
  boardCards: ProjectCard[];
  /** Cards já vinculados a este, como "repo#número" */
  linked: Set<string>;
  /** Texto da busca (fica guardado ao abrir um card e voltar) */
  query: string;
  onQueryChange: (q: string) => void;
  /** Abre o card no app (entra na trilha: Alt+← volta) */
  onOpen?: (ref: IssueLinkRef) => void;
  /** Um vínculo foi criado: atualizar os vinculados */
  onLinked: () => void;
  /** Cita o card no comentário (abre o editor, se preciso) */
  onCite: (ref: string) => void;
}

interface Result {
  number: number;
  title: string;
  url: string;
  owner: string;
  repo: string;
  state: 'OPEN' | 'CLOSED';
  stateReason?: string;
  /** Coluna no quadro; sem ela, o card não está no quadro */
  status?: string;
}

const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/** Cards do quadro que batem com a busca: número exato primeiro, depois quem tem tudo no título */
function searchBoard(cards: ProjectCard[], query: string, skip: string): Result[] {
  const q = norm(query.trim()).replace(/^#/, '');
  if (!q) return [];
  const words = q.split(/\s+/).filter(Boolean);
  const num = /^\d+$/.test(q) ? Number(q) : null;
  const scored: Array<{ c: ProjectCard; score: number }> = [];
  const seen = new Set<string>();
  for (const c of cards) {
    const k = issueKey(c);
    if (k === skip || seen.has(k)) continue;
    seen.add(k);
    if (num !== null && c.number === num) { scored.push({ c, score: 3 }); continue; }
    const title = norm(c.title);
    const all = `${title} ${norm(c.repo ?? '')} ${c.number} ${norm(c.labels.map(l => l.name).join(' '))} ${norm(Object.values(c.fields ?? {}).join(' '))} ${norm(c.body ?? '')}`;
    if (!words.every(w => all.includes(w))) continue;
    scored.push({ c, score: words.every(w => title.includes(w)) ? 2 : 1 });
  }
  return scored
    .sort((a, b) => b.score - a.score || b.c.updatedAt.localeCompare(a.c.updatedAt))
    .slice(0, 20)
    .map(({ c }) => ({
      number: c.number, title: c.title, url: c.url, owner: '', repo: c.repo ?? '',
      state: c.issueState === 'CLOSED' ? 'CLOSED' : 'OPEN', status: c.status,
    }));
}

/**
 * Aba "Buscar card" do card aberto: acha qualquer card da organização (do quadro ou não) pelo
 * número, título ou descrição, para abrir e voltar, vincular a este ou citar no comentário.
 */
export function CardSearchPanel({ token, org, card, boardCards, linked, query, onQueryChange, onOpen, onLinked, onCite }: Props) {
  const self = issueKey(card);
  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => { inputRef.current?.focus(); }, []);

  const local = useMemo(
    () => searchBoard(boardCards, query, self).map(r => ({ ...r, owner: org })),
    [boardCards, query, self, org],
  );

  // GitHub: cards fora do quadro (e fechados), com uma pausa para não buscar a cada tecla
  const [remote, setRemote] = useState<{ q: string; items: SearchedIssue[] } | null>(null);
  const [erro, setErro] = useState('');
  const q = query.trim();
  const searchable = /^#?\d+$/.test(q) || q.length >= 3;
  useEffect(() => {
    if (!searchable) return;
    let alive = true;
    const t = setTimeout(() => {
      new GitHubService(token).searchOrgIssuesText(org, q)
        .then(items => { if (alive) { setRemote({ q, items }); setErro(''); } })
        .catch(e => { if (alive) { setRemote({ q, items: [] }); setErro(`Busca no GitHub falhou: ${e instanceof Error ? e.message : e}`); } });
    }, 400);
    return () => { alive = false; clearTimeout(t); };
  }, [token, org, q, searchable]);
  const loadingRemote = searchable && remote?.q !== q;

  const results: Result[] = useMemo(() => {
    const keys = new Set(local.map(r => issueKey(r)));
    const extra = (remote?.q === q ? remote.items : [])
      .filter(i => { const k = issueKey(i); return k !== self && !keys.has(k); })
      .map(i => ({ number: i.number, title: i.title, url: i.url, owner: i.owner, repo: i.repo, state: i.state, stateReason: i.stateReason }));
    return [...local, ...extra];
  }, [local, remote, q, self]);

  // vincular
  const [menu, setMenu] = useState<string | null>(null);
  const [linking, setLinking] = useState<string | null>(null);
  const [done, setDone] = useState<Map<string, LinkKind>>(new Map());
  const menuRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!menu) return;
    const close = (e: MouseEvent) => { if (!menuRef.current?.contains(e.target as Node)) setMenu(null); };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [menu]);

  const link = async (r: Result, kind: LinkKind) => {
    const k = issueKey(r);
    setMenu(null);
    setLinking(k);
    setErro('');
    try {
      await new GitHubService(token).linkIssues(
        kind,
        { owner: org, repo: card.repo ?? '', number: card.number },
        { owner: r.owner || org, repo: r.repo, number: r.number },
      );
      setDone(prev => new Map(prev).set(k, kind));
      onLinked();
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      setErro(`Não foi possível vincular #${r.number}: ${/parent/i.test(msg) ? 'o card já tem um card pai.' : msg}`);
    } finally {
      setLinking(null);
    }
  };

  /** "#123" no mesmo repositório; "org/repo#123" em outro (é o que o GitHub entende) */
  const refText = (r: Result) =>
    r.repo.toLowerCase() === (card.repo ?? '').toLowerCase() ? `#${r.number}` : `${r.owner || org}/${r.repo}#${r.number}`;

  return (
    <div className="space-y-3">
      <div className="relative">
        <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400" />
        <input
          ref={inputRef}
          value={query}
          onChange={e => onQueryChange(e.target.value)}
          onKeyDown={e => { if (e.key === 'Escape' && query) { e.stopPropagation(); onQueryChange(''); } }}
          placeholder="Número, título ou palavras da descrição"
          className="w-full pl-8 pr-7 py-2 text-sm rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        {query && (
          <button onClick={() => onQueryChange('')} title="Limpar" className="absolute right-2 top-1/2 -translate-y-1/2 p-0.5 rounded text-gray-400 hover:text-gray-700 dark:hover:text-gray-200">
            <X size={13} />
          </button>
        )}
      </div>

      {!q && (
        <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed">
          Ache qualquer card da organização, esteja ou não no quadro. Dá para <strong>abrir</strong> (e voltar para este com
          Alt+← ou pela trilha no topo), <strong>vincular</strong> a este card ou <strong>citar</strong> no comentário.
        </p>
      )}

      {q && !results.length && !loadingRemote && (
        <p className="text-xs text-gray-500 dark:text-gray-400 italic">
          {searchable ? 'Nenhum card encontrado.' : 'Nenhum card do quadro. Digite ao menos 3 letras para buscar também no GitHub.'}
        </p>
      )}

      {results.length > 0 && (
        <ul className="space-y-1.5">
          {results.map(r => {
            const k = issueKey(r);
            const closed = r.state === 'CLOSED';
            const notPlanned = closed && /not_planned|duplicate/i.test(r.stateReason ?? '');
            const Icon = notPlanned ? CircleSlash : closed ? CheckCircle2 : CircleDot;
            const color = notPlanned ? 'text-gray-400' : closed ? 'text-purple-500' : 'text-green-600 dark:text-green-500';
            const isLinked = linked.has(k) || done.has(k);
            return (
              <li key={k} className="group relative rounded-lg bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 px-2 py-1.5">
                <a
                  href={r.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={e => {
                    if (!onOpen || e.ctrlKey || e.metaKey || e.shiftKey || e.button !== 0) return;
                    e.preventDefault();
                    onOpen({ owner: r.owner || org, repo: r.repo, number: r.number, kind: 'issue', url: r.url });
                  }}
                  className="flex items-start gap-2 pr-14"
                  title={`Abrir ${r.repo}#${r.number} (Alt+← volta para este card)`}
                >
                  <Icon size={13} className={`${color} shrink-0 mt-0.5`} />
                  <span className="flex-1 min-w-0">
                    <span className={`block text-xs line-clamp-2 ${closed ? 'text-gray-500 dark:text-gray-400' : 'text-gray-800 dark:text-gray-100'}`}>
                      <span className="font-mono text-gray-400 mr-1">{r.repo.toLowerCase() === (card.repo ?? '').toLowerCase() ? '' : r.repo}#{r.number}</span>
                      {r.title}
                    </span>
                    <span className="flex flex-wrap items-center gap-1 mt-0.5">
                      {r.status
                        ? <span className="px-1.5 py-px rounded bg-gray-100 dark:bg-gray-700 text-[10px] text-gray-600 dark:text-gray-300">{r.status}</span>
                        : <span className="px-1.5 py-px rounded bg-gray-50 dark:bg-gray-900/40 text-[10px] text-gray-400">fora do quadro</span>}
                      {isLinked && (
                        <span className="px-1.5 py-px rounded bg-blue-50 dark:bg-blue-900/30 text-[10px] text-blue-700 dark:text-blue-300">
                          {done.has(k) ? `vinculado: ${LINK_OPTIONS.find(o => o.kind === done.get(k))?.label.toLowerCase()}` : 'já vinculado'}
                        </span>
                      )}
                    </span>
                  </span>
                </a>

                <div className="absolute right-1.5 top-1.5 flex items-center gap-0.5">
                  <button
                    onClick={() => onCite(refText(r))}
                    title={`Citar ${refText(r)} no comentário`}
                    className="p-1 rounded text-gray-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/30"
                  >
                    <MessageSquareQuote size={12} />
                  </button>
                  {!isLinked && card.repo && (
                    <div className="relative" ref={menu === k ? menuRef : undefined}>
                      <button
                        onClick={() => setMenu(menu === k ? null : k)}
                        disabled={!!linking}
                        title="Vincular a este card"
                        className="flex items-center gap-0.5 p-1 rounded text-gray-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/30 disabled:opacity-40"
                      >
                        {linking === k ? <Loader2 size={12} className="animate-spin" /> : <Link2 size={12} />}
                        <ChevronDown size={10} />
                      </button>
                      {menu === k && (
                        <div className="absolute right-0 top-full mt-1 z-10 w-52 py-1 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 shadow-lg">
                          <p className="px-3 py-1 text-[10px] uppercase text-gray-400">#{r.number} é…</p>
                          {LINK_OPTIONS.map(o => (
                            <button
                              key={o.kind}
                              onClick={() => link(r, o.kind)}
                              className="w-full text-left px-3 py-1.5 text-xs text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700"
                            >
                              {o.label}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {loadingRemote && (
        <p className="flex items-center gap-2 text-xs text-gray-400">
          <Loader2 size={12} className="animate-spin" /> Buscando no GitHub…
        </p>
      )}
      {erro && <p className="text-xs text-red-600 dark:text-red-400">{erro}</p>}
    </div>
  );
}
