import { BarChart3, Clock, MapPin, Package, Receipt, ShoppingBag, X } from 'lucide-react';
import { useEffect } from 'react';
import { getTranslation, translateOrderStatus, translateWeekday } from '../data/i18n';
import type { Language, Order, Product, Store } from '../types/jomorder';
import { computeStoreDailyBreakdown, formatOrderTimestamp, formatRM } from '../utils/commerce';

interface DailySalesModalProps {
  isOpen: boolean;
  store: Store | null;
  orders: Order[];
  products: Product[];
  selectedDay: string;
  language: Language;
  onSelectDay: (day: string) => void;
  onClose: () => void;
  onInspectOrder: (order: Order) => void;
}

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;

export function DailySalesModal({
  isOpen,
  store,
  orders,
  products,
  selectedDay,
  language,
  onSelectDay,
  onClose,
  onInspectOrder,
}: DailySalesModalProps) {
  const t = (key: Parameters<typeof getTranslation>[1]) => getTranslation(language, key);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen || !store) return null;

  const breakdown = computeStoreDailyBreakdown(store, orders, products, selectedDay);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`${t('dailyModalTitle')} — ${translateWeekday(language, selectedDay)}`}
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl max-w-3xl w-full max-h-[92vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-white dark:bg-slate-900 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
              <BarChart3 className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="font-display text-lg font-extrabold text-slate-900 dark:text-white">
                {t('dailyModalTitle')} · {translateWeekday(language, selectedDay)}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {store.store_name} · {t('dailyModalSubtitle')}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label={t('closeBtn')}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Day Switcher Bar */}
        <div className="px-6 py-3 border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 flex items-center gap-1.5 overflow-x-auto shrink-0">
          {DAYS.map((day) => {
            const active = day === selectedDay;
            return (
              <button
                key={day}
                type="button"
                onClick={() => onSelectDay(day)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {translateWeekday(language, day)}
              </button>
            );
          })}
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto space-y-5">
          {/* 4 KPI Summary Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 rounded-2xl p-3.5">
              <div className="text-[11px] font-semibold text-emerald-800 dark:text-emerald-300">
                {t('kpiDirectRevenue')}
              </div>
              <div className="font-mono text-lg font-extrabold text-emerald-700 dark:text-emerald-300 mt-0.5 tabular-nums">
                {formatRM(breakdown.total_rm)}
              </div>
            </div>

            <div className="bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-2xl p-3.5">
              <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                {t('dailyOrdersCount')}
              </div>
              <div className="font-mono text-lg font-extrabold text-slate-900 dark:text-white mt-0.5 tabular-nums">
                {breakdown.orders_count}
              </div>
            </div>

            <div className="bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-2xl p-3.5">
              <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                {t('dailyUnitsSold')}
              </div>
              <div className="font-mono text-lg font-extrabold text-slate-900 dark:text-white mt-0.5 tabular-nums">
                {breakdown.units_sold}
              </div>
            </div>

            <div className="bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-2xl p-3.5">
              <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                {t('dailyAvgOrder')}
              </div>
              <div className="font-mono text-lg font-extrabold text-slate-900 dark:text-white mt-0.5 tabular-nums">
                {formatRM(breakdown.avg_order_rm)}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-xs">
            <span className="inline-flex items-center gap-1.5 font-semibold text-slate-700 dark:text-slate-200">
              <MapPin className="w-3.5 h-3.5 text-amber-500 shrink-0" aria-hidden="true" />
              {t('dailyTopSpot')}:{' '}
              <strong className="text-slate-900 dark:text-white">{breakdown.top_pickup_spot}</strong>
            </span>
            <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400 tabular-nums">
              {breakdown.orders.length} {t('chartOrdersShort')}
            </span>
          </div>

          {/* Individual Order Rows */}
          {breakdown.orders.length === 0 ? (
            <div className="py-10 text-center space-y-2 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-200 dark:border-slate-700">
              <Package className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto" aria-hidden="true" />
              <p className="text-xs text-slate-500 dark:text-slate-400">{t('dailyEmptyMsg')}</p>
            </div>
          ) : (
            <div className="space-y-3">
              {breakdown.orders.map((entry) => (
                <div
                  key={`${entry.id}-${entry.pickup_pin}`}
                  className="bg-white dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2 py-0.5 rounded-lg bg-slate-950 text-amber-300 font-mono text-xs font-extrabold tabular-nums">
                        #{entry.pickup_pin}
                      </span>
                      <span className="text-sm font-bold text-slate-900 dark:text-white">
                        {entry.buyer_name}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                          entry.is_live_order
                            ? 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-300'
                            : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {entry.is_live_order ? t('dailyLiveTag') : t('dailySettledTag')}
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-amber-50 dark:bg-amber-500/15 text-amber-900 dark:text-amber-300 text-[10px] font-bold">
                        {translateOrderStatus(language, entry.status)}
                      </span>
                    </div>

                    <div className="text-xs font-medium text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                      <ShoppingBag className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
                      <span>{entry.items_summary}</span>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-amber-500 shrink-0" aria-hidden="true" />
                        {entry.pickup_spot}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3 h-3 shrink-0" aria-hidden="true" />
                        {formatOrderTimestamp(entry.created_at)}
                      </span>
                    </div>
                  </div>

                  <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0">
                    <div className="font-mono text-base font-extrabold text-emerald-700 dark:text-emerald-400 tabular-nums">
                      {formatRM(entry.total_price)}
                    </div>
                    {entry.live_order && (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onInspectOrder(entry.live_order!);
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-[11px] font-bold bg-slate-100 dark:bg-slate-900 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 rounded-lg border border-slate-200 dark:border-slate-600"
                      >
                        <Receipt className="w-3 h-3 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                        {t('inspectReceiptBtn')}
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 border-t border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 flex justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 text-xs font-bold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl"
          >
            {t('closeBtn')}
          </button>
        </div>
      </div>
    </div>
  );
}
