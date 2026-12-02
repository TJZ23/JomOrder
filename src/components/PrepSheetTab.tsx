import { Check, CheckSquare, ClipboardList, Copy, MessageCircle, Square } from 'lucide-react';
import { useState } from 'react';
import type { Order, Store } from '../types/jomorder';
import { buildWhatsAppBroadcastText, computePrepSheet } from '../utils/commerce';

interface PrepSheetTabProps {
  store: Store;
  storeOrders: Order[];
  prepCheckedIds: Record<string, boolean>;
  onTogglePrepItem: (storeId: number, productId: number) => void;
  onNotify: (text: string, type?: 'success' | 'info' | 'warning') => void;
}

export function PrepSheetTab({
  store,
  storeOrders,
  prepCheckedIds,
  onTogglePrepItem,
  onNotify,
}: PrepSheetTabProps) {
  const [copiedBroadcast, setCopiedBroadcast] = useState(false);

  const prepItems = computePrepSheet(storeOrders, store.id);
  const broadcastText = buildWhatsAppBroadcastText(store, storeOrders);
  const activeOrdersCount = storeOrders.filter(
    (o) =>
      o.status === 'Pending Verification' ||
      o.status === 'Preparing Order' ||
      o.status === 'Ready for Pickup'
  ).length;

  const handleCopyBroadcast = async () => {
    try {
      await navigator.clipboard.writeText(broadcastText);
    } catch {
      // Fallback accepted
    }
    setCopiedBroadcast(true);
    onNotify('Copied WhatsApp Drop Broadcast! Paste into your group chat.', 'success');
    window.setTimeout(() => setCopiedBroadcast(false), 2000);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Left: Aggregated Kitchen / Packing Prep Counter */}
      <div className="lg:col-span-7 bg-white border border-slate-200 rounded-3xl p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
          <div>
            <h3 className="font-display text-lg font-extrabold text-slate-900 flex items-center gap-2">
              <ClipboardList className="w-5 h-5 text-emerald-600" aria-hidden="true" />
              Kitchen &amp; Packing Prep Counter
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Aggregated batch totals across {activeOrdersCount} active{' '}
              {activeOrdersCount === 1 ? 'order' : 'orders'}.
            </p>
          </div>
          <span className="px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold tabular-nums">
            {prepItems.reduce((sum, item) => sum + item.total_qty, 0)} total units to pack
          </span>
        </div>

        {prepItems.length === 0 ? (
          <div className="py-10 text-center text-sm text-slate-500">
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
                      ? 'bg-emerald-50/70 border-emerald-300 opacity-75'
                      : 'bg-slate-50 border-slate-200 hover:border-emerald-300'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    {checked ? (
                      <CheckSquare
                        className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5"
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
                          checked ? 'line-through text-slate-500' : 'text-slate-900'
                        }`}
                      >
                        {item.name}
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5">
                        Across {item.order_count} {item.order_count === 1 ? 'order' : 'orders'}
                      </div>
                      {item.notes.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {item.notes.map((note, idx) => (
                            <span
                              key={idx}
                              className="px-2 py-0.5 rounded-md bg-amber-100 text-amber-900 text-[11px] font-semibold"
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

      {/* Right: 1-Click WhatsApp Group Broadcast Sheet */}
      <div className="lg:col-span-5 bg-white border border-slate-200 rounded-3xl p-6 space-y-4 flex flex-col justify-between">
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <MessageCircle className="w-5 h-5 text-emerald-600" aria-hidden="true" />
            <h3 className="font-display text-lg font-extrabold text-slate-900">
              1-Click WhatsApp Drop Broadcast
            </h3>
          </div>
          <p className="text-xs text-slate-500">
            Copy a formatted pickup list with buyer names &amp; 4-digit PINs for your hostel group.
          </p>

          <pre className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-700 whitespace-pre-wrap font-sans leading-relaxed max-h-80 overflow-y-auto">
            {broadcastText}
          </pre>
        </div>

        <button
          type="button"
          onClick={handleCopyBroadcast}
          className="w-full py-3 px-4 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl flex items-center justify-center gap-2 transition-all active:scale-95"
        >
          {copiedBroadcast ? (
            <Check className="w-4 h-4" aria-hidden="true" />
          ) : (
            <Copy className="w-4 h-4" aria-hidden="true" />
          )}
          {copiedBroadcast ? 'Broadcast Copied!' : 'Copy WhatsApp Group Broadcast'}
        </button>
      </div>
    </div>
  );
}
