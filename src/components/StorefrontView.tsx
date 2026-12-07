import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Camera,
  ChevronDown,
  Clock,
  Coffee,
  Crown,
  ExternalLink,
  MapPin,
  Minus,
  MoonStar,
  Phone,
  Plus,
  Share2,
  Sparkles,
  Star,
} from 'lucide-react';
import { useState } from 'react';
import {
  getTranslation,
  translateProductTag,
  translateVendorType,
  translateWeekday,
} from '../data/i18n';
import type { CartMap, CartNotesMap, Language, Order, Product, Review, Store, StoreStatus } from '../types/jomorder';
import {
  DAYS_SUN_TO_SAT,
  buildGoogleMapsSearchUrl,
  computeCartSummary,
  computeDynamicQueueEta,
  formatBreakReturnLabel,
  formatDayHoursLabel,
  formatOrderTimestamp,
  formatRM,
  getTodayOperatingHoursLabel,
  resolveStoreDisplayedBadge,
  resolveStorePickupLocations,
  resolveStoreWeeklySchedule,
} from '../utils/commerce';
import { BadgeChip } from './BadgeChip';
import { ProductImage } from './ProductImage';
import { Button } from './ui';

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
  const [infoOpen, setInfoOpen] = useState(false);
  const t = (key: Parameters<typeof getTranslation>[1]) => getTranslation(language, key);
  const storeStatus: StoreStatus = store.store_status ?? (store.is_open ? 'open' : 'paused');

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
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-2xl transition-colors"
        >
          <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
          {t('launchHubBtn')}
        </button>
      </div>

      {/* Store hero banner */}
      <section className="relative overflow-hidden rounded-3xl">
        <div className="absolute inset-0 grad-brand" aria-hidden="true" />
        <div className="relative p-6 sm:p-8 text-white">
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-emerald-50">
            <span>{store.campus}</span>
            <span aria-hidden="true" className="opacity-50">·</span>
            <span>{translateVendorType(language, store.vendor_type)}</span>
            <span
              className={`px-2.5 py-0.5 rounded-full font-bold ${
                storeStatus === 'open'
                  ? 'bg-white/20 text-white'
                  : storeStatus === 'paused'
                    ? 'bg-amber-400/90 text-slate-950'
                    : 'bg-rose-500/80 text-white'
              }`}
            >
              {storeStatus === 'open'
                ? t('statusSelfPickupOpen')
                : storeStatus === 'paused'
                  ? t('statusBreakShort')
                  : t('statusClosedShort')}
            </span>
            {avgRating && (
              <span className="inline-flex items-center gap-1 font-bold text-amber-200">
                <Star className="w-3.5 h-3.5 fill-amber-300 text-amber-300" aria-hidden="true" />
                {avgRating} ({storeReviews.length})
              </span>
            )}
          </div>

          <div className="mt-2 flex flex-wrap items-center gap-2.5">
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold">
              {store.store_name}
            </h1>
            {store.is_pro_member && (
              <Crown className="w-5 h-5 text-amber-300" aria-label={t('proVerifiedLabel')} />
            )}
            {storeBadge && <BadgeChip badge={storeBadge} language={language} />}
          </div>
          <p className="text-sm text-emerald-50/90 mt-1.5">{store.tagline}</p>

          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-emerald-50/90">
            <span className="inline-flex items-center gap-1.5 font-semibold text-white">
              <BadgeCheck className="w-4 h-4 text-amber-300" aria-hidden="true" />
              {store.seller_name}
            </span>
            <span className="inline-flex items-center gap-1.5 font-mono">
              <Phone className="w-3.5 h-3.5" aria-hidden="true" />+{store.seller_phone}
            </span>
            {getTodayOperatingHoursLabel(store, language) && (
              <span className="inline-flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-amber-300" aria-hidden="true" />
                {getTodayOperatingHoursLabel(store, language)}
              </span>
            )}
          </div>

          {/* Break return time banner when the store is on short break */}
          {storeStatus === 'paused' && formatBreakReturnLabel(store, language) && (
            <div className="mt-2.5 rounded-2xl bg-amber-400/20 border border-amber-300/40 px-4 py-2.5 text-xs font-semibold text-amber-100 flex items-center gap-2">
              <Coffee className="w-3.5 h-3.5 text-amber-300 shrink-0" aria-hidden="true" />
              <span className="truncate">
                <span className="font-extrabold">{t('statusBreakShort')} · </span>
                {formatBreakReturnLabel(store, language)}
              </span>
            </div>
          )}
          {storeStatus === 'closed' && (
            <div className="mt-2.5 rounded-2xl bg-rose-500/15 border border-rose-300/40 px-4 py-2.5 text-xs font-semibold text-rose-100 flex items-center gap-2">
              <MoonStar className="w-3.5 h-3.5 text-rose-300 shrink-0" aria-hidden="true" />
              <span>
                <span className="font-extrabold">{t('statusClosedShort')} · </span>
                {t('closedUntilTomorrowNote')}
              </span>
            </div>
          )}

          {/* Collapsible pickup/queue info */}
          <div className="mt-4 rounded-2xl bg-slate-950/25 border border-white/15 overflow-hidden">
            <button
              type="button"
              onClick={() => setInfoOpen((prev) => !prev)}
              aria-expanded={infoOpen}
              className="w-full flex items-center justify-between gap-3 px-4 py-3 text-left"
            >
              <span className="inline-flex items-center gap-2 text-xs font-bold">
                <Clock className="w-3.5 h-3.5 text-amber-300" aria-hidden="true" />
                {t('liveDynamicEtaTitle')}: {queueEta.readyAtFormatted} (~
                {queueEta.totalWaitMinutes} {t('minsFull')}) · {t('queuePrefix')} #
                {queueEta.queueNumber}
              </span>
              <ChevronDown
                className={`w-4 h-4 opacity-80 transition-transform ${infoOpen ? 'rotate-180' : ''}`}
                aria-hidden="true"
              />
            </button>

            {infoOpen && (
              <div className="px-4 pb-4 space-y-3 text-xs">
                <p className="text-emerald-100/85">
                  {queueEta.activeQueueCount}{' '}
                  {queueEta.activeQueueCount === 1 ? t('orderSingular') : t('ordersPlural')}{' '}
                  {t('currentlyPreppingSuffix')}
                </p>

                {store.announcement && (
                  <div className="rounded-xl bg-amber-400/15 border border-amber-300/30 px-3.5 py-2.5 text-amber-100 font-medium">
                    {store.announcement}
                  </div>
                )}

                <div>
                  <div className="inline-flex items-center gap-1.5 font-bold uppercase tracking-wider text-[10px] text-emerald-100/75 mb-1.5">
                    <Clock className="w-3 h-3 text-amber-300" aria-hidden="true" />
                    {t('weeklyScheduleTitle')}
                  </div>
                  {(() => {
                    const schedule = resolveStoreWeeklySchedule(store);
                    const todayKey = DAYS_SUN_TO_SAT[new Date().getDay()];
                    return (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                        {DAYS_SUN_TO_SAT.map((day) => {
                          const entry = schedule[day];
                          const isToday = day === todayKey;
                          return (
                            <div
                              key={day}
                              className={`flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-[11px] ${
                                isToday
                                  ? 'bg-amber-400/20 border border-amber-300/40 text-white font-bold'
                                  : 'bg-white/5 text-emerald-50/90'
                              }`}
                            >
                              <span className="font-bold">{translateWeekday(language, day)}</span>
                              <span className="font-mono tabular-nums">
                                {formatDayHoursLabel(entry, language)}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    );
                  })()}
                </div>

                <div>
                  <div className="inline-flex items-center gap-1.5 font-bold uppercase tracking-wider text-[10px] text-emerald-100/75 mb-1">
                    <MapPin className="w-3 h-3 text-amber-300" aria-hidden="true" />
                    {t('pickupSpotsTitle')}
                  </div>
                  <ul className="space-y-1 text-emerald-50 font-medium">
                    {resolveStorePickupLocations(store).map((loc) => (
                      <li key={loc} className="flex flex-wrap items-center gap-2">
                        <span>• {loc}</span>
                        <a
                          href={buildGoogleMapsSearchUrl(loc, store.campus)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white/15 hover:bg-white/25 text-[10px] font-bold text-amber-200 transition-colors"
                        >
                          {t('viewOnGoogleMaps')}
                          <ExternalLink className="w-2.5 h-2.5" aria-hidden="true" />
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="flex items-center justify-between pt-1 text-emerald-100/90">
                  <span>{t('basePrepLabel')}</span>
                  <span className="font-bold font-mono tabular-nums">
                    {store.base_prep_time_minutes} {t('minsFull')} · {t('zeroFeeSuffix')}
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Menu grid */}
      <section className="mt-8">
        <h2 className="font-display text-xl font-extrabold text-slate-900 dark:text-white mb-4">
          {t('selfPickupMenuTitle')} ({storeProducts.length})
        </h2>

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
                    <span className="text-slate-400 mx-1.5" aria-hidden="true">·</span>
                    <span className="text-slate-500 dark:text-slate-400 font-mono">
                      +{product.prep_time_minutes}{t('minsShort')}
                    </span>
                  </div>

                  {storeStatus !== 'open' ? (
                    <span
                      className={`px-3 py-1.5 rounded-xl text-xs font-semibold ${
                        storeStatus === 'paused'
                          ? 'bg-amber-100 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300'
                          : 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {storeStatus === 'paused' ? t('statusBreakShort') : t('statusClosedShort')}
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
                    <Button size="sm" onClick={() => onSetCartQty(product.id, 1)}>
                      <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                      {t('addToBag')}
                    </Button>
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

      {/* Reviews wall */}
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

      {/* Sticky bag bar (single cart entry point) */}
      {summary.total_items > 0 && (
        <div className="fixed bottom-16 md:bottom-5 inset-x-4 z-30 flex justify-center pointer-events-none">
          <div className="pointer-events-auto w-full max-w-2xl bg-slate-950 text-white rounded-3xl p-3.5 sm:px-5 shadow-2xl border border-emerald-500/40 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={onOpenCartDrawer}
              className="flex items-center gap-3 text-left min-w-0"
            >
              <div className="w-10 h-10 rounded-2xl grad-brand flex items-center justify-center font-mono font-extrabold text-sm shrink-0 tabular-nums">
                {summary.total_items}
              </div>
              <div className="min-w-0">
                <div className="text-xs text-emerald-300 font-semibold flex items-center gap-1 truncate">
                  <Sparkles className="w-3 h-3 shrink-0" aria-hidden="true" />
                  <span>
                    {t('queuePrefix')} #{queueEta.queueNumber} · {t('estShort')}{' '}
                    {queueEta.readyAtFormatted} (~{queueEta.totalWaitMinutes} {t('minsFull')})
                  </span>
                </div>
                <div className="text-sm font-bold font-mono tabular-nums truncate">
                  {formatRM(summary.total_price)} · {t('zeroDeliveryFeeShort')}
                </div>
              </div>
            </button>

            <Button variant="accent" size="lg" onClick={onOpenCheckout} className="shrink-0">
              {t('checkoutBtn')}
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
