import { Check, CheckSquare, ClipboardList, Copy, MessageCircle, Send, Square } from 'lucide-react';
import { useState } from 'react';
import { getTranslation } from '../data/i18n';
import type { Language, Order, Product, Store } from '../types/jomorder';
import {
  buildTelegramChannelText,
  buildWhatsAppBroadcastText,
  computePrepSheet,
} from '../utils/commerce';

interface PrepSheetTabProps {
  store: Store;
  storeProducts: Product[];
  storeOrders: Order[];
  prepCheckedIds: Record<string, boolean>;
  language: Language;
  onTogglePrepItem: (storeId: number, productId: number) => void;
  onNotify: (text: string, type?: 'success' | 'info' | 'warning') => void;
}

export function PrepSheetTab({
  store,
  storeProducts,
  storeOrders,
  prepCheckedIds,
  language,
  onTogglePrepItem,
  onNotify,
}: PrepSheetTabProps) {
  const [copiedChannel, setCopiedChannel] = useState<'wa' | 'tg' | null>(null);
  const t = (key: Parameters<typeof getTranslation>[1]) => getTranslation(language, key);

  const prepItems = computePrepSheet(storeOrders, store.id);
  const whatsappText = buildWhatsAppBroadcastText(store, storeOrders);
  const telegramText = buildTelegramChannelText(store, storeProducts);
  const activeOrdersCount = storeOrders.filter(
    (o) =>
      o.status === 'Pending Verification' ||
      o.status === 'Preparing' ||
      o.status === 'Ready for Pickup'
  ).length;

  const handleCopy = async (text: string, channel: 'wa' | 'tg') => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Fallback accepted
    }
    setCopiedChannel(channel);
    onNotify(
      channel === 'wa'
        ? 'Copied WhatsApp Queue Broadcast!'
        : 'Copied Telegram Campus Channel update!',
      'success'
    );
    window.setTimeout(() => setCopiedChannel(null), 2000);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Left: Aggregated Kitchen / Packing Prep Counter */}
      <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h3 className="font-display text-lg font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
              <ClipboardList className="w-5 h-5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
              {t('kitchenPrepSummaryTitle')}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Aggregated batch totals across {activeOrdersCount} active{' '}
              {activeOrdersCount === 1 ? 'order' : 'orders'}.
            </p>
          </div>
          <span className="px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/70 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-xs font-bold tabular-nums">
            {prepItems.reduce((sum, item) => sum + item.total_qty, 0)} total units to pack
          </span>
        </div>

        {prepItems.length === 0 ? (
          <div className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">
            No active items to prep right now. Completed &amp; rejected orders are excluded.
          </div>
        ) : (
          <div className="space-y-3">
            {prepItems.map((item) => {
              const checked = Boolean(prepCheckedIds[`${store.id}-${item.product_id}`]);
              return (
                <button
                  key={item.product_id}
                  type="button"
                  onClick={() => onTogglePrepItem(store.id, item.product_id)}
                  className={`w-full text-left p-4 rounded-2xl border transition-all flex items-start justify-between gap-4 ${
                    checked
                      ? 'bg-emerald-50/70 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-700 opacity-75'
                      : 'bg-slate-50 dark:bg-slate-800/70 border-slate-200 dark:border-slate-700 hover:border-emerald-300'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    {checked ? (
                      <CheckSquare
                        className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                    ) : (
                      <Square
                        className="w-5 h-5 text-slate-400 shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                    )}
                    <div>
                      <div
                        className={`text-sm font-bold ${
                          checked
                            ? 'line-through text-slate-500'
                            : 'text-slate-900 dark:text-white'
                        }`}
                      >
                        {item.name}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        Across {item.order_count} {item.order_count === 1 ? 'order' : 'orders'}
                      </div>
                      {item.notes.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {item.notes.map((note, idx) => (
                            <span
                              key={idx}
                              className="px-2 py-0.5 rounded-md bg-amber-100 dark:bg-amber-500/20 text-amber-900 dark:text-amber-300 text-[11px] font-semibold"
                            >
                              {note}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="px-3.5 py-2 rounded-xl bg-slate-950 text-amber-300 font-mono text-lg font-extrabold shrink-0 tabular-nums">
                    {item.total_qty}x
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Right: Multi-Channel Queue & Menu Broadcast */}
      <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 space-y-4 flex flex-col justify-between">
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <MessageCircle className="w-5 h-5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
            <h3 className="font-display text-lg font-extrabold text-slate-900 dark:text-white">
              Queue &amp; Campus Broadcasts
            </h3>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Copy formatted queue updates for hostel WhatsApp groups or Telegram campus channels.
          </p>

          <pre className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-700 dark:text-slate-200 whitespace-pre-wrap font-sans leading-relaxed max-h-64 overflow-y-auto">
            {whatsappText}
          </pre>
        </div>

        <div className="space-y-2">
          <button
            type="button"
            onClick={() => handleCopy(whatsappText, 'wa')}
            className="w-full py-3 px-4 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl flex items-center justify-center gap-2 transition-all active:scale-95"
          >
            {copiedChannel === 'wa' ? (
              <Check className="w-4 h-4" aria-hidden="true" />
            ) : (
              <Copy className="w-4 h-4" aria-hidden="true" />
            )}
            {copiedChannel === 'wa' ? 'WhatsApp Broadcast Copied!' : 'Copy WhatsApp Broadcast'}
          </button>

          <button
            type="button"
            onClick={() => handleCopy(telegramText, 'tg')}
            className="w-full py-2.5 px-4 bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold rounded-xl flex items-center justify-center gap-2 transition-all active:scale-95"
          >
            {copiedChannel === 'tg' ? (
              <Check className="w-4 h-4" aria-hidden="true" />
            ) : (
              <Send className="w-4 h-4" aria-hidden="true" />
            )}
            {copiedChannel === 'tg' ? 'Telegram Post Copied!' : 'Copy Telegram Channel Post'}
          </button>
        </div>
      </div>
    </div>
  );
}
