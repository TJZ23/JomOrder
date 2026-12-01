import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Eye,
  MessageCircle,
  PackageCheck,
  ShoppingBag,
} from 'lucide-react';
import { useState } from 'react';
import type { Order, Store } from '../types/jomorder';
import {
  buildBuyerOrderWhatsAppMessage,
  buildWhatsAppUrl,
  formatOrderTimestamp,
  formatRM,
} from '../utils/commerce';
import { ReceiptLightboxModal } from './ReceiptLightboxModal';

interface MyOrdersViewProps {
  orders: Order[];
  stores: Store[];
  onExploreShops: () => void;
}

const PROGRESS_STEPS = [
  {
    status: 'Pending Verification',
    label: 'Pending Verification',
    hint: 'Receipt uploaded, waiting for seller',
  },
  {
    status: 'Confirmed & Preparing',
    label: 'Confirmed & Preparing',
    hint: 'Payment verified by seller!',
  },
  {
    status: 'Ready / Completed',
    label: 'Ready / Completed',
    hint: 'Ready for pickup or delivered!',
  },
] as const;

export function MyOrdersView({ orders, stores, onExploreShops }: MyOrdersViewProps) {
  const [lightboxOrder, setLightboxOrder] = useState<Order | null>(null);

  return (
    <section className="max-w-5xl mx-auto px-4 sm:px-6 py-8 pb-16">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900">
            My Orders
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Live order tracking, DuitNow receipts, and direct seller WhatsApp links.
          </p>
        </div>
        <button
          type="button"
          onClick={onExploreShops}
          className="px-4 py-2 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-lg transition-colors self-start sm:self-auto"
        >
          Browse More Shops
        </button>
      </div>

      {orders.length === 0 ? (
        <div className="mt-8 bg-white border border-slate-200 rounded-2xl p-12 text-center">
          <ShoppingBag className="w-10 h-10 text-slate-300 mx-auto mb-3" aria-hidden="true" />
          <h2 className="text-base font-bold text-slate-900">No orders placed yet</h2>
          <p className="text-sm text-slate-500 mt-1 max-w-md mx-auto">
            Visit any campus shop, add items to your cart, and pay via DuitNow QR to see live status updates here.
          </p>
          <button
            type="button"
            onClick={onExploreShops}
            className="mt-5 px-5 py-2.5 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl transition-colors"
          >
            Explore Shops
          </button>
        </div>
      ) : (
        <div className="mt-6 space-y-5">
          {orders.map((order) => {
            const store = stores.find((s) => s.id === order.store_id);
            const sellerPhone = store?.seller_phone ?? '60123456789';
            const whatsappHref = buildWhatsAppUrl(
              sellerPhone,
              buildBuyerOrderWhatsAppMessage(order)
            );

            const isRejected = order.status === 'Rejected';
            const stepIndex =
              order.status === 'Pending Verification'
                ? 0
                : order.status === 'Confirmed & Preparing'
                  ? 1
                  : order.status === 'Ready / Completed'
                    ? 2
                    : -1;

            return (
              <article
                key={order.id}
                className="bg-white border border-slate-200 rounded-2xl overflow-hidden"
              >
                {/* Top Summary Row */}
                <div className="px-6 py-4 bg-slate-50/80 border-b border-slate-100 flex flex-wrap items-center justify-between gap-4">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <span className="font-mono font-bold text-slate-900">Order #{order.id}</span>
                      <span aria-hidden="true">·</span>
                      <span>{formatOrderTimestamp(order.created_at)}</span>
                    </div>
                    <h2 className="text-base font-bold text-slate-900">{order.store_name}</h2>
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <div className="text-xs text-slate-500">{order.pickup_method}</div>
                      <div className="text-base font-bold font-mono text-slate-900 tabular-nums">
                        {formatRM(order.total_price)}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="p-6 space-y-5">
                  {/* Progress Tracker or Rejected Alert */}
                  {isRejected ? (
                    <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 flex items-start gap-3">
                      <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" aria-hidden="true" />
                      <div>
                        <div className="text-sm font-bold text-rose-900">
                          Order Rejected by Seller
                        </div>
                        <p className="text-xs text-rose-700 mt-0.5">
                          Payment could not be verified or item became unavailable. Item stock has been restored—please contact the seller on WhatsApp if you have already transferred funds.
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      {PROGRESS_STEPS.map((st, idx) => {
                        const completed = idx <= stepIndex;
                        const current = idx === stepIndex;
                        const Icon =
                          idx === 0 ? Clock : idx === 1 ? PackageCheck : CheckCircle2;

                        return (
                          <div
                            key={st.status}
                            className={`p-3.5 rounded-xl border transition-colors ${
                              current
                                ? 'border-emerald-500 bg-emerald-50/70'
                                : completed
                                  ? 'border-emerald-200 bg-emerald-50/30'
                                  : 'border-slate-200 bg-slate-50/40'
                            }`}
                          >
                            <div className="flex items-center gap-2">
                              <Icon
                                className={`w-4 h-4 shrink-0 ${
                                  completed ? 'text-emerald-600' : 'text-slate-400'
                                }`}
                                aria-hidden="true"
                              />
                              <span
                                className={`text-xs font-bold ${
                                  completed ? 'text-emerald-950' : 'text-slate-500'
                                }`}
                              >
                                {idx + 1}. {st.label}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-600 mt-1">{st.hint}</p>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Items & Fulfillment Breakdown */}
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-4 pt-2 border-t border-slate-100">
                    <div className="md:col-span-7 space-y-1.5 text-xs">
                      <div className="font-semibold text-slate-700 mb-1">Items Ordered</div>
                      {order.items.map((item) => (
                        <div key={item.product_id} className="flex justify-between text-slate-600">
                          <span>
                            <span className="font-mono font-semibold text-slate-900">
                              {item.qty}x
                            </span>{' '}
                            {item.name}
                          </span>
                          <span className="font-mono tabular-nums text-slate-900">
                            {formatRM(item.price * item.qty)}
                          </span>
                        </div>
                      ))}
                      {order.delivery_fee > 0 && (
                        <div className="flex justify-between text-slate-500 pt-1">
                          <span>Delivery Fee</span>
                          <span className="font-mono tabular-nums">
                            {formatRM(order.delivery_fee)}
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="md:col-span-5 flex flex-col justify-between gap-3 md:border-l md:border-slate-100 md:pl-4">
                      <div className="text-xs text-slate-600">
                        <span className="font-semibold text-slate-800">
                          {order.pickup_method}:
                        </span>{' '}
                        {order.pickup_detail}
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setLightboxOrder(order)}
                          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
                        >
                          <Eye className="w-3.5 h-3.5 text-rose-600" aria-hidden="true" />
                          View Receipt
                        </button>
                        <a
                          href={whatsappHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg transition-colors"
                        >
                          <MessageCircle className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                          WhatsApp Seller
                        </a>
                      </div>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <ReceiptLightboxModal
        isOpen={lightboxOrder !== null}
        onClose={() => setLightboxOrder(null)}
        imageUrl={lightboxOrder?.payment_proof_url ?? ''}
        orderId={lightboxOrder?.id}
        buyerName={lightboxOrder?.buyer_name}
        totalPrice={lightboxOrder?.total_price}
      />
    </section>
  );
}
