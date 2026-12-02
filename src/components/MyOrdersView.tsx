import {
  Award,
  Camera,
  CheckCircle2,
  Clock,
  MapPin,
  MessageCircle,
  Package,
  Receipt,
  Search,
  ShieldCheck,
  Star,
  Ticket,
  XCircle,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { getTranslation, translateEstimatedPickup, translateOrderStatus } from '../data/i18n';
import type { Language, Order, OrderStatus, Store, UserProfile } from '../types/jomorder';
import {
  buildBuyerOrderWhatsAppMessage,
  buildWhatsAppUrl,
  formatOrderTimestamp,
  formatRM,
  lookupOrdersByPinOrPhone,
  resolveUserDisplayedBadge,
} from '../utils/commerce';
import { BadgeChip } from './BadgeChip';

interface MyOrdersViewProps {
  myOrders: Order[];
  allOrders: Order[];
  stores: Store[];
  currentUser: UserProfile | null;
  language: Language;
  onExploreMarketplace: () => void;
  onOpenReceipt: (order: Order) => void;
  onOpenReview: (order: Order) => void;
  onConfirmBuyerReceipt: (orderId: number) => void;
  onOpenBadgeModal: (tab?: 'buyer' | 'seller') => void;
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
  currentUser,
  language,
  onExploreMarketplace,
  onOpenReceipt,
  onOpenReview,
  onConfirmBuyerReceipt,
  onOpenBadgeModal,
}: MyOrdersViewProps) {
  const [lookupQuery, setLookupQuery] = useState('');
  const [pendingConfirmOrderId, setPendingConfirmOrderId] = useState<number | null>(null);
  const [confirmCountdown, setConfirmCountdown] = useState<number>(0);

  const t = (key: Parameters<typeof getTranslation>[1]) => getTranslation(language, key);
  const userBadge = resolveUserDisplayedBadge(currentUser, stores, allOrders);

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
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/70 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-xs font-bold">
              <Ticket className="w-3.5 h-3.5" aria-hidden="true" />
              {t('digitalPassBadge')}
            </span>
            {currentUser && userBadge && <BadgeChip badge={userBadge} language={language} />}
            <button
              type="button"
              onClick={() => onOpenBadgeModal('buyer')}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-50 dark:bg-amber-500/15 border border-amber-200 dark:border-amber-500/30 text-amber-900 dark:text-amber-300 text-[11px] font-bold hover:bg-amber-100 transition-colors"
            >
              <Award className="w-3 h-3" aria-hidden="true" />
              {t('badgesBtnLabel')}
            </button>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
            {t('myOrdersTitle')}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            {t('myOrdersSubtitle')}
          </p>
        </div>

        {/* Instant PIN / Phone Lookup */}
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
              className="w-full pl-10 pr-4 py-2.5 text-sm bg-white dark:bg-slate-900 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>
          {!lookupQuery.trim() && (
            <div className="flex flex-wrap items-center gap-1.5 mt-2">
              <span className="text-[11px] text-slate-400 font-medium">{t('quickLookupLabel')}</span>
              {['4821', '7392', '8823', '3190'].map((pin) => (
                <button
                  key={pin}
                  type="button"
                  onClick={() => setLookupQuery(pin)}
                  className="px-2 py-0.5 text-[11px] font-mono font-bold bg-slate-100 dark:bg-slate-800 hover:bg-emerald-50 dark:hover:bg-emerald-950 text-slate-700 dark:text-slate-300 rounded-md"
                >
                  #{pin}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {displayedOrders.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-10 text-center space-y-3">
          <Package className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto" aria-hidden="true" />
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            {lookupQuery.trim() ? t('noMatchingPassTitle') : t('noActivePassTitle')}
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            {lookupQuery.trim() ? t('noMatchingPassDesc') : t('noActivePassDesc')}
          </p>
          <button
            type="button"
            onClick={lookupQuery.trim() ? () => setLookupQuery('') : onExploreMarketplace}
            className="mt-2 px-5 py-2.5 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl"
          >
            {lookupQuery.trim() ? t('clearSearchBtn') : t('exploreLiveDrops')}
          </button>
        </div>
      ) : (
        <div className="space-y-5">
          {displayedOrders.map((order) => {
            const store = storeById.get(order.store_id);
            const activeStep = getStepIndex(order.status);
            const isRejected = order.status === 'Rejected';
            const isReadyForPickup = order.status === 'Ready for Pickup';
            const isConfirmArmed = pendingConfirmOrderId === order.id;
            const canReview =
              (order.status === 'Ready for Pickup' || order.status === 'Completed') &&
              !order.has_review;

            return (
              <article
                key={order.id}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl overflow-hidden shadow-xs"
              >
                {/* Digital Pass Ticket Header */}
                <div className="bg-gradient-to-r from-slate-950 via-emerald-950 to-slate-900 text-white px-6 py-4 flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <div className="px-4 py-2 rounded-2xl bg-amber-400 text-slate-950 text-center shrink-0">
                      <div className="text-[10px] font-extrabold uppercase tracking-wider">
                        {t('pickupPinLabel')}
                      </div>
                      <div className="font-mono text-2xl font-extrabold leading-none mt-0.5 tabular-nums">
                        #{order.pickup_pin}
                      </div>
                    </div>
                    <div>
                      <div className="text-xs text-emerald-300 font-semibold">
                        {t('orderLabel')} #{order.id} · {t('queuePrefix')} #{order.queue_number} ·{' '}
                        {formatOrderTimestamp(order.created_at)}
                      </div>
                      <h2 className="font-display text-lg font-extrabold text-white">
                        {order.store_name}
                      </h2>
                      <div className="text-xs text-slate-300 flex items-center gap-1.5 mt-0.5">
                        <Clock className="w-3.5 h-3.5 text-amber-300 shrink-0" aria-hidden="true" />
                        <span>
                          {t('estPickupLabel')}: {translateEstimatedPickup(language, order.estimated_pickup_time)}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="text-right">
                    <div className="text-xs text-slate-300">{t('totalPaidLabel')}</div>
                    <div className="font-mono text-xl font-extrabold text-amber-300 tabular-nums">
                      {formatRM(order.total_price)}
                    </div>
                  </div>
                </div>

                <div className="p-6 space-y-5">
                  {/* 4-Step Dynamic Progress Bar */}
                  {isRejected ? (
                    <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-xs font-semibold flex items-center gap-2">
                      <XCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" aria-hidden="true" />
                      {t('orderRejectedBanner')}
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                      {PROGRESS_STEP_KEYS.map((stepStatus, index) => {
                        const reached = index <= activeStep;
                        const current = index === activeStep;
                        return (
                          <div
                            key={stepStatus}
                            className={`p-3 rounded-2xl border transition-all ${
                              current
                                ? 'bg-emerald-50 dark:bg-emerald-950/70 border-emerald-400 dark:border-emerald-500 text-emerald-900 dark:text-emerald-200 shadow-xs'
                                : reached
                                  ? 'bg-emerald-600/10 dark:bg-emerald-900/30 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300'
                                  : 'bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700 text-slate-400 dark:text-slate-500'
                            }`}
                          >
                            <div className="flex items-center justify-between text-[11px] font-bold mb-1">
                              <span>
                                {t('stepLabel')} {index + 1}
                              </span>
                              {reached && (
                                <CheckCircle2
                                  className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400"
                                  aria-hidden="true"
                                />
                              )}
                            </div>
                            <div className="text-xs font-bold leading-snug">
                              {translateOrderStatus(language, stepStatus)}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Explicit Completion Audit Badge */}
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

                  {/* Two-Step Double Confirmation Action for Ready for Pickup */}
                  {isReadyForPickup && (
                    <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="text-xs text-amber-950 dark:text-amber-200">
                        <div className="font-extrabold">
                          {t('readyAtPrefix')} {order.pickup_spot}
                        </div>
                        <div>{t('doubleTapWarning')}</div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleTwoStepConfirmClick(order.id)}
                        className={`px-4 py-2.5 rounded-xl text-xs font-extrabold transition-all whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                          isConfirmArmed
                            ? 'bg-amber-400 hover:bg-amber-300 text-slate-950 ring-2 ring-amber-500/60'
                            : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                        }`}
                      >
                        <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                        {isConfirmArmed
                          ? `${t('markReceivedStep2')} (${confirmCountdown}s)`
                          : t('markReceivedStep1')}
                      </button>
                    </div>
                  )}

                  {/* Details & Items */}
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
                      <div className="font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
                        {order.pickup_spot}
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

                  {/* Actions */}
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <div className="flex flex-wrap items-center gap-2">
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

                    <div>
                      {canReview ? (
                        <button
                          type="button"
                          onClick={() => onOpenReview(order)}
                          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-slate-950 bg-amber-400 hover:bg-amber-300 rounded-xl transition-all active:scale-95"
                        >
                          <Camera className="w-3.5 h-3.5" aria-hidden="true" />
                          {t('leaveFeedbackBtn')}
                        </button>
                      ) : order.has_review ? (
                        <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-amber-50 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-500/30 text-xs font-semibold">
                          <Star className="w-3.5 h-3.5 fill-amber-400" aria-hidden="true" />
                          {t('reviewPostedLabel')}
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
