import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  FileCheck2,
  QrCode,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { generateSampleReceiptDataUrl } from '../data/svgAssets';
import type {
  CartMap,
  Order,
  PickupMethod,
  Product,
  Store,
  UserProfile,
} from '../types/jomorder';
import { computeCartSummary, formatRM } from '../utils/commerce';

interface CheckoutModalProps {
  isOpen: boolean;
  store: Store;
  products: Product[];
  cart: CartMap;
  currentUser: UserProfile | null;
  onClose: () => void;
  onSubmitOrder: (params: {
    store: Store;
    buyerName: string;
    buyerPhone: string;
    pickupMethod: PickupMethod;
    pickupDetail: string;
    items: ReturnType<typeof computeCartSummary>['items'];
    paymentProofUrl: string;
  }) => Order;
  onViewMyOrders: () => void;
}

export function CheckoutModal({
  isOpen,
  store,
  products,
  cart,
  currentUser,
  onClose,
  onSubmitOrder,
  onViewMyOrders,
}: CheckoutModalProps) {
  const [step, setStep] = useState<1 | 2 | 3 | 'confirmed'>(1);
  const [buyerName, setBuyerName] = useState(currentUser?.full_name ?? '');
  const [buyerPhone, setBuyerPhone] = useState(currentUser?.phone ?? '601');
  const [pickupMethod, setPickupMethod] = useState<PickupMethod>('Self-Pickup');
  const [pickupLocation, setPickupLocation] = useState(
    store.pickup_locations[0] ?? 'Campus Main Foyer'
  );
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [paymentProofUrl, setPaymentProofUrl] = useState('');
  const [error, setError] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);

  if (!isOpen) return null;

  const storeProducts = products.filter((p) => p.store_id === store.id);
  const summary = computeCartSummary(storeProducts, cart, pickupMethod, store.delivery_fee);
  const pickupDetail = pickupMethod === 'Self-Pickup' ? pickupLocation : deliveryAddress;

  const handleStep1Next = () => {
    setError('');
    if (!buyerName.trim()) {
      setError('Please enter your name.');
      return;
    }
    if (buyerPhone.replace(/\D/g, '').length < 9) {
      setError('Please enter a valid Malaysian WhatsApp phone number.');
      return;
    }
    if (pickupMethod === 'Delivery' && !deliveryAddress.trim()) {
      setError('Please enter your Room / Block / Delivery Address.');
      return;
    }
    if (summary.items.length === 0) {
      setError('Your cart is empty.');
      return;
    }
    setStep(2);
  };

  const handleProofUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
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
    const ref = `DN${Date.now().toString().slice(-8)}`;
    setPaymentProofUrl(
      generateSampleReceiptDataUrl(formatRM(summary.total_price), ref, store.store_name)
    );
    setError('');
  };

  const handleStep2Next = () => {
    setError('');
    if (!paymentProofUrl) {
      setError('Please upload your DuitNow payment screenshot or click "Use Demo Payment Receipt".');
      return;
    }
    setStep(3);
  };

  const handleFinalConfirm = () => {
    setError('');
    if (!paymentProofUrl || !buyerName.trim() || !pickupDetail.trim() || summary.items.length === 0) {
      setError('Missing required checkout details or payment proof.');
      return;
    }
    try {
      const order = onSubmitOrder({
        store,
        buyerName,
        buyerPhone,
        pickupMethod,
        pickupDetail,
        items: summary.items,
        paymentProofUrl,
      });
      setConfirmedOrder(order);
      setStep('confirmed');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit order.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-label="DuitNow Checkout"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-xl w-full max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 sticky top-0 bg-white z-10">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              {step === 'confirmed' ? 'Order Submitted!' : `Checkout · ${store.store_name}`}
            </h2>
            {step !== 'confirmed' && (
              <p className="text-xs text-slate-500">
                Step {step} of 3 ·{' '}
                {step === 1
                  ? 'Fulfillment & Contact Info'
                  : step === 2
                    ? 'DuitNow QR Payment & Proof Upload'
                    : 'Confirm & Submit Order'}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
            aria-label="Close checkout modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Step Progress Strip */}
        {step !== 'confirmed' && (
          <div className="px-6 pt-4">
            <div className="grid grid-cols-3 gap-2">
              {[1, 2, 3].map((s) => (
                <div
                  key={s}
                  className={`h-1.5 rounded-full transition-colors ${
                    step >= s ? 'bg-emerald-600' : 'bg-slate-200'
                  }`}
                />
              ))}
            </div>
          </div>
        )}

        <div className="p-6 space-y-5">
          {error && (
            <div
              className="flex items-start gap-2.5 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs"
              role="alert"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          {/* STEP 1 */}
          {step === 1 && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="checkout-name" className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Buyer Name
                  </label>
                  <input
                    id="checkout-name"
                    type="text"
                    value={buyerName}
                    onChange={(e) => setBuyerName(e.target.value)}
                    placeholder="e.g. Ali Ahmad"
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>
                <div>
                  <label htmlFor="checkout-phone" className="block text-xs font-semibold text-slate-700 mb-1.5">
                    WhatsApp Phone
                  </label>
                  <input
                    id="checkout-phone"
                    type="tel"
                    value={buyerPhone}
                    onChange={(e) => setBuyerPhone(e.target.value)}
                    placeholder="60112233445"
                    className="w-full px-3.5 py-2.5 text-sm font-mono bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>
              </div>

              <div>
                <span className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Fulfillment Method
                </span>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setPickupMethod('Self-Pickup')}
                    className={`p-3 rounded-xl border text-left transition-colors ${
                      pickupMethod === 'Self-Pickup'
                        ? 'border-emerald-600 bg-emerald-50 text-emerald-950'
                        : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <div className="text-xs font-bold">Self-Pickup</div>
                    <div className="text-[11px] text-slate-500 mt-0.5 tabular-nums">RM 0.00 fee</div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPickupMethod('Delivery')}
                    className={`p-3 rounded-xl border text-left transition-colors ${
                      pickupMethod === 'Delivery'
                        ? 'border-emerald-600 bg-emerald-50 text-emerald-950'
                        : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <div className="text-xs font-bold">Room / Campus Delivery</div>
                    <div className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                      + {formatRM(store.delivery_fee)} fee
                    </div>
                  </button>
                </div>
              </div>

              {pickupMethod === 'Self-Pickup' ? (
                <div>
                  <label htmlFor="pickup-loc" className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Select Pickup Location
                  </label>
                  <select
                    id="pickup-loc"
                    value={pickupLocation}
                    onChange={(e) => setPickupLocation(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  >
                    {store.pickup_locations.map((loc) => (
                      <option key={loc} value={loc}>
                        {loc}
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <div>
                  <label htmlFor="delivery-addr" className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Room / Block / Delivery Address
                  </label>
                  <input
                    id="delivery-addr"
                    type="text"
                    value={deliveryAddress}
                    onChange={(e) => setDeliveryAddress(e.target.value)}
                    placeholder="e.g. KK5 Block C, Room 214"
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>
              )}

              {/* Order Summary */}
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2.5">
                <h3 className="text-xs font-bold text-slate-800">Order Summary</h3>
                <div className="space-y-1.5 text-xs">
                  {summary.items.map((item) => (
                    <div key={item.product_id} className="flex items-center justify-between gap-2">
                      <span className="text-slate-700">
                        <span className="font-mono font-semibold">{item.qty}x</span> {item.name}
                      </span>
                      <span className="font-mono font-medium text-slate-900 tabular-nums shrink-0">
                        {formatRM(item.price * item.qty)}
                      </span>
                    </div>
                  ))}
                </div>
                <div className="pt-2.5 border-t border-slate-200 space-y-1 text-xs">
                  <div className="flex justify-between text-slate-600">
                    <span>Subtotal</span>
                    <span className="font-mono tabular-nums">{formatRM(summary.subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>Delivery Fee</span>
                    <span className="font-mono tabular-nums">{formatRM(summary.delivery_fee)}</span>
                  </div>
                  <div className="flex justify-between text-sm font-bold text-slate-900 pt-1">
                    <span>Final Total</span>
                    <span className="font-mono text-emerald-700 tabular-nums">
                      {formatRM(summary.total_price)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleStep1Next}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl transition-colors"
                >
                  Continue to DuitNow QR
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 2 */}
          {step === 2 && (
            <div className="space-y-5">
              {/* DuitNow QR Frame */}
              <div className="rounded-2xl border-2 border-rose-500 bg-rose-50/50 p-5">
                <div className="flex items-center justify-between gap-2 mb-3">
                  <div className="flex items-center gap-2 text-rose-700 font-bold text-sm">
                    <QrCode className="w-5 h-5" aria-hidden="true" />
                    Pay via DuitNow QR
                  </div>
                  <span className="font-mono text-base font-bold text-rose-700 tabular-nums">
                    {formatRM(summary.total_price)}
                  </span>
                </div>

                <div className="flex flex-col sm:flex-row items-center gap-5">
                  <div className="bg-white p-2 rounded-xl border border-rose-200 shadow-xs shrink-0">
                    <img
                      src={store.duitnow_qr_url}
                      alt={`DuitNow QR for ${store.store_name}`}
                      className="w-44 h-52 object-contain"
                    />
                  </div>

                  <ol className="text-xs text-slate-700 space-y-2.5 list-decimal list-inside">
                    <li>
                      Scan QR with <strong className="text-slate-900">TNG eWallet, MAE,</strong> or any Malaysian bank app.
                    </li>
                    <li>
                      Pay exact amount{' '}
                      <strong className="font-mono text-rose-700 tabular-nums">
                        {formatRM(summary.total_price)}
                      </strong>
                      .
                    </li>
                    <li>Upload your payment screenshot below to verify your order.</li>
                  </ol>
                </div>
              </div>

              {/* Upload Proof */}
              <div className="space-y-3">
                <span className="block text-xs font-semibold text-slate-700">
                  Upload Payment Screenshot
                </span>

                <div className="flex flex-wrap items-center gap-3">
                  <label className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 rounded-xl cursor-pointer transition-colors">
                    <Upload className="w-4 h-4 text-emerald-600" aria-hidden="true" />
                    Choose Screenshot File
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleProofUpload}
                      className="sr-only"
                    />
                  </label>

                  <button
                    type="button"
                    onClick={handleUseDemoReceipt}
                    className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 hover:bg-rose-100 rounded-xl transition-colors"
                  >
                    <Sparkles className="w-4 h-4" aria-hidden="true" />
                    Use Demo Payment Receipt
                  </button>
                </div>

                {paymentProofUrl && (
                  <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex items-center gap-4">
                    <img
                      src={paymentProofUrl}
                      alt="Uploaded DuitNow receipt preview"
                      className="w-20 h-24 object-contain rounded-lg bg-white border border-slate-200"
                    />
                    <div className="text-xs">
                      <div className="flex items-center gap-1.5 font-semibold text-emerald-700">
                        <FileCheck2 className="w-4 h-4" aria-hidden="true" />
                        Payment Receipt Attached
                      </div>
                      <p className="text-slate-500 mt-1">
                        Ready for seller verification in the next step.
                      </p>
                    </div>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900"
                >
                  <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                  Back
                </button>
                <button
                  type="button"
                  onClick={handleStep2Next}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl transition-colors"
                >
                  Review & Confirm
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 3 */}
          {step === 3 && (
            <div className="space-y-4">
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-500">Buyer</span>
                  <span className="font-semibold text-slate-900">
                    {buyerName} · <span className="font-mono">{buyerPhone}</span>
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Fulfillment</span>
                  <span className="font-semibold text-slate-900">
                    {pickupMethod} ({pickupDetail})
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Items</span>
                  <span className="font-semibold text-slate-900 tabular-nums">
                    {summary.total_items} items
                  </span>
                </div>
                <div className="flex justify-between pt-2 border-t border-slate-200 text-sm">
                  <span className="font-bold text-slate-900">Total Paid</span>
                  <span className="font-mono font-bold text-emerald-700 tabular-nums">
                    {formatRM(summary.total_price)}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-3 p-3 rounded-xl border border-slate-200 bg-white">
                <img
                  src={paymentProofUrl}
                  alt="Attached DuitNow payment receipt"
                  className="w-16 h-20 object-contain rounded-lg border border-slate-100 bg-slate-50"
                />
                <div className="text-xs text-slate-600">
                  <p className="font-semibold text-slate-900">DuitNow Receipt Ready</p>
                  <p className="mt-0.5">
                    Submitting will reserve your stock immediately and notify {store.seller_name} for verification.
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900"
                >
                  <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                  Back
                </button>
                <button
                  type="button"
                  onClick={handleFinalConfirm}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl transition-colors"
                >
                  <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                  Confirm & Submit Order
                </button>
              </div>
            </div>
          )}

          {/* CONFIRMED SCREEN */}
          {step === 'confirmed' && confirmedOrder && (
            <div className="py-4 text-center space-y-4">
              <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-8 h-8" aria-hidden="true" />
              </div>

              <div>
                <p className="text-xs font-mono font-semibold text-emerald-700">
                  Order #{confirmedOrder.id}
                </p>
                <h3 className="text-xl font-bold text-slate-900 mt-1">
                  Order Placed Successfully!
                </h3>
                <p className="text-sm text-slate-600 mt-2 max-w-md mx-auto">
                  Your DuitNow receipt has been sent to{' '}
                  <span className="font-semibold text-slate-900">{confirmedOrder.store_name}</span>.
                  Stock has been reserved while the seller verifies your payment.
                </p>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-xs text-left space-y-1.5 max-w-sm mx-auto">
                <div className="flex justify-between">
                  <span className="text-slate-500">Status</span>
                  <span className="font-semibold text-amber-700">{confirmedOrder.status}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Fulfillment</span>
                  <span className="font-medium text-slate-900">
                    {confirmedOrder.pickup_method} · {confirmedOrder.pickup_detail}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Amount Paid</span>
                  <span className="font-mono font-bold text-slate-900 tabular-nums">
                    {formatRM(confirmedOrder.total_price)}
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors"
                >
                  Continue Browsing
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onViewMyOrders();
                  }}
                  className="px-5 py-2.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl transition-colors"
                >
                  View My Orders
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
