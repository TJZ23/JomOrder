import { Bell, BellRing, CheckCheck, ChevronDown, RotateCcw, Trash2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { getTranslation } from '../data/i18n';
import type { Language, UserNotification } from '../types/jomorder';
import { formatOrderTimestamp } from '../utils/commerce';

interface NotificationCenterPanelProps {
  notifications: UserNotification[];
  currentUserId: string | null;
  language: Language;
  onMarkRead: (ids?: string[]) => void;
  onDelete: (ids?: string[]) => void;
  onRestore: (ids?: string[]) => void;
}

export function NotificationCenterPanel({
  notifications,
  currentUserId,
  language,
  onMarkRead,
  onDelete,
  onRestore,
}: NotificationCenterPanelProps) {
  const t = (key: Parameters<typeof getTranslation>[1]) => getTranslation(language, key);
  const [open, setOpen] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleClick = (event: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setOpen(false);
        setExpandedId(null);
      }
    };
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        setExpandedId(null);
      }
    };
    document.addEventListener('mousedown', handleClick);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleClick);
      document.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  const mine = notifications.filter(
    (n) => n.user_id === null || n.user_id === currentUserId
  );
  const active = mine.filter((n) => !n.deleted_at);
  const deleted = mine.filter((n) => n.deleted_at);
  const unreadCount = active.filter((n) => !n.read).length;
  const activeIds = active.map((n) => n.id);
  const deletedIds = deleted.map((n) => n.id);

  return (
    <div className="relative" ref={rootRef}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={t('notifBellLabel')}
        aria-expanded={open}
        className={`relative p-2.5 rounded-2xl border transition-all duration-200 ease-out hover:-translate-y-0.5 ${
          unreadCount > 0
            ? 'text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-500/15 border-amber-300 dark:border-amber-500/40'
            : 'text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 hover:border-emerald-400'
        }`}
      >
        {unreadCount > 0 ? (
          <BellRing className="w-4 h-4" aria-hidden="true" />
        ) : (
          <Bell className="w-4 h-4" aria-hidden="true" />
        )}
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-extrabold flex items-center justify-center tabular-nums">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} aria-hidden="true" />
          <div className="absolute z-50 right-0 mt-2 w-80 sm:w-96 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-3xl shadow-xl overflow-hidden slide-left-enter">
            {/* Header: title + bulk actions (no unread filter) */}
            <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
              <span className="font-display text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-1.5">
                <Bell className="w-4 h-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                {t('notifPanelTitle')}
              </span>
              <div className="flex items-center gap-1.5">
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={() => onMarkRead(activeIds)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-500/15 hover:bg-emerald-100 dark:hover:bg-emerald-500/25 transition-colors"
                    title={t('notifMarkAllReadBtn')}
                  >
                    <CheckCheck className="w-3.5 h-3.5" aria-hidden="true" />
                    {t('notifMarkAllReadBtn')}
                  </button>
                )}
                {active.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      onDelete(activeIds);
                      setExpandedId(null);
                    }}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-bold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                    title={t('notifClearAllBtn')}
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    {t('notifClearAllBtn')}
                  </button>
                )}
              </div>
            </div>

            {/* Simplified list: tap a notification to expand its detail */}
            <div className="max-h-[360px] overflow-y-auto">
              {active.length === 0 && deleted.length === 0 ? (
                <p className="px-4 py-8 text-center text-xs font-semibold text-slate-400 dark:text-slate-500">
                  {t('notifEmptyMsg')}
                </p>
              ) : (
                <>
              {active.map((n) => {
                  const isExpanded = expandedId === n.id;
                  return (
                    <div
                      key={n.id}
                      className={`border-b border-slate-50 dark:border-slate-800/60 last:border-b-0 transition-colors ${
                        n.read ? 'bg-transparent' : 'bg-emerald-50/50 dark:bg-emerald-950/25'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setExpandedId(isExpanded ? null : n.id);
                          if (!n.read) onMarkRead([n.id]);
                        }}
                        className="w-full px-4 py-3 flex items-center gap-2.5 text-left"
                      >
                        <span
                          className={`w-2 h-2 rounded-full shrink-0 ${
                            n.read ? 'bg-slate-200 dark:bg-slate-700' : 'bg-emerald-500'
                          }`}
                          aria-hidden="true"
                        />
                        <span className="flex-1 min-w-0">
                          <span className="block text-xs font-bold text-slate-900 dark:text-white truncate">
                            {n.title}
                          </span>
                          <span className="block text-[11px] text-slate-500 dark:text-slate-400 truncate">
                            {n.body}
                          </span>
                        </span>
                        {n.detail && (
                          <ChevronDown
                            className={`w-3.5 h-3.5 text-slate-400 shrink-0 transition-transform ${
                              isExpanded ? 'rotate-180' : ''
                            }`}
                            aria-hidden="true"
                          />
                        )}
                      </button>

                      {/* Inline expanded detail */}
                      {isExpanded && n.detail && (
                        <div className="px-4 pb-3.5 pl-9 slide-left-enter">
                          <pre className="text-[11px] leading-relaxed text-slate-600 dark:text-slate-300 font-sans whitespace-pre-wrap bg-slate-50 dark:bg-slate-800/60 rounded-xl px-3 py-2.5 border border-slate-100 dark:border-slate-700">
                            {n.detail}
                          </pre>
                        </div>
                      )}
                    </div>
                  );
                })}

                  {/* Deleted notifications — recoverable for 7 days */}
                  {deleted.length > 0 && (
                    <div className="px-4 py-2.5 border-t border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                          {t('notifDeletedTitle')} ({deleted.length})
                        </span>
                        <button
                          type="button"
                          onClick={() => onRestore(deletedIds)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800 transition-colors"
                        >
                          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                          {t('notifRestoreAllBtn')}
                        </button>
                      </div>
                      {deleted.slice(0, 3).map((n) => (
                        <div
                          key={n.id}
                          className="mt-1.5 flex items-center justify-between gap-2 text-[11px] text-slate-400 dark:text-slate-500"
                        >
                          <span className="truncate line-through">{n.title} · {n.body}</span>
                          <button
                            type="button"
                            onClick={() => onRestore([n.id])}
                            className="px-2 py-0.5 rounded-md font-bold text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 transition-colors shrink-0"
                          >
                            {t('notifRestoreBtn')}
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
