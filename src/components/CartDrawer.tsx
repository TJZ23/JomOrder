import {
  ArrowRight,
  Clock,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import { useEffect } from 'react';
import { getTranslation, translateEstimatedPickup } from '../data/i18n';
import type { CartMap, CartNotesMap, Language, Order, Product, Store } from '../types/jomorder';
import { computeCartSummary, computeDynamicQueueEta, formatRM } from '../utils/commerce';
import { ProductImage } from './ProductImage';

interface CartDrawerProps {
  isOpen: boolean;
  store: Store;
  products: Product[];
  orders: Order[];
  cart: CartMap;
  cartNotes: CartNotesMap;
  language: Language;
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
  orders,
  cart,
  cartNotes,
  language,
  onClose,
  onSetCartQty,
  onSetCartNote,
  onClearCart,
  onProceedToCheckout,
}: CartDrawerProps) {
  const t = (key: Parameters<typeof getTranslation>[1]) => getTranslation(language, key);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const storeProducts = products.filter((p) => p.store_id === store.id);
  const summary = computeCartSummary(
    storeProducts,
    cart,
    cartNotes,
    store.base_prep_time_minutes
  );

  const eta = computeDynamicQueueEta({
    store,
    orders,
    products,
    cartItems: summary.items,
  });

  const productMap = new Map(products.map((p) => [p.id, p]));

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/65 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label={`${t('yourDropBag')} — ${store.store_name}`}
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-slate-900 w-full max-w-md h-full flex flex-col shadow-2xl border-l border-slate-200 dark:border-slate-800"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-white dark:bg-slate-900">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-950 border border-emerald-200 dark:border-emerald-800 flex items-center justify-center text-emerald-700 dark:text-emerald-300">
              <ShoppingBag className="w-4 h-4" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                {t('yourDropBag')}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate max-w-[220px]">
                {store.store_name}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            {summary.total_items > 0 && (
              <button
                type="button"
                onClick={onClearCart}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/60 rounded-lg transition-colors"
                aria-label="Clear all items from pickup bag"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                {t('clearBtn')}
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label={t('closeBtn')}
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Dynamic Queue ETA Banner (Replaces Delivery Bar) */}
        <div className="px-5 py-3.5 bg-emerald-50 dark:bg-emerald-950/60 border-b border-emerald-200 dark:border-emerald-800/80 space-y-1">
          <div className="flex items-center justify-between text-xs font-bold text-emerald-900 dark:text-emerald-200">
            <span className="inline-flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
              {t('estPickupLabel')}: {translateEstimatedPickup(language, eta.estimatedPickupString)}
            </span>
            <span className="font-mono">
              {t('queuePrefix')} #{eta.queueNumber}
            </span>
          </div>
          <p className="text-[11px] text-emerald-700 dark:text-emerald-300/90 flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            {t('strictSelfPickupNote')}
          </p>
        </div>

        {/* Items List */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {summary.items.length === 0 ? (
            <div className="text-center py-14">
              <ShoppingBag className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto mb-3" aria-hidden="true" />
              <p className="text-sm font-bold text-slate-900 dark:text-white">
                {t('emptyBagTitle')}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                {t('emptyBagDesc')}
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
                  className="bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-2xl p-3.5 space-y-3"
                >
                  <div className="flex gap-3">
                    <div className="w-16 h-16 rounded-xl overflow-hidden bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shrink-0">
                      <ProductImage
                        src={product?.image_url ?? ''}
                        alt={item.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white leading-snug line-clamp-2">
                          {item.name}
                        </h3>
                        <span className="text-sm font-bold font-mono text-slate-900 dark:text-white shrink-0 tabular-nums">
                          {formatRM(item.price * item.qty)}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 font-mono mt-0.5 tabular-nums">
                        {formatRM(item.price)} {t('eachSuffix')} · {maxStock} {t('inStockSuffix')}
                      </p>

                      <div className="mt-2.5 flex items-center justify-between">
                        <div className="inline-flex items-center gap-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl p-0.5">
                          <button
                            type="button"
                            onClick={() => onSetCartQty(item.product_id, item.qty - 1)}
                            className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                            aria-label={`Decrease quantity of ${item.name}`}
                          >
                            <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                          <span className="w-7 text-center text-xs font-bold font-mono text-slate-900 dark:text-white tabular-nums">
                            {item.qty}
                          </span>
                          <button
                            type="button"
                            onClick={() => onSetCartQty(item.product_id, item.qty + 1)}
                            disabled={item.qty >= maxStock}
                            className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40"
                            aria-label={`Increase quantity of ${item.name}`}
                          >
                            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => onSetCartQty(item.product_id, 0)}
                          className="text-xs font-medium text-rose-600 dark:text-rose-400 hover:underline"
                        >
                          {t('removeBtn')}
                        </button>
                      </div>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor={`cart-note-${item.product_id}`}
                      className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1"
                    >
                      {t('customNoteLabel')}
                    </label>
                    <input
                      id={`cart-note-${item.product_id}`}
                      type="text"
                      value={noteValue}
                      onChange={(e) => onSetCartNote(item.product_id, e.target.value)}
                      placeholder={t('customNotePlaceholder')}
                      className="w-full px-3 py-1.5 text-xs bg-white dark:bg-slate-900 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
                    />
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Sticky Footer */}
        {summary.items.length > 0 && (
          <div className="p-5 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3">
            <div className="flex items-center justify-between text-sm">
              <span className="text-slate-600 dark:text-slate-300">
                {t('totalLabel')} ({summary.total_items}{' '}
                {summary.total_items === 1 ? t('itemSingular') : t('itemsPlural')})
              </span>
              <span className="text-lg font-extrabold font-mono text-slate-900 dark:text-white tabular-nums">
                {formatRM(summary.total_price)}
              </span>
            </div>
            <button
              type="button"
              onClick={onProceedToCheckout}
              className="w-full py-3.5 px-5 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold rounded-xl flex items-center justify-center gap-2 transition-all active:scale-95 shadow-sm"
            >
              {t('checkoutBtn')}
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
