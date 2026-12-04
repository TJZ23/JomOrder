import {
  AlertCircle,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  CreditCard,
  Download,
  Landmark,
  Loader2,
  MapPin,
  QrCode,
  Receipt,
  Sparkles,
  Ticket,
  Upload,
  Wallet,
  X,
  Zap,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { getTranslation, translateEstimatedPickup } from '../data/i18n';
import { generateSampleReceiptDataUrl } from '../data/svgAssets';
import type {
  CartMap,
  CartNotesMap,
  Language,
  Order,
  Product,
  Store,
  UserProfile,
} from '../types/jomorder';
import {
  computeCartSummary,
  computeDynamicQueueEta,
  extractBankAccountNumber,
  formatRM,
  normalizeMalaysianPhone,
  resolveStorePickupLocations,
} from '../utils/commerce';

interface CheckoutModalProps {
  isOpen: boolean;
  store: Store;
  products: Product[];
  orders: Order[];
  cart: CartMap;
  cartNotes: CartNotesMap;
  currentUser: UserProfile | null;
  language: Language;
  onClose: () => void;
  onPlaceOrder: (params: {
    store: Store;
    buyerName: string;
    buyerPhone: string;
    pickupSpot: string;
    items: ReturnType<typeof computeCartSummary>['items'];
    paymentProofUrl: string;
  }) => Order;
  onViewOrders: () => void;
  onNotify: (text: string, type?: 'success' | 'info' | 'warning') => void;
}

export function CheckoutModal({
  isOpen,
  store,
  products,
  orders,
  cart,
  cartNotes,
  currentUser,
  language,
  onClose,
  onPlaceOrder,
  onViewOrders,
  onNotify,
}: CheckoutModalProps) {
  const t = (key: Parameters<typeof getTranslation>[1]) => getTranslation(language, key);

  const campusPickupLocations = resolveStorePickupLocations(store);

  const [buyerName, setBuyerName] = useState(currentUser?.full_name ?? '');
  const [buyerPhone, setBuyerPhone] = useState(currentUser?.phone ?? '');
  const [selectedPickupSpot, setSelectedPickupSpot] = useState(
    campusPickupLocations[0] ?? 'Campus Pickup Booth'
  );
  const [paymentProofUrl, setPaymentProofUrl] = useState('');
  const [error, setError] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);

  // Payment method: 'ewallet' (phone+PIN / scan-to-confirm), 'card', 'bank'
  const [paymentMethod, setPaymentMethod] = useState<'ewallet' | 'card' | 'bank'>('ewallet');
  const [ewalletName, setEwalletName] = useState('touchngo');
  const [ewalletPhone, setEwalletPhone] = useState('');
  const [ewalletPin, setEwalletPin] = useState('');
  const [ewalletAuthed, setEwalletAuthed] = useState(false);
  const [ewalletPaying, setEwalletPaying] = useState(false);

  const EWALLETS = [
    { id: 'touchngo', label: 'Touch \'n Go eWallet' },
    { id: 'grabpay', label: 'GrabPay' },
    { id: 'boost', label: 'Boost' },
    { id: 'shopeepay', label: 'ShopeePay' },
    { id: 'maz2u', label: 'MAE / Maybank2u' },
  ] as const;

  useEffect(() => {
    if (!isOpen) return;
    const spots = resolveStorePickupLocations(store);
    setBuyerName(currentUser?.full_name ?? '');
    setBuyerPhone(currentUser?.phone ?? '');
    setSelectedPickupSpot(spots[0] ?? 'Campus Pickup Booth');
    setError('');
  }, [isOpen, currentUser, store]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setConfirmedOrder(null);
        onClose();
      }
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

  const bankAccountNumber = extractBankAccountNumber(store.bank_details);

  const handleClose = () => {
    setConfirmedOrder(null);
    setPaymentProofUrl('');
    setError('');
    onClose();
  };

  const handleReceiptUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPaymentProofUrl(reader.result);
        setError('');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleUseDemoReceipt = () => {
    const refNo = `DN${String(Date.now()).slice(-8)}`;
    setPaymentProofUrl(
      generateSampleReceiptDataUrl(formatRM(summary.total_price), refNo, store.store_name)
    );
    setError('');
    onNotify(t('toastDemoReceiptAttached'), 'info');
  };

  // E-wallet: link the wallet via phone + PIN (simulated), then the exact amount
  // is deducted on payment — no receipt screenshot needed.
  const handleEwalletLink = () => {
    const cleanPhone = normalizeMalaysianPhone(ewalletPhone);
    if (cleanPhone.length < 10) {
      setError(t('errValidPhone'));
      return;
    }
    if (!/^\d{6}$/.test(ewalletPin)) {
      setError(t('errEwalletPin'));
      return;
    }
    setEwalletAuthed(true);
    setError('');
    onNotify(t('toastEwalletLinked'), 'success');
  };

  const handleEwalletPay = () => {
    if (!ewalletAuthed) return;
    setEwalletPaying(true);
    // Simulated instant transfer of the exact amount
    window.setTimeout(() => {
      const refNo = `EW${String(Date.now()).slice(-8)}`;
      setPaymentProofUrl(
        generateSampleReceiptDataUrl(formatRM(summary.total_price), refNo, store.store_name)
      );
      setEwalletPaying(false);
      onNotify(t('toastEwalletPaid'), 'success');
    }, 900);
  };

  const handleSaveQr = () => {
    const link = document.createElement('a');
    link.href = store.duitnow_qr_url;
    link.download = `${store.slug}-duitnow-qr.svg`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    onNotify(t('toastQrSaved'), 'success');
  };

  const handleCopyText = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Clipboard fallback
    }
    onNotify(`${t('toastCopiedPrefix')} ${label}: ${text}`, 'success');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!buyerName.trim()) {
      setError(t('errEnterName'));
      return;
    }
    const cleanPhone = normalizeMalaysianPhone(buyerPhone);
    if (cleanPhone.length < 10) {
      setError(t('errValidPhone'));
      return;
    }
    if (!selectedPickupSpot.trim()) {
      setError(t('errSelectSpot'));
      return;
    }
    if (summary.items.length === 0) {
      setError(t('errEmptyBag'));
      return;
    }
    if (!paymentProofUrl) {
      setError(t('errNeedReceipt'));
      return;
    }

    const newOrder = onPlaceOrder({
      store,
      buyerName,
      buyerPhone,
      pickupSpot: selectedPickupSpot,
      items: summary.items,
      paymentProofUrl,
    });
    setConfirmedOrder(newOrder);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-xs p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={t('checkoutTitle')}
      onClick={handleClose}
    >
      <div
        className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl max-w-3xl w-full max-h-[92vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Sticky Header */}
        <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-white dark:bg-slate-900 shrink-0">
          <div>
            <h2 className="font-display text-lg font-extrabold text-slate-900 dark:text-white">
              {confirmedOrder ? t('checkoutConfirmedTitle') : t('checkoutTitle')}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {store.store_name} · {store.campus} · {t('checkoutZeroMarkupSub')}
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="p-2 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label={t('closeBtn')}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        {confirmedOrder ? (
          <div className="p-6 sm:p-8 overflow-y-auto space-y-6 text-center">
            <div className="w-16 h-16 rounded-2xl bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 mx-auto flex items-center justify-center">
              <CheckCircle2 className="w-9 h-9" aria-hidden="true" />
            </div>

            <div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-100 dark:bg-amber-500/20 text-amber-900 dark:text-amber-300 text-xs font-bold mb-2">
                <Ticket className="w-3.5 h-3.5" aria-hidden="true" />
                {t('queuePrefix')} #{confirmedOrder.queue_number} · {confirmedOrder.store_name}
              </span>
              <h3 className="font-display text-2xl font-extrabold text-slate-900 dark:text-white">
                {t('showPinPrompt')}
              </h3>
              <div className="mt-4 inline-block px-8 py-4 rounded-3xl bg-slate-950 text-amber-300 font-mono text-4xl font-extrabold tracking-[0.15em] shadow-lg">
                #{confirmedOrder.id}
              </div>
            </div>

            <div className="max-w-md mx-auto bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-4 text-left text-xs space-y-2">
              <div className="flex justify-between gap-2">
                <span className="text-slate-500 dark:text-slate-400">{t('pickupSpotText')}</span>
                <span className="font-semibold text-slate-900 dark:text-white text-right">
                  {confirmedOrder.pickup_spot}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500 dark:text-slate-400">{t('estPickupLabel')}</span>
                <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                  {translateEstimatedPickup(language, confirmedOrder.estimated_pickup_time)}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500 dark:text-slate-400">{t('totalPaidZeroFee')}</span>
                <span className="font-bold font-mono text-emerald-700 dark:text-emerald-400">
                  {formatRM(confirmedOrder.total_price)}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  handleClose();
                  onViewOrders();
                }}
                className="px-6 py-3 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold rounded-xl transition-all active:scale-95"
              >
                {t('trackInOrdersBtn')}
              </button>
              <button
                type="button"
                onClick={handleClose}
                className="px-5 py-3 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-sm font-semibold rounded-xl"
              >
                {t('backToMenuBtn')}
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-col flex-1 overflow-hidden">
            <div className="flex-1 overflow-y-auto p-6 space-y-5">
              {/* Prominent Dynamic Queue ETA Banner */}
              <div className="bg-emerald-950 text-white rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border border-emerald-700">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-emerald-600 flex items-center justify-center shrink-0">
                    <Clock className="w-5 h-5 text-amber-300" aria-hidden="true" />
                  </div>
                  <div>
                    <div className="text-xs text-emerald-300 font-bold uppercase tracking-wider">
                      {t('estPickupLabel')}
                    </div>
                    <div className="font-display text-base font-extrabold text-white">
                      {translateEstimatedPickup(language, eta.estimatedPickupString)}
                    </div>
                  </div>
                </div>
                <div className="px-3 py-1.5 rounded-xl bg-amber-400 text-slate-950 text-xs font-extrabold whitespace-nowrap">
                  {t('queuePrefix')} #{eta.queueNumber} — {eta.activeQueueCount}{' '}
                  {eta.activeQueueCount === 1 ? t('orderSingular') : t('ordersPlural')}{' '}
                  {t('preppingShort')}
                </div>
              </div>

              {error && (
                <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-xs">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600 dark:text-rose-400" aria-hidden="true" />
                  <span>{error}</span>
                </div>
              )}

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Left Column: Buyer & Self-Pickup Spot */}
                <div className="lg:col-span-7 space-y-4">
                  <div className="bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-2xl p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                        {t('step1BuyerContact')}
                      </h3>
                      {!currentUser && (
                        <span className="px-2 py-0.5 rounded-lg bg-amber-100 dark:bg-amber-500/20 text-amber-900 dark:text-amber-300 text-[10px] font-bold">
                          {t('guestExpressTag')}
                        </span>
                      )}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label
                          htmlFor="checkout-name"
                          className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                        >
                          {t('buyerNameLabel')}
                        </label>
                        <input
                          id="checkout-name"
                          type="text"
                          value={buyerName}
                          onChange={(e) => setBuyerName(e.target.value)}
                          placeholder={t('buyerNamePlaceholder')}
                          className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-900 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="checkout-phone"
                          className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                        >
                          {t('buyerPhoneLabel')}
                        </label>
                        <input
                          id="checkout-phone"
                          type="tel"
                          value={buyerPhone}
                          onChange={(e) => setBuyerPhone(e.target.value)}
                          placeholder="01122334455"
                          className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-900 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Self-Pickup info: spot is assigned by the seller's pickup queue */}
                  <div className="bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-2xl p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                        {t('selfPickupLocationLabel')} ({t('zeroPickupSuffix')})
                      </h3>
                      <span className="px-2 py-0.5 rounded-lg bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 text-[10px] font-bold">
                        {store.campus}
                      </span>
                    </div>

                    <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 px-3.5 py-2.5 text-xs font-semibold text-emerald-900 dark:text-emerald-200 flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
                      <span>
                        {selectedPickupSpot}
                        <span className="block text-[10px] font-medium text-emerald-700 dark:text-emerald-300/80 mt-0.5">
                          {t('pickupSpotSellerAssignedNote')}
                        </span>
                      </span>
                    </div>
                  </div>

                  {/* Bag Summary */}
                  <div className="border border-slate-200 dark:border-slate-700 rounded-2xl p-4 space-y-2.5">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      {t('selfPickupSummaryTitle')}
                    </h3>
                    <div className="space-y-1.5">
                      {summary.items.map((item) => (
                        <div key={item.product_id} className="flex justify-between text-xs">
                          <div>
                            <span className="font-semibold text-slate-900 dark:text-white">
                              {item.qty}x {item.name}
                            </span>
                            {item.custom_note && (
                              <p className="text-[11px] text-amber-700 dark:text-amber-300 italic">
                                {t('notePrefix')} {item.custom_note}
                              </p>
                            )}
                          </div>
                          <span className="font-mono font-semibold text-slate-800 dark:text-slate-200 tabular-nums">
                            {formatRM(item.price * item.qty)}
                          </span>
                        </div>
                      ))}
                    </div>
                    <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-1 text-xs">
                      <div className="flex justify-between text-slate-600 dark:text-slate-400">
                        <span>{t('platformFeeLabel')}</span>
                        <span className="font-mono text-emerald-700 dark:text-emerald-400 font-bold">
                          RM 0.00
                        </span>
                      </div>
                      <div className="flex justify-between text-sm font-extrabold text-slate-900 dark:text-white pt-1">
                        <span>{t('totalPayableLabel')}</span>
                        <span className="font-mono text-emerald-700 dark:text-emerald-400 tabular-nums">
                          {formatRM(summary.total_price)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Right Column: DuitNow QR & Receipt Upload */}
                <div className="lg:col-span-5 space-y-4">
                  <div className="rounded-3xl border-2 border-rose-500 bg-gradient-to-b from-rose-50/80 dark:from-rose-950/40 to-white dark:to-slate-900 p-4 flex flex-col items-center text-center gap-3">
                    <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-600 text-white text-[11px] font-extrabold">
                      <QrCode className="w-3.5 h-3.5" aria-hidden="true" />
                      {t('duitnowQrStep')}
                    </div>

                    <div className="bg-white rounded-2xl p-2 border border-rose-100 shadow-xs">
                      <img
                        src={store.duitnow_qr_url}
                        alt={`DuitNow QR for ${store.store_name}`}
                        className="w-36 h-40 object-contain mx-auto"
                      />
                    </div>

                    <div className="text-xs text-slate-700 dark:text-slate-200 font-medium">
                      {store.bank_details}
                    </div>

                    <div className="grid grid-cols-1 gap-2 pt-1 w-full">
                      <button
                        type="button"
                        onClick={handleSaveQr}
                        className="w-full py-2 px-3 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-100 flex items-center justify-center gap-1.5"
                      >
                        <Download className="w-3.5 h-3.5 text-rose-600" aria-hidden="true" />
                        {t('saveQrBtn')}
                      </button>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            handleCopyText(summary.total_price.toFixed(2), t('exactRmLabel'))
                          }
                          className="flex-1 min-w-[130px] py-2 px-2.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 text-[11px] font-semibold text-slate-800 dark:text-slate-100 flex items-center justify-center gap-1 whitespace-nowrap"
                        >
                          <Copy className="w-3 h-3 text-emerald-600 shrink-0" aria-hidden="true" />
                          <span>{t('copyAmountBtn')}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleCopyText(bankAccountNumber, t('accountNumLabel'))}
                          className="flex-1 min-w-[130px] py-2 px-2.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 text-[11px] font-semibold text-slate-800 dark:text-slate-100 flex items-center justify-center gap-1 whitespace-nowrap"
                        >
                          <Copy className="w-3 h-3 text-emerald-600 shrink-0" aria-hidden="true" />
                          <span>{t('copyBankBtn')}</span>
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Payment Method picker */}
                  <div className="bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-2xl p-4 space-y-3">
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
                      <Wallet className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                      {t('paymentMethodStep')}
                    </span>

                    <div className="flex flex-wrap gap-2">
                      {(
                        [
                          { id: 'ewallet', label: t('payEwalletLabel') },
                          { id: 'card', label: t('payCardLabel') },
                          { id: 'bank', label: t('payBankLabel') },
                        ] as const
                      ).map((m) => {
                        const active = paymentMethod === m.id;
                        return (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => {
                              setPaymentMethod(m.id);
                              setPaymentProofUrl('');
                            }}
                            className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
                              active
                                ? 'bg-emerald-600 text-white shadow-sm'
                                : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:border-emerald-400'
                            }`}
                          >
                            {m.label}
                          </button>
                        );
                      })}
                    </div>

                    {/* E-wallet flow: pick wallet → link phone+PIN → pay exact amount */}
                    {paymentMethod === 'ewallet' && !paymentProofUrl && (
                      <div className="space-y-2.5 slide-left-enter">
                        <div className="flex flex-wrap gap-1.5">
                          {EWALLETS.map((w) => {
                            const active = ewalletName === w.id;
                            return (
                              <button
                                key={w.id}
                                type="button"
                                onClick={() => {
                                  setEwalletName(w.id);
                                  setEwalletAuthed(false);
                                }}
                                className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition-all ${
                                  active
                                    ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-950'
                                    : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:border-emerald-400'
                                }`}
                              >
                                {w.label}
                              </button>
                            );
                          })}
                        </div>

                        {!ewalletAuthed ? (
                          <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-2 items-end">
                            <div className="space-y-1.5">
                              <label htmlFor="ewallet-phone" className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                                {t('ewalletPhoneLabel')}
                              </label>
                              <input
                                id="ewallet-phone"
                                type="tel"
                                value={ewalletPhone}
                                onChange={(e) => setEwalletPhone(e.target.value)}
                                placeholder="01122334455"
                                className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-900 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500"
                              />
                              <label htmlFor="ewallet-pin" className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                                {t('ewalletPinLabel')}
                              </label>
                              <input
                                id="ewallet-pin"
                                type="password"
                                inputMode="numeric"
                                maxLength={6}
                                value={ewalletPin}
                                onChange={(e) => setEwalletPin(e.target.value.replace(/\D/g, ''))}
                                placeholder="••••••"
                                className="w-full px-3 py-2 text-xs font-mono bg-white dark:bg-slate-900 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500"
                              />
                            </div>
                            <button
                              type="button"
                              onClick={handleEwalletLink}
                              className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-white dark:text-slate-950 text-white text-xs font-bold whitespace-nowrap"
                            >
                              {t('ewalletLinkBtn')}
                            </button>
                          </div>
                        ) : (
                          <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                            <div className="text-[11px] font-semibold text-emerald-900 dark:text-emerald-200">
                              <div className="font-extrabold flex items-center gap-1.5">
                                <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                                {EWALLETS.find((w) => w.id === ewalletName)?.label}
                              </div>
                              <div>
                                {t('ewalletScanNote')} {formatRM(summary.total_price)}
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={handleEwalletPay}
                              disabled={ewalletPaying}
                              className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-extrabold whitespace-nowrap flex items-center gap-2 transition-all active:scale-95"
                            >
                              {ewalletPaying ? (
                                <>
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                                  {t('ewalletPayingLabel')}
                                </>
                              ) : (
                                <>
                                  <Zap className="w-3.5 h-3.5" aria-hidden="true" />
                                  {t('ewalletPayBtn')} {formatRM(summary.total_price)}
                                </>
                              )}
                            </button>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Card flow */}
                    {paymentMethod === 'card' && !paymentProofUrl && (
                      <div className="rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-3 text-[11px] font-semibold text-slate-600 dark:text-slate-300 space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="flex items-center gap-1.5">
                            <CreditCard className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                            {t('payCardNote')}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-slate-800 dark:text-slate-100">{store.bank_details}</span>
                          <button
                            type="button"
                            onClick={() => handleCopyText(extractBankAccountNumber(store.bank_details), t('accountNumLabel'))}
                            className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[10px] font-bold hover:border-emerald-400 transition-colors whitespace-nowrap"
                          >
                            {t('copyBankBtn')}
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Bank transfer flow */}
                    {paymentMethod === 'bank' && !paymentProofUrl && (
                      <div className="rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-3 text-[11px] font-semibold text-slate-600 dark:text-slate-300 space-y-1.5">
                        <div className="flex items-center gap-1.5">
                          <Landmark className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                          {t('payBankNote')}
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-slate-800 dark:text-slate-100">{store.bank_details}</span>
                          <button
                            type="button"
                            onClick={() => handleCopyText(extractBankAccountNumber(store.bank_details), t('accountNumLabel'))}
                            className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[10px] font-bold hover:border-emerald-400 transition-colors whitespace-nowrap"
                          >
                            {t('copyBankBtn')}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Receipt Upload */}
                  {(paymentMethod !== 'ewallet' || !ewalletAuthed) && (
                  <div className="bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-2xl p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
                        <Receipt className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                        {t('paymentProofStep')}
                      </span>
                      {paymentProofUrl && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-400">
                          <Check className="w-3.5 h-3.5" aria-hidden="true" />
                          {t('attachedLabel')}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <label className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl cursor-pointer whitespace-nowrap">
                        <Upload className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                        {t('uploadReceiptBtn')}
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleReceiptUpload}
                          className="sr-only"
                        />
                      </label>
                      <button
                        type="button"
                        onClick={handleUseDemoReceipt}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-bold text-amber-900 bg-amber-200 hover:bg-amber-300 rounded-xl transition-colors whitespace-nowrap"
                      >
                        <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                        {t('useDemoReceiptBtn')}
                      </button>
                    </div>

                    {paymentProofUrl && (
                      <div className="p-2 bg-white dark:bg-slate-900 rounded-xl border border-emerald-200 dark:border-emerald-800 flex items-center gap-3">
                        <img
                          src={paymentProofUrl}
                          alt="DuitNow receipt"
                          className="w-12 h-14 object-cover rounded-lg border border-slate-200 dark:border-slate-700"
                        />
                        <div className="text-[11px] text-slate-600 dark:text-slate-300 flex-1">
                          <div className="font-bold text-emerald-700 dark:text-emerald-400">
                            {t('receiptReadyTitle')}
                          </div>
                          <div>
                            {t('aiOcrMatchNote')} {formatRM(summary.total_price)}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                  )}
                </div>
              </div>
            </div>

            {/* Sticky Footer */}
            <div className="px-6 py-4 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-wrap items-center justify-between gap-3 shrink-0">
              <div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  {t('totalPayableLabel')}
                </div>
                <div className="text-lg font-extrabold font-mono text-slate-900 dark:text-white tabular-nums">
                  {formatRM(summary.total_price)}
                </div>
              </div>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleClose}
                  className="px-4 py-2.5 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                >
                  {t('cancelBtn')}
                </button>
                <button
                  type="submit"
                  className="px-6 py-3 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold rounded-xl transition-all active:scale-95 shadow-sm whitespace-nowrap"
                >
                  {t('placeOrderBtn')}
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
