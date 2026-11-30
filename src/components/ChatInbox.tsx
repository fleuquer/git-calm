import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Loader2, MessagesSquare, RefreshCw } from 'lucide-react';
import {
  CHAT_RETENTION_DAYS,
  groupThreads,
  listRecentMessages,
  onChatReadChange,
  unreadChecker,
  type ChatMessage,
} from '../services/cardChat';
import { onOrgEvent } from '../services/orgEvents';

interface Props {
  token: string;
  org: string;
  myLogin?: string;
  /** O canal de eventos está ligado (Supabase configurado) */
  enabled: boolean;
  /** Abre o card na aba Conversa */
  onOpen: (msg: ChatMessage) => void;
}

const quando = (iso: string) => {
  const d = new Date(iso);
  const min = Math.round((Date.now() - d.getTime()) / 60_000);
  if (min < 1) return 'agora';
  if (min < 60) return `${min} min`;
  if (new Date().toDateString() === d.toDateString()) return d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  return d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
};

/**
 * Canto inferior direito, ao lado de quem está online: as conversas dos cards dos últimos 30
 * dias, para voltar a uma conversa sem caçar o card. "Minhas": as que escrevi ou em que fui
 * avisado; "Equipe": todas da organização. As não lidas ficam marcadas até abrir o card.
 */
export function ChatInbox({ token, org, myLogin, enabled, onOpen }: Props) {
  const [open, setOpen] = useState(false);
  const [todas, setTodas] = useState(false);
  const [mine, setMine] = useState<ChatMessage[] | null>(null);
  const [all, setAll] = useState<ChatMessage[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState('');
  const [, setReadTick] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  const me = myLogin?.toLowerCase() ?? '';

  const load = useCallback(async (equipe: boolean) => {
    if (!me) return;
    setLoading(true);
    try {
      const list = await listRecentMessages(token, org, me, equipe);
      if (equipe) setAll(list); else setMine(list);
      setErro('');
    } catch (e) {
      setErro((e as Error)?.message ?? String(e));
    } finally {
      setLoading(false);
    }
  }, [token, org, me]);

  // as minhas desde o começo (para o número de não lidas); mensagens novas chegam ao vivo
  useEffect(() => {
    if (!enabled || !me) return;
    let alive = true;
    listRecentMessages(token, org, me, false).then(l => { if (alive) setMine(l); }).catch(() => { /* sem a tabela ainda */ });
    const off = onOrgEvent(e => {
      if (e.tipo === 'chat') {
        const add = (prev: ChatMessage[] | null) => (prev && !prev.some(m => m.id === e.msg.id) ? [e.msg, ...prev] : prev);
        if (e.msg.mencoes.includes(me) || e.msg.autor.toLowerCase() === me) setMine(add);
        setAll(add);
      } else if (e.tipo === 'chat-apagada') {
        const rm = (prev: ChatMessage[] | null) => prev?.filter(m => m.id !== e.id) ?? prev;
        setMine(rm);
        setAll(rm);
      }
    });
    const offRead = onChatReadChange(() => setReadTick(n => n + 1));
    return () => { alive = false; off(); offRead(); };
  }, [enabled, token, org, me]);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', esc); };
  }, [open]);

  const unread = unreadChecker(org, me);
  const myThreads = useMemo(() => groupThreads(mine ?? []), [mine]);
  const threads = todas ? groupThreads(all ?? []) : myThreads;
  const naoLidas = myThreads.filter(t => (mine ?? []).some(m => m.card_key === t.cardKey && unread(m))).length;

  if (!enabled || !me) return null;

  const toggle = () => {
    const next = !open;
    setOpen(next);
    if (next) load(todas);
  };
  const pick = (equipe: boolean) => {
    setTodas(equipe);
    load(equipe);
  };

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={toggle}
        title={naoLidas ? `${naoLidas} ${naoLidas === 1 ? 'conversa não lida' : 'conversas não lidas'}` : 'Conversas dos cards'}
        className={`flex items-center gap-2 h-9 pl-2.5 pr-3 rounded-full border shadow-lg backdrop-blur-sm transition-colors ${
          open
            ? 'bg-gray-100 dark:bg-gray-700 border-gray-300 dark:border-gray-600'
            : 'bg-white/95 dark:bg-gray-800/95 border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700'
        }`}
      >
        <MessagesSquare size={15} className={naoLidas ? 'text-blue-600 dark:text-blue-400' : 'text-gray-400'} />
        <span className="text-xs font-medium text-gray-600 dark:text-gray-300">Conversas</span>
        {naoLidas > 0 && (
          <span className="min-w-4.5 h-4.5 px-1 rounded-full bg-blue-600 text-white text-[10px] font-semibold tabular-nums flex items-center justify-center">
            {naoLidas}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 bottom-full mb-2 w-[min(360px,calc(100vw-2rem))] bg-white dark:bg-gray-800 rounded-xl shadow-xl border border-gray-200 dark:border-gray-700 flex flex-col max-h-[min(480px,calc(100vh-8rem))]">
          <div className="shrink-0 flex items-center gap-1 px-2 pt-2 pb-1.5 border-b border-gray-100 dark:border-gray-700">
            {([false, true] as const).map(eq => (
              <button
                key={String(eq)}
                onClick={() => pick(eq)}
                className={`px-2.5 py-1 rounded-md text-xs font-medium ${
                  todas === eq
                    ? 'bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300'
                    : 'text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-700/60'
                }`}
              >
                {eq ? 'Equipe' : 'Minhas'}
              </button>
            ))}
            <button
              onClick={() => load(todas)}
              title="Atualizar"
              className="ml-auto p-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
            >
              {loading ? <Loader2 size={13} className="animate-spin" /> : <RefreshCw size={13} />}
            </button>
          </div>

          <ul className="flex-1 overflow-y-auto py-1">
            {erro && <li className="px-3 py-2 text-xs text-red-600 dark:text-red-400">Não foi possível carregar as conversas: {erro}</li>}
            {!erro && threads.length === 0 && !loading && (
              <li className="px-3 py-6 text-center text-xs text-gray-400 dark:text-gray-500">
                {todas
                  ? `Nenhuma conversa nos cards nos últimos ${CHAT_RETENTION_DAYS} dias.`
                  : 'Nenhuma conversa sua ainda. Elas aparecem aqui quando você escreve na aba Conversa de um card ou é avisado de uma.'}
              </li>
            )}
            {threads.map(t => {
              const m = t.ultima;
              const novas = (todas ? all : mine)?.filter(x => x.card_key === t.cardKey && unread(x)).length ?? 0;
              return (
                <li key={t.cardKey}>
                  <button
                    onClick={() => { setOpen(false); onOpen(m); }}
                    title={`Abrir a conversa do #${t.numero}`}
                    className="w-full flex items-start gap-2.5 px-3 py-2 text-left hover:bg-gray-50 dark:hover:bg-gray-700/60"
                  >
                    <img src={m.autor_avatar || `https://github.com/${m.autor}.png?size=48`} alt="" className="w-7 h-7 rounded-full shrink-0 mt-0.5" />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-baseline gap-1.5">
                        <span className={`text-sm truncate ${novas ? 'font-semibold text-gray-900 dark:text-white' : 'text-gray-800 dark:text-gray-100'}`}>
                          <span className="text-gray-400 font-normal">#{t.numero}</span> {t.titulo || t.repo}
                        </span>
                        <span className="ml-auto shrink-0 text-[10px] text-gray-400 tabular-nums">{quando(m.criado_em)}</span>
                      </span>
                      <span className="flex items-center gap-1.5">
                        <span className={`block text-xs truncate ${novas ? 'text-gray-700 dark:text-gray-200' : 'text-gray-500 dark:text-gray-400'}`}>
                          {m.autor.toLowerCase() === me ? 'Você' : (m.autor_nome || m.autor).split(' ')[0]}: {m.texto.replace(/\s+/g, ' ')}
                        </span>
                        {novas > 0 && (
                          <span className="ml-auto shrink-0 min-w-4 h-4 px-1 rounded-full bg-blue-600 text-white text-[10px] font-semibold tabular-nums flex items-center justify-center">
                            {novas}
                          </span>
                        )}
                      </span>
                      <span className="block text-[10px] text-gray-400 dark:text-gray-500 truncate">
                        {t.repo} · {t.total} {t.total === 1 ? 'mensagem' : 'mensagens'}
                        {t.autores.length > 1 && <> · {t.autores.map(a => (a.login.toLowerCase() === me ? 'você' : a.nome.split(' ')[0])).join(', ')}</>}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
          <p className="shrink-0 px-3 py-1.5 border-t border-gray-100 dark:border-gray-700 text-[10px] text-gray-400 dark:text-gray-500">
            Últimos {CHAT_RETENTION_DAYS} dias. Não lida = chegou depois da última vez que você abriu a conversa do card.
          </p>
        </div>
      )}
    </div>
  );
}
