import {
  ArrowLeft,
  BadgeCheck,
  MapPin,
  Megaphone,
  MessageCircle,
  Minus,
  Plus,
  ShoppingBag,
  Truck,
} from 'lucide-react';
import type { CartMap, Product, Store } from '../types/jomorder';
import { buildWhatsAppUrl, computeCartSummary, formatRM } from '../utils/commerce';
import { ProductImage } from './ProductImage';

interface StorefrontViewProps {
  store: Store;
  products: Product[];
  cart: CartMap;
  onBack: () => void;
  onSetCartQty: (storeId: number, productId: number, qty: number) => void;
  onProceedToCheckout: () => void;
}

export function StorefrontView({
  store,
  products,
  cart,
  onBack,
  onSetCartQty,
  onProceedToCheckout,
}: StorefrontViewProps) {
  const storeProducts = products.filter((p) => p.store_id === store.id);
  const cartSummary = computeCartSummary(storeProducts, cart, 'Self-Pickup', store.delivery_fee);

  const sellerWhatsAppUrl = buildWhatsAppUrl(
    store.seller_phone,
    `Hi ${store.seller_name}! I'm browsing ${store.store_name} on JomOrder.`
  );

  return (
    <div className="pb-28">
      {/* Store Banner */}
      <section className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-emerald-700 transition-colors mb-4"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            Back to All Shops
          </button>

          <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6">
            <div className="space-y-3 max-w-2xl">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="font-semibold text-emerald-700">{store.category}</span>
                <span className="text-slate-300" aria-hidden="true">
                  ·
                </span>
                <span
                  className={`font-semibold ${
                    store.is_open ? 'text-emerald-700' : 'text-rose-700'
                  }`}
                >
                  {store.is_open ? 'Open for Orders' : 'Currently Closed'}
                </span>
                <span className="text-slate-300" aria-hidden="true">
                  ·
                </span>
                <span className="text-slate-600 tabular-nums">
                  Delivery Fee: {formatRM(store.delivery_fee)}
                </span>
              </div>

              <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                {store.store_name}
              </h1>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-600">
                <span className="inline-flex items-center gap-1.5 font-medium text-slate-800">
                  <BadgeCheck className="w-4 h-4 text-emerald-600" aria-hidden="true" />
                  {store.seller_name}
                </span>
                <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
                  <MapPin className="w-3.5 h-3.5 text-amber-600" aria-hidden="true" />
                  Pickup: {store.pickup_locations.join(' / ')}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <a
                href={sellerWhatsAppUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 rounded-xl transition-colors whitespace-nowrap shrink-0"
              >
                <MessageCircle className="w-4 h-4 text-emerald-600" aria-hidden="true" />
                Chat with Seller on WhatsApp
              </a>
            </div>
          </div>

          {/* Announcement Banner */}
          <div className="mt-5 p-4 rounded-xl bg-amber-50/70 border border-amber-200 flex items-start gap-3">
            <Megaphone className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
            <p className="text-sm text-amber-950 leading-relaxed">{store.announcement}</p>
          </div>

          {!store.is_open && (
            <div className="mt-3 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-800">
              This shop is temporarily closed by the seller. You can still browse items, and checkout will resume once the shop reopens.
            </div>
          )}
        </div>
      </section>

      {/* Product Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-8">
        <div className="flex items-center justify-between mb-6">
          <h2 className="font-display text-xl font-bold text-slate-900">
            Menu & Catalog ({storeProducts.length})
          </h2>
          <span className="text-xs text-slate-500 inline-flex items-center gap-1.5">
            <Truck className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
            Self-Pickup (Free) or Delivery ({formatRM(store.delivery_fee)})
          </span>
        </div>

        {storeProducts.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center">
            <p className="text-sm font-medium text-slate-700">
              No products listed in this shop yet.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {storeProducts.map((product) => {
              const qtyInCart = cart[product.id] ?? 0;
              const isSoldOut = product.stock <= 0;
              const isLowStock = product.stock > 0 && product.stock <= 3;

              return (
                <article
                  key={product.id}
                  className="bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col justify-between transition-all hover:shadow-sm"
                >
                  <div>
                    <div className="aspect-[4/3] bg-slate-100 overflow-hidden relative">
                      <ProductImage
                        src={product.image_url}
                        alt={product.name}
                        className={`w-full h-full object-cover ${isSoldOut ? 'opacity-55 grayscale' : ''}`}
                      />
                    </div>

                    <div className="p-5">
                      <div className="flex items-center justify-between gap-2 text-xs mb-1.5">
                        <span
                          className={`font-semibold tabular-nums ${
                            isSoldOut
                              ? 'text-rose-700'
                              : isLowStock
                                ? 'text-amber-700'
                                : 'text-emerald-700'
                          }`}
                        >
                          {isSoldOut
                            ? 'Sold Out'
                            : isLowStock
                              ? `Only ${product.stock} left!`
                              : `${product.stock} left`}
                        </span>
                      </div>

                      <h3 className="text-base font-bold text-slate-900 leading-snug">
                        {product.name}
                      </h3>
                      <p className="mt-1.5 text-xs text-slate-600 leading-relaxed line-clamp-2">
                        {product.description}
                      </p>
                    </div>
                  </div>

                  <div className="px-5 py-3.5 bg-slate-50/70 border-t border-slate-100 flex items-center justify-between gap-3">
                    <span className="text-base font-bold font-mono text-slate-900 tabular-nums">
                      {formatRM(product.price)}
                    </span>

                    <div className="flex items-center gap-1.5">
                      {qtyInCart > 0 ? (
                        <div className="inline-flex items-center bg-white border border-slate-200 rounded-lg p-0.5">
                          <button
                            type="button"
                            onClick={() => onSetCartQty(store.id, product.id, qtyInCart - 1)}
                            disabled={!store.is_open}
                            className="w-8 h-8 flex items-center justify-center rounded-md text-slate-700 hover:bg-slate-100 disabled:opacity-40"
                            aria-label={`Decrease quantity of ${product.name}`}
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span
                            className="w-8 text-center text-sm font-bold font-mono text-slate-900 tabular-nums"
                            aria-label={`Quantity of ${product.name}`}
                          >
                            {qtyInCart}
                          </span>
                          <button
                            type="button"
                            onClick={() => onSetCartQty(store.id, product.id, qtyInCart + 1)}
                            disabled={!store.is_open || qtyInCart >= product.stock}
                            className="w-8 h-8 flex items-center justify-center rounded-md text-emerald-700 hover:bg-emerald-50 disabled:opacity-40"
                            aria-label={`Increase quantity of ${product.name}`}
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onSetCartQty(store.id, product.id, 1)}
                          disabled={!store.is_open || isSoldOut}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 disabled:text-slate-500 rounded-lg transition-colors whitespace-nowrap"
                        >
                          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                          {isSoldOut ? 'Sold Out' : 'Add to Cart'}
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Sticky Bottom Cart Bar */}
      {cartSummary.total_items > 0 && (
        <div className="fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-slate-200 shadow-xl">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
                <ShoppingBag className="w-4 h-4" aria-hidden="true" />
              </div>
              <div>
                <div className="text-sm font-bold text-slate-900 tabular-nums">
                  {cartSummary.total_items}{' '}
                  {cartSummary.total_items === 1 ? 'item' : 'items'} in cart
                </div>
                <div className="text-xs text-slate-500 font-mono tabular-nums">
                  Subtotal: <span className="font-semibold text-slate-900">{formatRM(cartSummary.subtotal)}</span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={onProceedToCheckout}
              disabled={!store.is_open}
              className="px-5 py-2.5 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 rounded-xl transition-colors whitespace-nowrap shrink-0 shadow-xs"
            >
              Proceed to Checkout
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
