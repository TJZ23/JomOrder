import {
  Camera,
  CheckCircle2,
  ChevronDown,
  Clock,
  ExternalLink,
  History,
  MapPin,
  MessageCircle,
  Package,
  Pencil,
  Receipt,
  Search,
  ShieldCheck,
  Star,
  XCircle,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { getTranslation, translateEstimatedPickup, translateOrderStatus } from '../data/i18n';
import type { Language, Order, OrderStatus, Review, Store, UserProfile } from '../types/jomorder';
import {
  buildBuyerOrderWhatsAppMessage,
  buildGoogleMapsSearchUrl,
  buildWhatsAppUrl,
  formatOrderTimestamp,
  formatRM,
  lookupOrdersByOrderOrPhone,
} from '../utils/commerce';
import { Button, Card } from './ui';

interface MyOrdersViewProps {
  myOrders: Order[];
  allOrders: Order[];
  stores: Store[];
  reviews: Review[];
  currentUser: UserProfile | null;
  language: Language;
  onExploreMarketplace: () => void;
  onOpenReceipt: (order: Order) => void;
  onOpenReview: (order: Order, prefillPhoto?: boolean) => void;
  onOpenReviewEdit: (order: Order) => void;
  onConfirmBuyerReceipt: (orderId: number) => void;
  onDeleteReview: (orderId: number) => void;
}

const PROGRESS_STEP_KEYS: OrderStatus[] = [
  'Pending Verification',
  'Preparing',
  'Ready for Pickup',
  'Completed',
];

function getStepIndex(status: OrderStatus): number {
  switch (status) {
    case 'Pending Verification':
      return 0;
    case 'Preparing':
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
  reviews,
  currentUser,
  language,
  onExploreMarketplace,
  onOpenReceipt,
  onOpenReview,
  onOpenReviewEdit,
  onConfirmBuyerReceipt,
  onDeleteReview,
}: MyOrdersViewProps) {
  const [lookupQuery, setLookupQuery] = useState('');
  const [showHistory, setShowHistory] = useState(false);
  const [pendingConfirmOrderId, setPendingConfirmOrderId] = useState<number | null>(null);
  const [confirmCountdown, setConfirmCountdown] = useState<number>(0);
  const [expandedOrderIds, setExpandedOrderIds] = useState<number[]>([]);

  const t = (key: Parameters<typeof getTranslation>[1]) => getTranslation(language, key);

  // 5-second auto-reset countdown for Two-Step Double Confirmation protection
  useEffect(() => {
    if (pendingConfirmOrderId === null) return;
    if (confirmCountdown <= 0) {
      setPendingConfirmOrderId(null);
      return;
    }
    const timer = window.setTimeout(() => {
      setConfirmCountdown((c) => c - 1);
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [pendingConfirmOrderId, confirmCountdown]);

  const handleTwoStepConfirmClick = (orderId: number) => {
    if (pendingConfirmOrderId === orderId) {
      setPendingConfirmOrderId(null);
      setConfirmCountdown(0);
      onConfirmBuyerReceipt(orderId);
      return;
    }
    setPendingConfirmOrderId(orderId);
    setConfirmCountdown(5);
  };

  const toggleExpanded = (orderId: number) => {
    setExpandedOrderIds((prev) =>
      prev.includes(orderId) ? prev.filter((id) => id !== orderId) : [...prev, orderId]
    );
  };

  const lookupResults = useMemo(() => {
    if (!lookupQuery.trim()) return [];
    return lookupOrdersByOrderOrPhone(allOrders, lookupQuery);
  }, [allOrders, lookupQuery]);

  const displayedOrders = lookupQuery.trim() ? lookupResults : myOrders;

  // Split into active passes and completed history (history hidden by default)
  const isHistoryOrder = (order: Order) =>
    order.status === 'Completed' || order.status === 'Rejected';
  const activeOrders = useMemo(
    () => displayedOrders.filter((o) => !isHistoryOrder(o)),
    [displayedOrders]
  );
  const historyOrders = useMemo(
    () => displayedOrders.filter((o) => isHistoryOrder(o)),
    [displayedOrders]
  );

  const storeById = useMemo(() => new Map(stores.map((s) => [s.id, s])), [stores]);
  const reviewByOrderId = useMemo(
    () => new Map(reviews.map((r) => [r.order_id, r])),
    [reviews]
  );

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-8 pb-24 md:pb-16 space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
            {t('myOrdersTitle')}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            {t('myOrdersSubtitle')}
          </p>
        </div>

        {/* Order # / Phone lookup */}
        <div className="w-full md:w-80">
          <label htmlFor="pass-lookup-input" className="sr-only">
            {t('trackPinPlaceholder')}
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
              placeholder={t('trackPinPlaceholder')}
              className="w-full pl-10 pr-4 py-2.5 text-sm bg-white dark:bg-slate-900 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 rounded-2xl focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>
        </div>
      </div>

      {displayedOrders.length === 0 ? (
        <Card className="p-10 text-center space-y-3">
          <Package className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto" aria-hidden="true" />
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            {lookupQuery.trim() ? t('noMatchingPassTitle') : t('noActivePassTitle')}
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            {lookupQuery.trim() ? t('noMatchingPassDesc') : t('noActivePassDesc')}
          </p>
          <Button onClick={lookupQuery.trim() ? () => setLookupQuery('') : onExploreMarketplace}>
            {lookupQuery.trim() ? t('clearSearchBtn') : t('exploreLiveDrops')}
          </Button>
        </Card>
      ) : (
        <div className="space-y-4">
          {activeOrders.map((order) => {
            const store = storeById.get(order.store_id);
            const activeStep = getStepIndex(order.status);
            const isRejected = order.status === 'Rejected';
            const isReadyForPickup = order.status === 'Ready for Pickup';
            const isConfirmArmed = pendingConfirmOrderId === order.id;
            const isExpanded = expandedOrderIds.includes(order.id);
            const postedReview = order.has_review ? reviewByOrderId.get(order.id) ?? null : null;
            const canReview = order.status === 'Completed' && !order.has_review;

            return (
              <article
                key={order.id}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl overflow-hidden shadow-xs"
              >
                {/* Digital pass header — tap to expand details */}
                <button
                  type="button"
                  onClick={() => toggleExpanded(order.id)}
                  aria-expanded={isExpanded}
                  className="w-full bg-gradient-to-r from-slate-950 via-emerald-950 to-slate-900 text-white px-5 py-4 flex flex-wrap items-center justify-between gap-4 text-left hover:from-slate-900 hover:via-emerald-900 transition-colors"
                >
                  <div className="flex items-center gap-4 min-w-0">
                    <div className="px-3.5 py-1.5 rounded-2xl bg-amber-400 text-slate-950 text-center shrink-0">
                      <div className="text-[10px] font-extrabold uppercase tracking-wider">
                        {t('pickupPinLabel')}
                      </div>
                      <div className="font-mono text-xl font-extrabold leading-none mt-0.5 tabular-nums">
                        #{order.id}
                      </div>
                    </div>
                    <div className="min-w-0">
                      <h2 className="font-display text-lg font-extrabold text-white leading-snug">
                        {order.store_name}
                      </h2>
                      <div className="text-xs text-slate-300 flex flex-wrap items-center gap-x-2.5 gap-y-1 mt-1">
                        <span className="inline-flex items-center gap-1 text-amber-300 font-semibold">
                          <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          {t('queuePrefix')} #{order.queue_number}
                        </span>
                        <span className="inline-flex items-center gap-1 text-emerald-300 font-semibold">
                          {translateEstimatedPickup(language, order.estimated_pickup_time)}
                        </span>
                        <span className="inline-flex items-center gap-1 text-slate-400">
                          {t('orderPlacedAtLabel')} {formatOrderTimestamp(order.created_at)}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 shrink-0">
                    <div className="text-right">
                      <div className="font-mono text-lg font-extrabold text-amber-300 tabular-nums">
                        {formatRM(order.total_price)}
                      </div>
                      <div className="text-[11px] text-slate-300">
                        {order.items.reduce((sum, item) => sum + item.qty, 0)}{' '}
                        {t('itemsCountLabel')}
                      </div>
                    </div>
                    <ChevronDown
                      className={`w-4 h-4 text-slate-400 transition-transform ${isExpanded ? 'rotate-180' : ''}`}
                      aria-hidden="true"
                    />
                  </div>
                </button>

                {/* Compact single-row progress */}
                {!isRejected && (
                  <div className="px-5 pt-4">
                    <div className="flex items-center" role="img" aria-label={translateOrderStatus(language, order.status)}>
                      {PROGRESS_STEP_KEYS.map((stepStatus, index) => {
                        const reached = index <= activeStep;
                        return (
                          <div key={stepStatus} className="flex-1 flex items-center last:flex-none">
                            <div
                              className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                                reached ? 'grad-brand' : 'bg-slate-200 dark:bg-slate-700'
                              }`}
                            />
                            {index < PROGRESS_STEP_KEYS.length - 1 && (
                              <div
                                className={`flex-1 h-0.5 mx-1 ${
                                  index < activeStep
                                    ? 'bg-emerald-500'
                                    : 'bg-slate-200 dark:bg-slate-700'
                                }`}
                              />
                            )}
                          </div>
                        );
                      })}
                    </div>
                    <div className="flex justify-between mt-1.5">
                      {PROGRESS_STEP_KEYS.map((stepStatus, index) => (
                        <span
                          key={stepStatus}
                          className={`text-[10px] font-bold flex-1 last:text-right first:text-left text-center first:flex-none last:flex-none ${
                            index <= activeStep
                              ? 'text-emerald-700 dark:text-emerald-300'
                              : 'text-slate-400 dark:text-slate-500'
                          }`}
                        >
                          {translateOrderStatus(language, stepStatus)}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Rejected banner */}
                {isRejected && (
                  <div className="mx-5 mt-4 p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-xs font-semibold flex items-center gap-2">
                    <XCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" aria-hidden="true" />
                    {t('orderRejectedBanner')}
                  </div>
                )}

                {/* Primary CTA: two-step pickup confirm — the main action, always visible */}
                {isReadyForPickup && (
                  <div className="mx-5 mt-4 p-4 rounded-2xl bg-amber-50 dark:bg-amber-500/10 border-2 border-amber-300 dark:border-amber-500/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="text-xs text-amber-950 dark:text-amber-200">
                      <div className="font-extrabold flex flex-wrap items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>{t('readyAtPrefix')} {order.pickup_spot}</span>
                        <a
                          href={buildGoogleMapsSearchUrl(
                            order.pickup_spot,
                            stores.find((s) => s.id === order.store_id)?.campus
                          )}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-200/70 dark:bg-amber-500/25 hover:bg-amber-300/80 text-[10px] font-bold text-amber-950 dark:text-amber-200 transition-colors"
                        >
                          {t('viewOnGoogleMaps')}
                          <ExternalLink className="w-2.5 h-2.5" aria-hidden="true" />
                        </a>
                      </div>
                      <div>{t('doubleTapWarning')}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleTwoStepConfirmClick(order.id)}
                      className={`px-6 py-3 rounded-2xl text-sm font-extrabold transition-all whitespace-nowrap shrink-0 flex items-center gap-2 ${
                        isConfirmArmed
                          ? 'bg-amber-400 hover:bg-amber-300 text-slate-950 ring-2 ring-amber-500/60'
                          : 'grad-brand text-white shadow-md hover:-translate-y-0.5 hover:shadow-lg'
                      }`}
                    >
                      <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                      {isConfirmArmed
                        ? `${t('markReceivedStep2')} (${confirmCountdown}s)`
                        : t('markReceivedStep1')}
                    </button>
                  </div>
                )}

                {/* Always-visible quick actions row (review/edit appear only after receipt) */}
                {(canReview || postedReview) && (
                  <div className="mx-5 mt-4 mb-4 flex flex-wrap items-center justify-end gap-2">
                    {canReview ? (
                      <>
                        <button
                          type="button"
                          onClick={() => onOpenReview(order, true)}
                          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-500/20 border border-amber-300 dark:border-amber-500/40 hover:bg-amber-100 hover:-translate-y-0.5 rounded-xl transition-all duration-200"
                        >
                          <Camera className="w-3.5 h-3.5" aria-hidden="true" />
                          {t('actionPhotoBtn')}
                        </button>
                        <Button variant="accent" size="sm" onClick={() => onOpenReview(order)}>
                          <Star className="w-3.5 h-3.5" aria-hidden="true" />
                          {t('actionReviewBtn')}
                        </Button>
                      </>
                    ) : postedReview ? (
                      <>
                        <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-amber-50 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-500/30 text-xs font-semibold">
                          <Star className="w-3.5 h-3.5 fill-amber-400" aria-hidden="true" />
                          {postedReview.rating}/5
                        </span>
                        <button
                          type="button"
                          onClick={() => onOpenReviewEdit(order)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 hover:-translate-y-0.5 transition-all duration-200"
                        >
                          <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                          {t('reviewEditBtn')}
                        </button>
                      </>
                    ) : null}
                  </div>
                )}

                {/* Expanded details */}
                {isExpanded && (
                  <div className="p-5 space-y-4">
                    {order.status === 'Completed' && (
                      <div className="p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 flex items-center gap-2 text-xs font-bold text-emerald-900 dark:text-emerald-200">
                        <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
                        <span>
                          {order.completed_by === 'buyer'
                            ? t('completedByBuyerBadge')
                            : t('completedBySellerBadge')}
                        </span>
                      </div>
                    )}

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-2xl p-4">
                      <div className="space-y-1.5">
                        <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                          {t('itemsClaimedLabel')}
                        </div>
                        {order.items.map((item, idx) => (
                          <div key={`${item.product_id}-${idx}`} className="text-xs">
                            <span className="font-bold text-slate-900 dark:text-white">
                              {item.qty}x {item.name}
                            </span>{' '}
                            <span className="font-mono text-slate-500 dark:text-slate-400">
                              ({formatRM(item.price * item.qty)})
                            </span>
                            {item.custom_note && (
                              <p className="text-[11px] text-amber-800 dark:text-amber-300 italic">
                                {t('notePrefix')} {item.custom_note}
                              </p>
                            )}
                          </div>
                        ))}
                      </div>

                      <div className="space-y-1.5 text-xs">
                        <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                          {t('selfPickupLocationLabel')}
                        </div>
                        <div className="font-semibold text-slate-900 dark:text-white flex flex-wrap items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
                          <span>{order.pickup_spot}</span>
                          <a
                            href={buildGoogleMapsSearchUrl(
                              order.pickup_spot,
                              stores.find((s) => s.id === order.store_id)?.campus
                            )}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/30 hover:bg-emerald-100 text-[10px] font-bold text-emerald-700 dark:text-emerald-300 transition-colors"
                          >
                            {t('viewOnGoogleMaps')}
                            <ExternalLink className="w-2.5 h-2.5" aria-hidden="true" />
                          </a>
                        </div>
                        <div className="text-slate-600 dark:text-slate-300">
                          {t('buyerPrefix')} {order.buyer_name} (+{order.buyer_phone})
                        </div>
                        {order.ai_scan_result && (
                          <div className="text-emerald-700 dark:text-emerald-400 font-semibold">
                            {t('aiVerifiedRefPrefix')} {order.ai_scan_result.reference_no} (
                            {order.ai_scan_result.confidence_score}%)
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Secondary actions (review actions live in the always-visible row above) */}
                    <div className="flex flex-wrap items-center justify-start gap-2">
                      <button
                        type="button"
                        onClick={() => onOpenReceipt(order)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl"
                      >
                        <Receipt className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                        {t('viewReceiptBtn')}
                      </button>

                      {store && (
                        <a
                          href={buildWhatsAppUrl(
                            store.seller_phone,
                            buildBuyerOrderWhatsAppMessage(order)
                          )}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-emerald-800 dark:text-emerald-200 bg-emerald-50 dark:bg-emerald-950/70 hover:bg-emerald-100 border border-emerald-200 dark:border-emerald-800 rounded-xl"
                        >
                          <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                          {t('whatsappVendorBtn')}
                        </a>
                      )}
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* Order history — hidden by default, toggle to look back */}
      {historyOrders.length > 0 && (
        <section className="space-y-3">
          <button
            type="button"
            onClick={() => setShowHistory((prev) => !prev)}
            aria-expanded={showHistory}
            className="w-full flex items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-left group hover:border-emerald-300 transition-all"
          >
            <span className="flex items-center gap-2.5 text-sm font-bold text-slate-700 dark:text-slate-200 group-hover:text-emerald-700 dark:group-hover:text-emerald-300 transition-colors">
              <History className="w-4 h-4 text-slate-400" aria-hidden="true" />
              {t('orderHistoryTitle')}
              <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-[11px] font-bold text-slate-500 dark:text-slate-400 tabular-nums">
                {historyOrders.length}
              </span>
            </span>
            <ChevronDown
              className={`w-4 h-4 text-slate-400 transition-transform ${showHistory ? 'rotate-180' : ''}`}
              aria-hidden="true"
            />
          </button>

          {showHistory && (
            <div className="space-y-3 slide-left-enter">
              {historyOrders.map((order) => {
                const isRejected = order.status === 'Rejected';
                const postedReview = order.has_review
                  ? reviewByOrderId.get(order.id) ?? null
                  : null;
                return (
                  <article
                    key={order.id}
                    className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="font-mono text-sm font-extrabold text-slate-400 tabular-nums shrink-0">
                        #{order.id}
                      </span>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-slate-700 dark:text-slate-200 truncate">
                          {order.store_name}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {formatOrderTimestamp(order.created_at)} ·{' '}
                          {isRejected
                            ? t('orderRejectedBanner')
                            : order.completed_by === 'buyer'
                              ? t('completedByBuyerBadge')
                              : t('completedBySellerBadge')}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {postedReview && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-50 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-500/30 text-[11px] font-semibold">
                          <Star className="w-3 h-3 fill-amber-400" aria-hidden="true" />
                          {postedReview.rating}/5
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => toggleExpanded(order.id)}
                        className="px-2.5 py-1.5 rounded-xl text-[11px] font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                      >
                        {expandedOrderIds.includes(order.id)
                          ? t('campusStripToggleHide')
                          : t('campusStripToggleShow')}
                      </button>
                    </div>

                    {expandedOrderIds.includes(order.id) && (
                      <div className="w-full grid grid-cols-1 md:grid-cols-2 gap-3 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl p-3.5 slide-left-enter">
                        <div className="space-y-1">
                          {order.items.map((item, idx) => (
                            <div key={`${item.product_id}-${idx}`} className="text-xs">
                              <span className="font-bold text-slate-900 dark:text-white">
                                {item.qty}x {item.name}
                              </span>{' '}
                              <span className="font-mono text-slate-500 dark:text-slate-400">
                                ({formatRM(item.price * item.qty)})
                              </span>
                            </div>
                          ))}
                        </div>
                        <div className="space-y-1 text-xs text-slate-600 dark:text-slate-300">
                          <div className="flex flex-wrap items-center gap-1.5 font-semibold">
                            <MapPin className="w-3.5 h-3.5 text-emerald-600 shrink-0" aria-hidden="true" />
                            <span>{order.pickup_spot}</span>
                            <a
                              href={buildGoogleMapsSearchUrl(
                                order.pickup_spot,
                                stores.find((s) => s.id === order.store_id)?.campus
                              )}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 dark:text-emerald-400 hover:underline"
                            >
                              {t('viewOnGoogleMaps')}
                              <ExternalLink className="w-2.5 h-2.5" aria-hidden="true" />
                            </a>
                          </div>
                          <div className="font-mono font-bold text-slate-900 dark:text-white tabular-nums">
                            {formatRM(order.total_price)}
                          </div>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => onOpenReceipt(order)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
                            >
                              <Receipt className="w-3 h-3 text-emerald-600" aria-hidden="true" />
                              {t('viewReceiptBtn')}
                            </button>
                            {postedReview && (
                              <button
                                type="button"
                                onClick={() => onOpenReviewEdit(order)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700"
                              >
                                <Pencil className="w-3 h-3" aria-hidden="true" />
                                {t('reviewEditBtn')}
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
