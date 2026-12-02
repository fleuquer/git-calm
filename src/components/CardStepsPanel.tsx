import { useEffect, useRef, useState } from 'react';
import { setPresenceEditing } from '../services/presence';
import { CheckCircle2, ChevronDown, ChevronRight, FileText, Loader2, MessageSquareText, Plus, RefreshCw, Trash2 } from 'lucide-react';
import { GitHubService, type RawIssueComment } from '../services/github';
import { addTask, parseTasks, removeTask, setTaskChecked, type TaskItem } from '../utils/taskProgress';

interface Props {
  token: string;
  org: string;
  repo: string;
  number: number;
  /** Descrição do card já carregada no quadro (mostra na hora, antes de buscar a atual) */
  initialBody?: string;
  /**
   * Uma etapa mudou no GitHub: recarregar o card e o quadro. Vem com a descrição nova quando
   * a mudança foi nela (e sem nada quando foi num comentário).
   */
  onChanged: (body?: string) => void;
  /** Mostra no card a origem das etapas: o comentário (pelo id) ou, com null, a descrição */
  onShowComment?: (commentId: string | null) => void;
}

/** De onde vêm as etapas: a descrição do card ou um comentário */
type Source = { kind: 'descricao' } | { kind: 'comentario'; comment: RawIssueComment };

const sourceKey = (s: Source) => (s.kind === 'descricao' ? 'descricao' : `c${s.comment.id}`);

const formatDate = (iso: string) =>
  new Date(iso).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });

/**
 * Aba "Etapas" do card: todas as tarefas (checkboxes) do card, da descrição e de cada comentário,
 * agrupadas por origem, para marcar, adicionar e remover sem editar o texto. Marcar uma etapa de
 * um comentário edita aquele comentário no GitHub; etapa nova vai para a descrição. Cada mudança
 * lê o texto atual no GitHub antes de gravar, para não apagar o que outra pessoa mudou.
 */
export function CardStepsPanel({ token, org, repo, number, initialBody, onChanged, onShowComment }: Props) {
  const [body, setBody] = useState(initialBody ?? '');
  const [comments, setComments] = useState<RawIssueComment[]>([]);
  const [busy, setBusy] = useState<string | null>('carregando');
  const [erro, setErro] = useState('');
  const [novo, setNovo] = useState('');
  // Onde a etapa nova vai entrar: a descrição (padrão) ou um comentário
  const [addingTo, setAddingTo] = useState('descricao');
  // Grupos que a pessoa abriu ou fechou (o padrão é fechado quando tudo já foi feito)
  const [toggled, setToggled] = useState<Set<string>>(new Set());
  const flip = (key: string) => setToggled(prev => { const n = new Set(prev); if (n.has(key)) n.delete(key); else n.add(key); return n; });
  // Avisa quem mais está com o card aberto que estou adicionando uma etapa
  const writingStep = !!novo.trim();
  useEffect(() => {
    setPresenceEditing('etapas', writingStep ? 'adicionando uma etapa' : null);
    return () => setPresenceEditing('etapas', null);
  }, [writingStep]);
  const inputRef = useRef<HTMLInputElement>(null);
  const service = useRef(new GitHubService(token));

  // o texto do quadro pode estar desatualizado: busca a descrição e os comentários ao abrir
  const fetchAll = () => Promise.all([
    service.current.getIssueBody(org, repo, number),
    service.current.listIssueCommentsRaw(org, repo, number),
  ]);
  const reload = async () => {
    setBusy('carregando');
    setErro('');
    try {
      const [b, c] = await fetchAll();
      setBody(b);
      setComments(c);
    } catch (e) {
      setErro(`Não foi possível ler as etapas: ${e instanceof Error ? e.message : e}`);
    } finally {
      setBusy(null);
    }
  };
  useEffect(() => {
    let alive = true;
    service.current = new GitHubService(token);
    Promise.all([
      service.current.getIssueBody(org, repo, number),
      service.current.listIssueCommentsRaw(org, repo, number),
    ])
      .then(([b, c]) => { if (alive) { setBody(b); setComments(c); setBusy(null); } })
      .catch(e => { if (alive) { setErro(`Não foi possível ler as etapas: ${e instanceof Error ? e.message : e}`); setBusy(null); } });
    return () => { alive = false; };
  }, [token, org, repo, number]);

  const textOf = (s: Source) => (s.kind === 'descricao' ? body : comments.find(c => c.id === s.comment.id)?.body ?? '');
  const setTextOf = (s: Source, text: string) => {
    if (s.kind === 'descricao') setBody(text);
    else setComments(prev => prev.map(c => (c.id === s.comment.id ? { ...c, body: text } : c)));
  };

  /** Lê o texto atual (da descrição ou do comentário), aplica a mudança e grava */
  const change = async (s: Source, key: string, apply: (current: string) => string | null, optimistic?: string | null) => {
    setBusy(key);
    setErro('');
    const before = textOf(s);
    if (optimistic) setTextOf(s, optimistic);
    try {
      const current = s.kind === 'descricao'
        ? await service.current.getIssueBody(org, repo, number)
        : await service.current.getIssueCommentBody(org, repo, s.comment.id);
      const next = apply(current);
      if (next === null) {
        setTextOf(s, current);
        setErro('Essa etapa mudou ou foi removida por outra pessoa: a lista foi atualizada.');
        return;
      }
      if (s.kind === 'descricao') await service.current.updateIssueBody(org, repo, number, next);
      else await service.current.updateIssueCommentBody(org, repo, s.comment.id, next);
      setTextOf(s, next);
      onChanged(s.kind === 'descricao' ? next : undefined);
    } catch (e) {
      setTextOf(s, before);
      const msg = e instanceof Error ? e.message : String(e);
      setErro(`Não foi possível salvar no GitHub: ${/403|forbidden|not accessible/i.test(msg) ? 'sem permissão para editar esse comentário.' : msg}`);
    } finally {
      setBusy(null);
    }
  };

  const toggle = (s: Source, t: TaskItem) =>
    change(s, `${sourceKey(s)}t${t.index}`, cur => setTaskChecked(cur, t, !t.checked), setTaskChecked(textOf(s), t, !t.checked));
  const remove = (s: Source, t: TaskItem) =>
    change(s, `${sourceKey(s)}r${t.index}`, cur => removeTask(cur, t), removeTask(textOf(s), t));
  const add = (s: Source) => {
    const text = novo.trim().replace(/\s*\n\s*/g, ' ');
    if (!text) return;
    setNovo('');
    change(s, 'novo', cur => addTask(cur, text), addTask(textOf(s), text)).then(() => inputRef.current?.focus());
  };

  // grupos: a descrição sempre (é onde entram as etapas novas) e os comentários que têm etapas
  const groups: Array<{ source: Source; tasks: TaskItem[] }> = [
    { source: { kind: 'descricao' }, tasks: parseTasks(body) },
    ...[...comments]
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
      .map(c => ({ source: { kind: 'comentario', comment: c } as Source, tasks: parseTasks(c.body) }))
      .filter(g => g.tasks.length > 0),
  ];
  const all = groups.flatMap(g => g.tasks);
  const done = all.filter(t => t.checked).length;
  const pct = all.length ? Math.round((done / all.length) * 100) : 0;
  const saving = !!busy && busy !== 'carregando';
  const showGroupHeaders = groups.length > 1;

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <span className="text-xs text-gray-500 dark:text-gray-400 tabular-nums">
          {done} de {all.length} {all.length === 1 ? 'feita' : 'feitas'} · {pct}%
        </span>
        {(busy === 'carregando' || saving) && <Loader2 size={12} className="animate-spin text-gray-400" />}
        <button
          onClick={reload}
          disabled={!!busy}
          title="Buscar a descrição e os comentários atuais no GitHub"
          className="ml-auto p-1 rounded text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700 disabled:opacity-40"
        >
          <RefreshCw size={12} />
        </button>
      </div>
      <div className="h-1.5 rounded-full bg-gray-200 dark:bg-gray-700 overflow-hidden">
        <div className={`h-full transition-all ${pct === 100 ? 'bg-green-500' : 'bg-blue-500'}`} style={{ width: `${pct}%` }} />
      </div>

      {groups.map(({ source, tasks }) => {
        const key = sourceKey(source);
        const gDone = tasks.filter(t => t.checked).length;
        const allDone = tasks.length > 0 && gDone === tasks.length;
        // tudo feito: começa recolhido (só faz sentido com mais de um grupo)
        const collapsed = showGroupHeaders && (allDone !== toggled.has(key));
        return (
          <section key={key} className="space-y-1">
            {showGroupHeaders && (
              <header className="flex items-center gap-1.5 pt-1 text-[11px] text-gray-500 dark:text-gray-400">
                <button
                  onClick={() => flip(key)}
                  aria-expanded={!collapsed}
                  title={collapsed ? 'Mostrar as etapas' : 'Recolher as etapas'}
                  className="flex-1 min-w-0 flex items-center gap-1.5 -ml-1 px-1 py-0.5 rounded hover:bg-gray-200/70 dark:hover:bg-gray-800 text-left"
                >
                  {collapsed ? <ChevronRight size={12} className="shrink-0" /> : <ChevronDown size={12} className="shrink-0" />}
                  {source.kind === 'descricao' ? (
                    <>
                      <FileText size={12} className="shrink-0" />
                      <span className="font-semibold uppercase tracking-wide">Descrição</span>
                    </>
                  ) : (
                    <>
                      {source.comment.avatar
                        ? <img src={source.comment.avatar} alt="" className="w-4 h-4 rounded-full shrink-0" />
                        : <span className="w-4 h-4 rounded-full bg-gray-300 dark:bg-gray-600 shrink-0" />}
                      <span className="truncate">
                        Comentário de <strong className="font-semibold text-gray-700 dark:text-gray-200">{source.comment.author}</strong> · {formatDate(source.comment.createdAt)}
                      </span>
                    </>
                  )}
                  {allDone ? (
                    <span className="ml-auto shrink-0 flex items-center gap-1 text-green-600 dark:text-green-400" title="Todas as etapas deste grupo foram feitas">
                      <CheckCircle2 size={12} /> {tasks.length}/{tasks.length}
                    </span>
                  ) : tasks.length > 0 && <span className="ml-auto shrink-0 tabular-nums">{gDone}/{tasks.length}</span>}
                </button>
                {onShowComment && (
                  <button
                    onClick={() => onShowComment(source.kind === 'descricao' ? null : source.comment.nodeId)}
                    title={source.kind === 'descricao' ? 'Ver a descrição no card' : 'Ver o comentário no card'}
                    className="shrink-0 p-0.5 rounded hover:bg-gray-200 dark:hover:bg-gray-700 hover:text-gray-700 dark:hover:text-gray-200"
                  >
                    <MessageSquareText size={12} />
                  </button>
                )}
              </header>
            )}

            {!collapsed && (<>
            {tasks.length > 0 ? (
              <ul className="space-y-0.5">
                {tasks.map(t => (
                  <li key={`${t.index}-${t.text}`} className="group flex items-start gap-2 px-1.5 py-1 rounded hover:bg-white dark:hover:bg-gray-800">
                    <input
                      type="checkbox"
                      checked={t.checked}
                      disabled={saving}
                      onChange={() => toggle(source, t)}
                      className="mt-0.5 shrink-0 accent-blue-600 cursor-pointer disabled:cursor-wait"
                    />
                    <span
                      onClick={() => !saving && toggle(source, t)}
                      className={`flex-1 min-w-0 text-xs break-words cursor-pointer ${t.checked ? 'line-through text-gray-400' : 'text-gray-700 dark:text-gray-200'}`}
                    >
                      {t.text || <i className="text-gray-400">(sem texto)</i>}
                    </span>
                    <button
                      onClick={() => remove(source, t)}
                      disabled={saving}
                      title={source.kind === 'descricao' ? 'Remover etapa' : 'Remover etapa (edita o comentário)'}
                      className="shrink-0 p-0.5 rounded text-gray-300 opacity-0 group-hover:opacity-100 hover:text-red-500 disabled:opacity-0"
                    >
                      <Trash2 size={12} />
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              busy !== 'carregando' && (
                <p className="px-1.5 text-xs text-gray-400 italic">
                  {showGroupHeaders ? 'Nenhuma etapa na descrição.' : 'Nenhuma etapa ainda.'}
                </p>
              )
            )}

            {/* etapa nova: na descrição sempre à mão; num comentário, quando pedir */}
            {addingTo === key ? (
              <div className="flex items-center gap-1.5 pt-1">
                <input
                  ref={inputRef}
                  value={novo}
                  onChange={e => setNovo(e.target.value)}
                  onKeyDown={e => {
                    if (e.key === 'Enter') add(source);
                    else if (e.key === 'Escape' && source.kind !== 'descricao') { e.stopPropagation(); setNovo(''); setAddingTo('descricao'); }
                  }}
                  disabled={saving}
                  autoFocus={source.kind !== 'descricao'}
                  placeholder={source.kind === 'descricao' ? 'Nova etapa na descrição…' : `Nova etapa neste comentário…`}
                  className="flex-1 min-w-0 px-2 py-1.5 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-xs text-gray-800 dark:text-gray-100 outline-none focus:border-blue-500"
                />
                <button
                  onClick={() => add(source)}
                  disabled={saving || !novo.trim()}
                  title="Adicionar etapa (Enter)"
                  className="p-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white disabled:opacity-40"
                >
                  <Plus size={14} />
                </button>
              </div>
            ) : (
              <button
                onClick={() => { setNovo(''); setAddingTo(key); }}
                className="flex items-center gap-1 px-1.5 py-0.5 rounded text-[11px] text-gray-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-gray-200/70 dark:hover:bg-gray-800"
                title={source.kind === 'descricao' ? 'Adicionar etapa na descrição' : 'Adicionar etapa neste comentário (edita o comentário)'}
              >
                <Plus size={11} /> Etapa
              </button>
            )}
            </>)}
          </section>
        );
      })}

      {erro && <p className="text-xs text-red-600 dark:text-red-400">{erro}</p>}
      <p className="text-[11px] text-gray-400 leading-relaxed">
        Etapas da descrição e dos comentários, como caixinhas de marcar do GitHub. Marcar uma etapa de um
        comentário edita aquele comentário. Etapa nova entra na descrição ou, pelo "+ Etapa" de um comentário, nele.
      </p>
    </div>
  );
}
