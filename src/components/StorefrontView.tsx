import {
  ArrowLeft,
  BadgeCheck,
  Camera,
  Clock,
  Gift,
  Instagram,
  MapPin,
  Minus,
  Phone,
  Plus,
  Share2,
  ShoppingBag,
  Sparkles,
  Star,
} from 'lucide-react';
import type { CartMap, CartNotesMap, Product, Review, Store } from '../types/jomorder';
import { computeCartSummary, formatOrderTimestamp, formatRM } from '../utils/commerce';
import { ProductImage } from './ProductImage';

interface StorefrontViewProps {
  store: Store;
  products: Product[];
  reviews: Review[];
  cart: CartMap;
  cartNotes: CartNotesMap;
  onBack: () => void;
  onSetCartQty: (productId: number, qty: number) => void;
  onOpenCartDrawer: () => void;
  onOpenCheckout: () => void;
  onOpenShareShop: () => void;
}

export function StorefrontView({
  store,
  products,
  reviews,
  cart,
  cartNotes,
  onBack,
  onSetCartQty,
  onOpenCartDrawer,
  onOpenCheckout,
  onOpenShareShop,
}: StorefrontViewProps) {
  const storeProducts = products.filter((p) => p.store_id === store.id);
  const storeReviews = reviews.filter((r) => r.store_id === store.id);
  const avgRating =
    storeReviews.length > 0
      ? (storeReviews.reduce((sum, r) => sum + r.rating, 0) / storeReviews.length).toFixed(1)
      : null;

  const summary = computeCartSummary(
    storeProducts,
    cart,
    'Self-Pickup',
    store.delivery_fee,
    cartNotes,
    store.free_delivery_threshold
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 pb-36 md:pb-28">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-slate-900 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          Back to Explore Drops
        </button>

        <button
          type="button"
          onClick={onOpenShareShop}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-xl transition-all active:scale-95"
        >
          <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
          Drop Poster &amp; Share
        </button>
      </div>

      {/* Store Bento Banner */}
      <section className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6">
          <div className="space-y-3 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                {store.category}
              </span>
              <span
                className={`px-3 py-1 rounded-full text-xs font-bold ${
                  store.is_open ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                }`}
              >
                {store.is_open ? 'Drop Live Now' : 'Drop Paused'}
              </span>
              {store.instagram_handle && (
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200">
                  <Instagram className="w-3.5 h-3.5" aria-hidden="true" />
                  {store.instagram_handle}
                </span>
              )}
              {avgRating && (
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-800 border border-amber-200">
                  <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" aria-hidden="true" />
                  {avgRating} ({storeReviews.length})
                </span>
              )}
            </div>

            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900">
                {store.store_name}
              </h1>
              <p className="text-sm text-slate-600 mt-1">{store.tagline}</p>
            </div>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-600">
              <span className="inline-flex items-center gap-1.5 font-semibold text-slate-900">
                <BadgeCheck className="w-4 h-4 text-emerald-600" aria-hidden="true" />
                {store.seller_name} · Verified Student Merchant (.edu.my)
              </span>
              <span className="inline-flex items-center gap-1.5 font-mono">
                <Phone className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />+{store.seller_phone}
              </span>
            </div>

            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-3.5 text-xs text-amber-950 font-medium">
              {store.announcement}
            </div>
          </div>

          <div className="lg:w-80 bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-3 shrink-0">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5 mb-1.5">
                <Clock className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                Upcoming Drop Batches
              </div>
              <ul className="space-y-1 text-xs text-slate-700 font-medium">
                {store.drop_batches.map((batch) => (
                  <li key={batch}>• {batch}</li>
                ))}
              </ul>
            </div>

            <div className="pt-2 border-t border-slate-200">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5 mb-1.5">
                <MapPin className="w-3.5 h-3.5 text-amber-600" aria-hidden="true" />
                Self-Pickup Points (Free)
              </div>
              <ul className="space-y-1 text-xs text-slate-700">
                {store.pickup_locations.map((loc) => (
                  <li key={loc}>• {loc}</li>
                ))}
              </ul>
            </div>

            <div className="pt-2 border-t border-slate-200 flex items-center justify-between text-xs">
              <span className="text-slate-600 inline-flex items-center gap-1">
                <Gift className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                Dorm Delivery
              </span>
              <span className="font-bold font-mono text-slate-900">
                {formatRM(store.delivery_fee)}
                {store.free_delivery_threshold > 0 && (
                  <span className="text-emerald-700 font-sans font-semibold ml-1">
                    (Free &ge; {formatRM(store.free_delivery_threshold)})
                  </span>
                )}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Bento Product Menu Grid */}
      <section className="mt-8">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display text-xl font-extrabold text-slate-900">
            Live Drop Items ({storeProducts.length})
          </h2>
          {summary.total_items > 0 && (
            <button
              type="button"
              onClick={onOpenCartDrawer}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-xl"
            >
              <ShoppingBag className="w-3.5 h-3.5" aria-hidden="true" />
              Open Bag ({summary.total_items})
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {storeProducts.map((product) => {
            const qtyInCart = cart[product.id] ?? 0;
            const soldOut = product.stock <= 0;

            return (
              <article
                key={product.id}
                className="bg-white border border-slate-200 rounded-3xl overflow-hidden flex flex-col justify-between hover:shadow-md transition-all"
              >
                <div>
                  <div className="relative h-52 bg-slate-100 overflow-hidden">
                    <ProductImage
                      src={product.image_url}
                      alt={product.name}
                      className="w-full h-full object-cover"
                    />
                    {soldOut && (
                      <div className="absolute inset-0 bg-slate-950/60 flex items-center justify-center">
                        <span className="px-4 py-1.5 rounded-full bg-white text-slate-900 text-xs font-extrabold tracking-wide uppercase">
                          Sold Out
                        </span>
                      </div>
                    )}
                    <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                      {product.tags.map((tag) => (
                        <span
                          key={tag}
                          className="px-2.5 py-1 rounded-full bg-white/95 backdrop-blur-xs text-slate-900 text-[11px] font-bold shadow-xs"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="p-5 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-display text-base font-bold text-slate-900 leading-snug">
                        {product.name}
                      </h3>
                      <span className="font-mono text-base font-extrabold text-emerald-700 shrink-0 tabular-nums">
                        {formatRM(product.price)}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed">{product.description}</p>
                  </div>
                </div>

                <div className="px-5 py-4 border-t border-slate-100 bg-slate-50/70 flex items-center justify-between gap-3">
                  <span
                    className={`text-xs font-semibold tabular-nums ${
                      soldOut
                        ? 'text-rose-600'
                        : product.stock <= 3
                          ? 'text-amber-700'
                          : 'text-slate-600'
                    }`}
                  >
                    {soldOut ? 'Out of stock' : `${product.stock} left in batch`}
                  </span>

                  {!store.is_open ? (
                    <span className="px-3 py-1.5 rounded-xl bg-slate-200 text-slate-600 text-xs font-semibold">
                      Shop Paused
                    </span>
                  ) : soldOut ? (
                    <button
                      type="button"
                      disabled
                      className="px-4 py-2 rounded-xl bg-slate-200 text-slate-500 text-xs font-semibold cursor-not-allowed"
                    >
                      Sold Out
                    </button>
                  ) : qtyInCart === 0 ? (
                    <button
                      type="button"
                      onClick={() => onSetCartQty(product.id, 1)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl transition-all active:scale-95"
                    >
                      <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                      Add to Bag
                    </button>
                  ) : (
                    <div className="inline-flex items-center gap-1.5 bg-white border border-emerald-300 rounded-xl p-1 shadow-xs">
                      <button
                        type="button"
                        onClick={() => onSetCartQty(product.id, qtyInCart - 1)}
                        className="w-7 h-7 rounded-lg flex items-center justify-center text-emerald-700 hover:bg-emerald-50"
                        aria-label={`Remove one ${product.name}`}
                      >
                        <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                      <span className="w-6 text-center text-xs font-extrabold font-mono text-slate-900 tabular-nums">
                        {qtyInCart}
                      </span>
                      <button
                        type="button"
                        onClick={() => onSetCartQty(product.id, qtyInCart + 1)}
                        disabled={qtyInCart >= product.stock}
                        className="w-7 h-7 rounded-lg flex items-center justify-center text-emerald-700 hover:bg-emerald-50 disabled:opacity-40"
                        aria-label={`Add one more ${product.name}`}
                      >
                        <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Drop Feedback & Photo Wall */}
      <section className="mt-12">
        <div className="flex items-center gap-2 mb-4">
          <Camera className="w-5 h-5 text-emerald-600" aria-hidden="true" />
          <h2 className="font-display text-xl font-extrabold text-slate-900">
            Drop Feedback &amp; Photo Wall ({storeReviews.length})
          </h2>
        </div>

        {storeReviews.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-3xl p-8 text-center text-sm text-slate-500">
            No buyer photo reviews yet. Verified buyers can post photo proof from their Digital Collection Pass!
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {storeReviews.map((review) => (
              <div
                key={review.id}
                className="bg-white border border-slate-200 rounded-3xl p-5 flex gap-4 items-start"
              >
                {review.photo_url && (
                  <img
                    src={review.photo_url}
                    alt={`Photo review by ${review.buyer_name}`}
                    className="w-20 h-20 rounded-2xl object-cover border border-slate-200 shrink-0"
                  />
                )}
                <div className="flex-1 min-w-0 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-slate-900">{review.buyer_name}</span>
                    <span className="inline-flex items-center gap-0.5 text-amber-500">
                      {Array.from({ length: review.rating }).map((_, i) => (
                        <Star key={i} className="w-3.5 h-3.5 fill-amber-400" aria-hidden="true" />
                      ))}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">{review.comment}</p>
                  <div className="text-[11px] text-slate-400">
                    Verified Drop #{review.order_id} · {formatOrderTimestamp(review.created_at)}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Sticky Bottom Cart Bar */}
      {summary.total_items > 0 && (
        <div className="fixed bottom-16 md:bottom-5 inset-x-4 z-30 flex justify-center pointer-events-none">
          <div className="pointer-events-auto w-full max-w-2xl bg-slate-950 text-white rounded-2xl p-3.5 sm:px-5 shadow-2xl border border-emerald-500/40 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={onOpenCartDrawer}
              className="flex items-center gap-3 text-left min-w-0"
            >
              <div className="w-10 h-10 rounded-xl bg-emerald-600 flex items-center justify-center font-mono font-extrabold text-sm shrink-0">
                {summary.total_items}
              </div>
              <div className="min-w-0">
                <div className="text-xs text-emerald-300 font-semibold flex items-center gap-1">
                  <Sparkles className="w-3 h-3" aria-hidden="true" />
                  {summary.free_delivery_unlocked
                    ? 'Free Dorm Delivery Unlocked!'
                    : 'Tap to review items & notes'}
                </div>
                <div className="text-sm font-bold font-mono tabular-nums truncate">
                  Subtotal {formatRM(summary.subtotal)}
                </div>
              </div>
            </button>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={onOpenCartDrawer}
                className="hidden sm:inline-flex px-3.5 py-2.5 text-xs font-semibold text-slate-200 bg-slate-800 hover:bg-slate-700 rounded-xl"
              >
                Edit Bag
              </button>
              <button
                type="button"
                onClick={onOpenCheckout}
                className="px-4 py-2.5 text-xs sm:text-sm font-bold text-slate-950 bg-amber-400 hover:bg-amber-300 rounded-xl transition-all active:scale-95 whitespace-nowrap"
              >
                DuitNow Checkout
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
