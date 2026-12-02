import {
  Camera,
  CheckCircle2,
  Clock,
  MapPin,
  MessageCircle,
  Package,
  Receipt,
  Search,
  Star,
  Ticket,
  XCircle,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import type { Order, OrderStatus, Store } from '../types/jomorder';
import {
  buildBuyerOrderWhatsAppMessage,
  buildWhatsAppUrl,
  formatOrderTimestamp,
  formatRM,
  lookupOrdersByPinOrPhone,
} from '../utils/commerce';

interface MyOrdersViewProps {
  myOrders: Order[];
  allOrders: Order[];
  stores: Store[];
  onExploreMarketplace: () => void;
  onOpenReceipt: (order: Order) => void;
  onOpenReview: (order: Order) => void;
}

const PROGRESS_STEPS: Array<{ key: OrderStatus; label: string }> = [
  { key: 'Pending Verification', label: 'Payment Verifying' },
  { key: 'Preparing Order', label: 'In the Oven / Prepping' },
  { key: 'Ready for Pickup', label: 'Ready for Drop-off' },
  { key: 'Completed', label: 'Collected' },
];

function getStepIndex(status: OrderStatus): number {
  switch (status) {
    case 'Pending Verification':
      return 0;
    case 'Preparing Order':
      return 1;
    case 'Ready for Pickup':
      return 2;
    case 'Completed':
      return 3;
    default:
      return -1;
  }
}

export function MyOrdersView({
  myOrders,
  allOrders,
  stores,
  onExploreMarketplace,
  onOpenReceipt,
  onOpenReview,
}: MyOrdersViewProps) {
  const [lookupQuery, setLookupQuery] = useState('');

  const lookupResults = useMemo(() => {
    if (!lookupQuery.trim()) return [];
    return lookupOrdersByPinOrPhone(allOrders, lookupQuery);
  }, [allOrders, lookupQuery]);

  const displayedOrders = lookupQuery.trim() ? lookupResults : myOrders;

  const storeById = useMemo(() => new Map(stores.map((s) => [s.id, s])), [stores]);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-8 pb-24 md:pb-16 space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold mb-2">
            <Ticket className="w-3.5 h-3.5" aria-hidden="true" />
            Digital Collection Pass
          </span>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900">
            My Pass &amp; Live Order Tracker
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Track real-time drop status or search by 4-digit PIN / phone even in Guest mode.
          </p>
        </div>

        {/* Instant PIN / Phone Lookup */}
        <div className="w-full md:w-80">
          <label htmlFor="pass-lookup-input" className="sr-only">
            Track Pass by 4-digit PIN or phone number
          </label>
          <div className="relative">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="pass-lookup-input"
              type="search"
              value={lookupQuery}
              onChange={(e) => setLookupQuery(e.target.value)}
              placeholder="Track PIN (e.g. 4821) or Phone..."
              className="w-full pl-10 pr-4 py-2.5 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>
          {!lookupQuery.trim() && (
            <div className="flex flex-wrap items-center gap-1.5 mt-2">
              <span className="text-[11px] text-slate-400 font-medium">Quick lookup:</span>
              {['4821', '7392', '9184'].map((pin) => (
                <button
                  key={pin}
                  type="button"
                  onClick={() => setLookupQuery(pin)}
                  className="px-2 py-0.5 text-[11px] font-mono font-bold bg-slate-100 hover:bg-emerald-50 hover:text-emerald-700 text-slate-700 rounded-md"
                >
                  #{pin}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {displayedOrders.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-3xl p-10 text-center space-y-3">
          <Package className="w-10 h-10 text-slate-300 mx-auto" aria-hidden="true" />
          <h2 className="text-base font-bold text-slate-900">
            {lookupQuery.trim() ? 'No matching collection pass found' : 'No active drop passes yet'}
          </h2>
          <p className="text-sm text-slate-500 max-w-md mx-auto">
            {lookupQuery.trim()
              ? 'Try another 4-digit PIN (like 4821 or 7392) or Malaysian phone number.'
              : 'Explore live campus drops to claim items and get your instant 4-digit collection pass.'}
          </p>
          <button
            type="button"
            onClick={lookupQuery.trim() ? () => setLookupQuery('') : onExploreMarketplace}
            className="mt-2 px-5 py-2.5 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl"
          >
            {lookupQuery.trim() ? 'Clear Search' : 'Explore Live Drops'}
          </button>
        </div>
      ) : (
        <div className="space-y-5">
          {displayedOrders.map((order) => {
            const store = storeById.get(order.store_id);
            const activeStep = getStepIndex(order.status);
            const isRejected = order.status === 'Rejected';
            const canReview =
              (order.status === 'Ready for Pickup' || order.status === 'Completed') &&
              !order.has_review;

            return (
              <article
                key={order.id}
                className="bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-xs"
              >
                {/* Digital Pass Ticket Header */}
                <div className="bg-gradient-to-r from-slate-950 via-emerald-950 to-slate-900 text-white px-6 py-4 flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <div className="px-4 py-2 rounded-2xl bg-amber-400 text-slate-950 text-center shrink-0">
                      <div className="text-[10px] font-extrabold uppercase tracking-wider">
                        Collection PIN
                      </div>
                      <div className="font-mono text-2xl font-extrabold leading-none mt-0.5">
                        #{order.pickup_pin}
                      </div>
                    </div>
                    <div>
                      <div className="text-xs text-emerald-300 font-semibold">
                        Order #{order.id} · {formatOrderTimestamp(order.created_at)}
                      </div>
                      <h2 className="font-display text-lg font-extrabold text-white">
                        {order.store_name}
                      </h2>
                      <div className="text-xs text-slate-300 flex items-center gap-1.5 mt-0.5">
                        <Clock className="w-3.5 h-3.5 text-amber-300" aria-hidden="true" />
                        {order.batch_slot}
                      </div>
                    </div>
                  </div>

                  <div className="text-right">
                    <div className="text-xs text-slate-300">Total Paid</div>
                    <div className="font-mono text-xl font-extrabold text-amber-300 tabular-nums">
                      {formatRM(order.total_price)}
                    </div>
                  </div>
                </div>

                <div className="p-6 space-y-5">
                  {/* 4-Step Dynamic Progress Bar */}
                  {isRejected ? (
                    <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-center gap-2">
                      <XCircle className="w-4 h-4 text-rose-600 shrink-0" aria-hidden="true" />
                      Order Rejected — Payment could not be matched and item stock has been restored.
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                      {PROGRESS_STEPS.map((step, index) => {
                        const reached = index <= activeStep;
                        const current = index === activeStep;
                        return (
                          <div
                            key={step.key}
                            className={`p-3 rounded-2xl border transition-all ${
                              current
                                ? 'bg-emerald-50 border-emerald-400 text-emerald-900 shadow-xs'
                                : reached
                                  ? 'bg-emerald-600/10 border-emerald-200 text-emerald-800'
                                  : 'bg-slate-50 border-slate-200 text-slate-400'
                            }`}
                          >
                            <div className="flex items-center justify-between text-[11px] font-bold mb-1">
                              <span>Step {index + 1}</span>
                              {reached && (
                                <CheckCircle2
                                  className="w-3.5 h-3.5 text-emerald-600"
                                  aria-hidden="true"
                                />
                              )}
                            </div>
                            <div className="text-xs font-bold leading-snug">{step.label}</div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Details & Items */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-slate-50 border border-slate-200 rounded-2xl p-4">
                    <div className="space-y-1.5">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                        Items Claimed
                      </div>
                      {order.items.map((item, idx) => (
                        <div key={`${item.product_id}-${idx}`} className="text-xs">
                          <span className="font-bold text-slate-900">
                            {item.qty}x {item.name}
                          </span>{' '}
                          <span className="font-mono text-slate-500">
                            ({formatRM(item.price * item.qty)})
                          </span>
                          {item.custom_note && (
                            <p className="text-[11px] text-amber-800 italic">
                              Note: {item.custom_note}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>

                    <div className="space-y-1.5 text-xs">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                        Handover Details
                      </div>
                      <div className="font-semibold text-slate-900 flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-emerald-600 shrink-0" aria-hidden="true" />
                        {order.fulfillment_type}: {order.fulfillment_detail}
                      </div>
                      <div className="text-slate-600">
                        Buyer: {order.buyer_name} (+{order.buyer_phone})
                      </div>
                      {order.ai_scan_result && (
                        <div className="text-emerald-700 font-semibold">
                          AI Verified Ref: {order.ai_scan_result.reference_no} (
                          {order.ai_scan_result.confidence_score}%)
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onOpenReceipt(order)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-xl"
                      >
                        <Receipt className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                        View Receipt
                      </button>

                      {store && (
                        <a
                          href={buildWhatsAppUrl(
                            store.seller_phone,
                            buildBuyerOrderWhatsAppMessage(order)
                          )}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-xl"
                        >
                          <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                          WhatsApp Creator
                        </a>
                      )}
                    </div>

                    <div>
                      {canReview ? (
                        <button
                          type="button"
                          onClick={() => onOpenReview(order)}
                          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-slate-950 bg-amber-400 hover:bg-amber-300 rounded-xl transition-all active:scale-95"
                        >
                          <Camera className="w-3.5 h-3.5" aria-hidden="true" />
                          Leave Feedback &amp; Photo Proof
                        </button>
                      ) : order.has_review ? (
                        <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-xs font-semibold">
                          <Star className="w-3.5 h-3.5 fill-amber-400" aria-hidden="true" />
                          Drop Review Posted
                        </span>
                      ) : null}
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
