import {
  ArrowRight,
  Gift,
  Minus,
  Plus,
  ShoppingBag,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { useEffect } from 'react';
import type { CartMap, CartNotesMap, Product, Store } from '../types/jomorder';
import { computeCartSummary, formatRM } from '../utils/commerce';
import { ProductImage } from './ProductImage';

interface CartDrawerProps {
  isOpen: boolean;
  store: Store;
  products: Product[];
  cart: CartMap;
  cartNotes: CartNotesMap;
  onClose: () => void;
  onSetCartQty: (productId: number, qty: number) => void;
  onSetCartNote: (productId: number, note: string) => void;
  onClearCart: () => void;
  onProceedToCheckout: () => void;
}

export function CartDrawer({
  isOpen,
  store,
  products,
  cart,
  cartNotes,
  onClose,
  onSetCartQty,
  onSetCartNote,
  onClearCart,
  onProceedToCheckout,
}: CartDrawerProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const summary = computeCartSummary(
    products,
    cart,
    'Self-Pickup',
    store.delivery_fee,
    cartNotes,
    store.free_delivery_threshold
  );

  const productMap = new Map(products.map((p) => [p.id, p]));

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/60 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label={`Your Drop Bag for ${store.store_name}`}
      onClick={onClose}
    >
      <div
        className="bg-white w-full max-w-md h-full flex flex-col shadow-2xl border-l border-slate-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between bg-white">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700">
              <ShoppingBag className="w-4 h-4" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900">Your Drop Bag</h2>
              <p className="text-xs text-slate-500 truncate max-w-[220px]">{store.store_name}</p>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            {summary.total_items > 0 && (
              <button
                type="button"
                onClick={onClearCart}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                aria-label="Clear all items from drop bag"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                Clear
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              aria-label="Close drop bag drawer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Dynamic Free Delivery Milestone Bar */}
        {store.free_delivery_threshold > 0 && (
          <div className="px-5 py-3.5 bg-gradient-to-r from-emerald-50 to-amber-50 border-b border-emerald-100">
            <div className="flex items-center justify-between text-xs font-semibold mb-1.5">
              {summary.free_delivery_unlocked ? (
                <span className="text-emerald-800 inline-flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-amber-500" aria-hidden="true" />
                  Free Dorm Delivery Unlocked!
                </span>
              ) : (
                <span className="text-slate-700 inline-flex items-center gap-1.5">
                  <Gift className="w-3.5 h-3.5 text-amber-600" aria-hidden="true" />
                  Add{' '}
                  <strong className="text-emerald-700 font-mono">
                    {formatRM(summary.amount_to_free_delivery)}
                  </strong>{' '}
                  more for FREE dorm delivery!
                </span>
              )}
              <span className="font-mono text-[11px] text-slate-500 tabular-nums">
                {summary.free_delivery_progress_pct}%
              </span>
            </div>
            <div className="w-full h-2 rounded-full bg-white border border-emerald-200/80 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  summary.free_delivery_unlocked ? 'bg-emerald-600' : 'bg-amber-400'
                }`}
                style={{ width: `${summary.free_delivery_progress_pct}%` }}
              />
            </div>
          </div>
        )}

        {/* Items List */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {summary.items.length === 0 ? (
            <div className="text-center py-14">
              <ShoppingBag className="w-10 h-10 text-slate-300 mx-auto mb-3" aria-hidden="true" />
              <p className="text-sm font-bold text-slate-900">Your drop bag is empty</p>
              <p className="text-xs text-slate-500 mt-1">
                Tap + Add to Bag on any drop item to get started.
              </p>
            </div>
          ) : (
            summary.items.map((item) => {
              const product = productMap.get(item.product_id);
              const maxStock = product?.stock ?? item.qty;
              const noteValue = cartNotes[item.product_id] ?? '';

              return (
                <div
                  key={item.product_id}
                  className="bg-slate-50 border border-slate-200 rounded-2xl p-3.5 space-y-3"
                >
                  <div className="flex gap-3">
                    <div className="w-16 h-16 rounded-xl overflow-hidden bg-white border border-slate-200 shrink-0">
                      <ProductImage
                        src={product?.image_url ?? ''}
                        alt={item.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-sm font-bold text-slate-900 leading-snug line-clamp-2">
                          {item.name}
                        </h3>
                        <span className="text-sm font-bold font-mono text-slate-900 shrink-0 tabular-nums">
                          {formatRM(item.price * item.qty)}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 font-mono mt-0.5 tabular-nums">
                        {formatRM(item.price)} each · {maxStock} in stock
                      </p>

                      <div className="mt-2.5 flex items-center justify-between">
                        <div className="inline-flex items-center gap-1 bg-white border border-slate-200 rounded-xl p-0.5">
                          <button
                            type="button"
                            onClick={() => onSetCartQty(item.product_id, item.qty - 1)}
                            className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-700 hover:bg-slate-100"
                            aria-label={`Decrease quantity of ${item.name}`}
                          >
                            <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                          <span className="w-7 text-center text-xs font-bold font-mono tabular-nums">
                            {item.qty}
                          </span>
                          <button
                            type="button"
                            onClick={() => onSetCartQty(item.product_id, item.qty + 1)}
                            disabled={item.qty >= maxStock}
                            className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-700 hover:bg-slate-100 disabled:opacity-40"
                            aria-label={`Increase quantity of ${item.name}`}
                          >
                            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => onSetCartQty(item.product_id, 0)}
                          className="text-xs font-medium text-rose-600 hover:underline"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor={`cart-note-${item.product_id}`}
                      className="block text-[11px] font-semibold text-slate-600 mb-1"
                    >
                      Custom Note for Creator (optional)
                    </label>
                    <input
                      id={`cart-note-${item.product_id}`}
                      type="text"
                      value={noteValue}
                      onChange={(e) => onSetCartNote(item.product_id, e.target.value)}
                      placeholder="e.g., Less sweet, oat milk, wrap nicely"
                      className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
                    />
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Sticky Footer */}
        {summary.items.length > 0 && (
          <div className="p-5 border-t border-slate-200 bg-white space-y-3">
            <div className="flex items-center justify-between text-sm">
              <span className="text-slate-600">
                Bag Subtotal ({summary.total_items}{' '}
                {summary.total_items === 1 ? 'item' : 'items'})
              </span>
              <span className="text-lg font-extrabold font-mono text-slate-900 tabular-nums">
                {formatRM(summary.subtotal)}
              </span>
            </div>
            <p className="text-[11px] text-slate-500">
              Select Self-Pickup (Free) or Dorm Delivery ({formatRM(store.delivery_fee)}) &amp; pay
              via DuitNow QR next.
            </p>
            <button
              type="button"
              onClick={onProceedToCheckout}
              className="w-full py-3.5 px-5 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold rounded-xl flex items-center justify-center gap-2 transition-all active:scale-95 shadow-sm"
            >
              Checkout via DuitNow
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
