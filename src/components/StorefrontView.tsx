import {
  ArrowLeft,
  BadgeCheck,
  Building2,
  Camera,
  Clock,
  Crown,
  MapPin,
  Minus,
  Phone,
  Plus,
  Share2,
  ShoppingBag,
  Sparkles,
  Star,
} from 'lucide-react';
import { getTranslation, translateProductTag, translateVendorType } from '../data/i18n';
import type { CartMap, CartNotesMap, Language, Order, Product, Review, Store } from '../types/jomorder';
import {
  computeCartSummary,
  computeDynamicQueueEta,
  formatOrderTimestamp,
  formatRM,
  resolveStoreDisplayedBadge,
  resolveStorePickupLocations,
} from '../utils/commerce';
import { BadgeChip } from './BadgeChip';
import { ProductImage } from './ProductImage';

interface StorefrontViewProps {
  store: Store;
  products: Product[];
  orders: Order[];
  reviews: Review[];
  cart: CartMap;
  cartNotes: CartNotesMap;
  language: Language;
  onBack: () => void;
  onSetCartQty: (productId: number, qty: number) => void;
  onOpenCartDrawer: () => void;
  onOpenCheckout: () => void;
  onOpenShareShop: () => void;
}

export function StorefrontView({
  store,
  products,
  orders,
  reviews,
  cart,
  cartNotes,
  language,
  onBack,
  onSetCartQty,
  onOpenCartDrawer,
  onOpenCheckout,
  onOpenShareShop,
}: StorefrontViewProps) {
  const t = (key: Parameters<typeof getTranslation>[1]) => getTranslation(language, key);

  const storeProducts = products.filter((p) => p.store_id === store.id);
  const storeReviews = reviews.filter((r) => r.store_id === store.id);
  const avgRating =
    storeReviews.length > 0
      ? (storeReviews.reduce((sum, r) => sum + r.rating, 0) / storeReviews.length).toFixed(1)
      : null;

  const summary = computeCartSummary(
    storeProducts,
    cart,
    cartNotes,
    store.base_prep_time_minutes
  );

  const storeBadge = resolveStoreDisplayedBadge(store, orders);

  const queueEta = computeDynamicQueueEta({
    store,
    orders,
    products,
    cartItems: summary.items,
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 pb-36 md:pb-28">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          {t('backToDirectory')}
        </button>

        <button
          type="button"
          onClick={onOpenShareShop}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-emerald-800 dark:text-emerald-200 bg-emerald-50 dark:bg-emerald-950/70 hover:bg-emerald-100 dark:hover:bg-emerald-900/70 border border-emerald-200 dark:border-emerald-700 rounded-xl transition-all active:scale-95"
        >
          <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
          {t('launchHubBtn')}
        </button>
      </div>

      {/* Store Self-Pickup Bento Banner */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-8 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6">
          <div className="space-y-3 flex-1">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="inline-flex items-center gap-1 font-bold text-emerald-700 dark:text-emerald-400">
                <Building2 className="w-3.5 h-3.5" aria-hidden="true" />
                {store.campus}
              </span>
              <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
                ·
              </span>
              <span className="font-semibold text-slate-600 dark:text-slate-300">
                {translateVendorType(language, store.vendor_type)}
              </span>
              <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
                ·
              </span>
              <span
                className={`px-2.5 py-0.5 rounded-lg font-bold ${
                  store.is_open
                    ? 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-300'
                    : 'bg-rose-100 dark:bg-rose-500/20 text-rose-800 dark:text-rose-300'
                }`}
              >
                {store.is_open ? t('statusSelfPickupOpen') : t('shopPaused')}
              </span>
              {store.is_pro_member && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-amber-100 dark:bg-amber-500/20 text-amber-900 dark:text-amber-300 font-bold">
                  <Crown className="w-3 h-3" aria-hidden="true" />
                  {t('proVerifiedLabel')}
                </span>
              )}
              {avgRating && (
                <span className="inline-flex items-center gap-1 font-bold text-amber-600 dark:text-amber-400">
                  <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" aria-hidden="true" />
                  {avgRating} ({storeReviews.length})
                </span>
              )}
            </div>

            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
                  {store.store_name}
                </h1>
                {storeBadge && <BadgeChip badge={storeBadge} language={language} />}
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">{store.tagline}</p>
            </div>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-600 dark:text-slate-300">
              <span className="inline-flex items-center gap-1.5 font-semibold text-slate-900 dark:text-white">
                <BadgeCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                {store.seller_name}
              </span>
              <span className="inline-flex items-center gap-1.5 font-mono">
                <Phone className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />+{store.seller_phone}
              </span>
            </div>

            <div className="bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 rounded-2xl p-3.5 text-xs text-amber-950 dark:text-amber-200 font-medium">
              {store.announcement}
            </div>
          </div>

          {/* Right Panel: Strict Self-Pickup Info & Live Dynamic Queue ETA */}
          <div className="lg:w-80 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-2xl p-4 space-y-3 shrink-0">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5 mb-1.5">
                <Clock className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                {t('liveDynamicEtaTitle')}
              </div>
              <div className="p-2.5 rounded-xl bg-emerald-600 text-white text-xs space-y-0.5">
                <div className="font-extrabold font-mono text-sm">
                  {queueEta.readyAtFormatted} (~{queueEta.totalWaitMinutes} {t('minsFull')})
                </div>
                <div className="text-emerald-100 text-[11px]">
                  {t('queuePrefix')} #{queueEta.queueNumber} — {queueEta.activeQueueCount}{' '}
                  {queueEta.activeQueueCount === 1 ? t('orderSingular') : t('ordersPlural')}{' '}
                  {t('currentlyPreppingSuffix')}
                </div>
              </div>
            </div>

            <div className="pt-2 border-t border-slate-200 dark:border-slate-700">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5 mb-1.5">
                <MapPin className="w-3.5 h-3.5 text-amber-500" aria-hidden="true" />
                {t('pickupSpotsTitle')} · {store.campus}
              </div>
              <ul className="space-y-1 text-xs text-slate-700 dark:text-slate-200 font-medium">
                {resolveStorePickupLocations(store).map((loc) => (
                  <li key={loc}>• {loc}</li>
                ))}
              </ul>
            </div>

            <div className="pt-2 border-t border-slate-200 dark:border-slate-700 flex items-center justify-between text-xs">
              <span className="text-slate-600 dark:text-slate-400">{t('basePrepLabel')}</span>
              <span className="font-bold font-mono text-slate-900 dark:text-white tabular-nums">
                {store.base_prep_time_minutes} {t('minsFull')} · {t('zeroFeeSuffix')}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Menu Grid */}
      <section className="mt-8">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display text-xl font-extrabold text-slate-900 dark:text-white">
            {t('selfPickupMenuTitle')} ({storeProducts.length})
          </h2>
          {summary.total_items > 0 && (
            <button
              type="button"
              onClick={onOpenCartDrawer}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-emerald-800 dark:text-emerald-200 bg-emerald-50 dark:bg-emerald-950/70 hover:bg-emerald-100 border border-emerald-200 dark:border-emerald-700 rounded-xl"
            >
              <ShoppingBag className="w-3.5 h-3.5" aria-hidden="true" />
              {t('openBag')} ({summary.total_items})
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
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl overflow-hidden flex flex-col justify-between hover:shadow-md transition-all"
              >
                <div>
                  <div className="relative h-52 bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <ProductImage
                      src={product.image_url}
                      alt={product.name}
                      className="w-full h-full object-cover"
                    />
                    {soldOut && (
                      <div className="absolute inset-0 bg-slate-950/65 flex items-center justify-center">
                        <span className="px-4 py-1.5 rounded-full bg-white text-slate-900 text-xs font-extrabold tracking-wide uppercase">
                          {t('soldOut')}
                        </span>
                      </div>
                    )}
                    {product.tags[0] && (
                      <span className="absolute top-3 left-3 px-2.5 py-1 rounded-lg bg-white/95 dark:bg-slate-950/90 text-slate-900 dark:text-white text-[11px] font-bold shadow-xs">
                        {translateProductTag(language, product.tags[0])}
                      </span>
                    )}
                  </div>

                  <div className="p-5 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-display text-base font-bold text-slate-900 dark:text-white leading-snug">
                        {product.name}
                      </h3>
                      <span className="font-mono text-base font-extrabold text-emerald-700 dark:text-emerald-400 shrink-0 tabular-nums">
                        {formatRM(product.price)}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                      {product.description}
                    </p>
                  </div>
                </div>

                <div className="px-5 py-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/50 flex items-center justify-between gap-3">
                  <div className="text-xs tabular-nums">
                    <span
                      className={`font-semibold ${
                        soldOut
                          ? 'text-rose-600 dark:text-rose-400'
                          : product.stock <= 3
                            ? 'text-amber-700 dark:text-amber-400'
                            : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {soldOut ? t('outOfStock') : `${product.stock} ${t('leftInStockSuffix')}`}
                    </span>
                    <span className="text-slate-400 mx-1.5" aria-hidden="true">
                      ·
                    </span>
                    <span className="text-slate-500 dark:text-slate-400 font-mono">
                      +{product.prep_time_minutes}{t('minsShort')}
                    </span>
                  </div>

                  {!store.is_open ? (
                    <span className="px-3 py-1.5 rounded-xl bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300 text-xs font-semibold">
                      {t('shopPaused')}
                    </span>
                  ) : soldOut ? (
                    <button
                      type="button"
                      disabled
                      className="px-4 py-2 rounded-xl bg-slate-200 dark:bg-slate-800 text-slate-500 text-xs font-semibold cursor-not-allowed"
                    >
                      {t('soldOut')}
                    </button>
                  ) : qtyInCart === 0 ? (
                    <button
                      type="button"
                      onClick={() => onSetCartQty(product.id, 1)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl transition-all active:scale-95 whitespace-nowrap"
                    >
                      <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                      {t('addToBag')}
                    </button>
                  ) : (
                    <div className="inline-flex items-center gap-1.5 bg-white dark:bg-slate-900 border border-emerald-300 dark:border-emerald-700 rounded-xl p-1 shadow-xs">
                      <button
                        type="button"
                        onClick={() => onSetCartQty(product.id, qtyInCart - 1)}
                        className="w-7 h-7 rounded-lg flex items-center justify-center text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-slate-800"
                        aria-label={`Remove one ${product.name}`}
                      >
                        <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                      <span className="w-6 text-center text-xs font-extrabold font-mono text-slate-900 dark:text-white tabular-nums">
                        {qtyInCart}
                      </span>
                      <button
                        type="button"
                        onClick={() => onSetCartQty(product.id, qtyInCart + 1)}
                        disabled={qtyInCart >= product.stock}
                        className="w-7 h-7 rounded-lg flex items-center justify-center text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-slate-800 disabled:opacity-40"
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

      {/* Pickup Photo Reviews Wall */}
      <section className="mt-12">
        <div className="flex items-center gap-2 mb-4">
          <Camera className="w-5 h-5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
          <h2 className="font-display text-xl font-extrabold text-slate-900 dark:text-white">
            {t('verifiedReviewsTitle')} ({storeReviews.length})
          </h2>
        </div>

        {storeReviews.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-8 text-center text-sm text-slate-500 dark:text-slate-400">
            {t('noReviewsYet')}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {storeReviews.map((review) => (
              <div
                key={review.id}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 flex gap-4 items-start"
              >
                {review.photo_url && (
                  <img
                    src={review.photo_url}
                    alt={`${review.buyer_name}`}
                    className="w-20 h-20 rounded-2xl object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                  />
                )}
                <div className="flex-1 min-w-0 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-slate-900 dark:text-white">
                      {review.buyer_name}
                    </span>
                    <span className="inline-flex items-center gap-0.5 text-amber-500">
                      {Array.from({ length: review.rating }).map((_, i) => (
                        <Star key={i} className="w-3.5 h-3.5 fill-amber-400" aria-hidden="true" />
                      ))}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {review.comment}
                  </p>
                  <div className="text-[11px] text-slate-400">
                    {t('orderLabel')} #{review.order_id} · {formatOrderTimestamp(review.created_at)}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Sticky Bottom Self-Pickup Bag Bar */}
      {summary.total_items > 0 && (
        <div className="fixed bottom-16 md:bottom-5 inset-x-4 z-30 flex justify-center pointer-events-none">
          <div className="pointer-events-auto w-full max-w-2xl bg-slate-950 text-white rounded-2xl p-3.5 sm:px-5 shadow-2xl border border-emerald-500/40 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={onOpenCartDrawer}
              className="flex items-center gap-3 text-left min-w-0"
            >
              <div className="w-10 h-10 rounded-xl bg-emerald-600 flex items-center justify-center font-mono font-extrabold text-sm shrink-0 tabular-nums">
                {summary.total_items}
              </div>
              <div className="min-w-0">
                <div className="text-xs text-emerald-300 font-semibold flex items-center gap-1 truncate">
                  <Sparkles className="w-3 h-3 shrink-0" aria-hidden="true" />
                  <span>
                    {t('queuePrefix')} #{queueEta.queueNumber} · {t('estShort')} {queueEta.readyAtFormatted} (~{queueEta.totalWaitMinutes} {t('minsFull')})
                  </span>
                </div>
                <div className="text-sm font-bold font-mono tabular-nums truncate">
                  {formatRM(summary.total_price)} · {t('zeroDeliveryFeeShort')}
                </div>
              </div>
            </button>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={onOpenCartDrawer}
                className="hidden sm:inline-flex px-3.5 py-2.5 text-xs font-semibold text-slate-200 bg-slate-800 hover:bg-slate-700 rounded-xl whitespace-nowrap"
              >
                {t('openBag')}
              </button>
              <button
                type="button"
                onClick={onOpenCheckout}
                className="px-4 py-2.5 text-xs sm:text-sm font-bold text-slate-950 bg-amber-400 hover:bg-amber-300 rounded-xl transition-all active:scale-95 whitespace-nowrap"
              >
                {t('checkoutBtn')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
