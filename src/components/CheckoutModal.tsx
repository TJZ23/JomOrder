import {
  AlertCircle,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  MapPin,
  QrCode,
  Receipt,
  Sparkles,
  Ticket,
  Truck,
  Upload,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { generateSampleReceiptDataUrl } from '../data/svgAssets';
import type {
  CartMap,
  CartNotesMap,
  FulfillmentType,
  Order,
  Product,
  Store,
  UserProfile,
} from '../types/jomorder';
import {
  computeCartSummary,
  extractBankAccountNumber,
  formatRM,
  normalizeMalaysianPhone,
} from '../utils/commerce';

interface CheckoutModalProps {
  isOpen: boolean;
  store: Store;
  products: Product[];
  cart: CartMap;
  cartNotes: CartNotesMap;
  currentUser: UserProfile | null;
  onClose: () => void;
  onPlaceOrder: (params: {
    store: Store;
    buyerName: string;
    buyerPhone: string;
    fulfillmentType: FulfillmentType;
    fulfillmentDetail: string;
    batchSlot: string;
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
  cart,
  cartNotes,
  currentUser,
  onClose,
  onPlaceOrder,
  onViewOrders,
  onNotify,
}: CheckoutModalProps) {
  const [buyerName, setBuyerName] = useState(currentUser?.full_name ?? '');
  const [buyerPhone, setBuyerPhone] = useState(currentUser?.phone ?? '');
  const [fulfillmentType, setFulfillmentType] = useState<FulfillmentType>('Self-Pickup');
  const [selectedPickupLocation, setSelectedPickupLocation] = useState(
    store.pickup_locations[0] ?? 'Campus Pickup Counter'
  );
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [selectedBatchSlot, setSelectedBatchSlot] = useState(
    store.drop_batches[0] ?? 'Flexible Meetup'
  );
  const [paymentProofUrl, setPaymentProofUrl] = useState('');
  const [error, setError] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setBuyerName(currentUser?.full_name ?? '');
    setBuyerPhone(currentUser?.phone ?? '');
    setSelectedPickupLocation(store.pickup_locations[0] ?? 'Campus Pickup Counter');
    setSelectedBatchSlot(store.drop_batches[0] ?? 'Flexible Meetup');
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

  const summary = computeCartSummary(
    products,
    cart,
    fulfillmentType,
    store.delivery_fee,
    cartNotes,
    store.free_delivery_threshold
  );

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

  const handleUseSampleReceipt = () => {
    const refNo = `DN${String(Date.now()).slice(-8)}`;
    setPaymentProofUrl(
      generateSampleReceiptDataUrl(formatRM(summary.total_price), refNo, store.store_name)
    );
    setError('');
    onNotify('Sample DuitNow receipt attached for instant verification!', 'info');
  };

  const handleSaveQr = () => {
    const link = document.createElement('a');
    link.href = store.duitnow_qr_url;
    link.download = `${store.slug}-duitnow-qr.svg`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    onNotify('DuitNow QR saved to your device!', 'success');
  };

  const handleCopyText = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Fallback accepted
    }
    onNotify(`Copied ${label}: ${text}`, 'success');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!buyerName.trim()) {
      setError('Please enter your name for pickup verification.');
      return;
    }
    const cleanPhone = normalizeMalaysianPhone(buyerPhone);
    if (cleanPhone.length < 10) {
      setError('Please enter a valid Malaysian WhatsApp number (e.g. 01122334455).');
      return;
    }
    const detail =
      fulfillmentType === 'Self-Pickup' ? selectedPickupLocation : deliveryAddress.trim();
    if (!detail) {
      setError('Please provide your hostel block & room number for dorm delivery.');
      return;
    }
    if (summary.items.length === 0) {
      setError('Your drop bag is empty.');
      return;
    }
    if (!paymentProofUrl) {
      setError('Please upload your DuitNow receipt or tap "Use Sample Receipt" to continue.');
      return;
    }

    const newOrder = onPlaceOrder({
      store,
      buyerName,
      buyerPhone,
      fulfillmentType,
      fulfillmentDetail: detail,
      batchSlot: selectedBatchSlot,
      items: summary.items,
      paymentProofUrl,
    });
    setConfirmedOrder(newOrder);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="15-Second DuitNow QR Checkout"
      onClick={handleClose}
    >
      <div
        className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-3xl w-full max-h-[92vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Sticky Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-white shrink-0">
          <div>
            <h2 className="font-display text-lg font-extrabold text-slate-900">
              {confirmedOrder
                ? 'Order Confirmed — Digital Collection Pass Ready'
                : '15-Second DuitNow QR Checkout'}
            </h2>
            <p className="text-xs text-slate-500">
              {store.store_name} · Zero middleman fees
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
            aria-label="Close checkout modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        {confirmedOrder ? (
          <div className="p-6 sm:p-8 overflow-y-auto space-y-6 text-center">
            <div className="w-16 h-16 rounded-2xl bg-emerald-100 text-emerald-700 mx-auto flex items-center justify-center">
              <CheckCircle2 className="w-9 h-9" aria-hidden="true" />
            </div>

            <div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-100 text-amber-900 text-xs font-bold mb-2">
                <Ticket className="w-3.5 h-3.5" aria-hidden="true" />
                Order #{confirmedOrder.id} Placed!
              </span>
              <h3 className="font-display text-2xl font-extrabold text-slate-900">
                Show this 4-Digit Collection PIN at Pickup
              </h3>
              <div className="mt-4 inline-block px-8 py-4 rounded-3xl bg-slate-950 text-amber-300 font-mono text-4xl font-extrabold tracking-[0.2em] shadow-lg">
                #{confirmedOrder.pickup_pin}
              </div>
            </div>

            <div className="max-w-md mx-auto bg-slate-50 border border-slate-200 rounded-2xl p-4 text-left text-xs space-y-2">
              <div className="flex justify-between">
                <span className="text-slate-500">Fulfillment</span>
                <span className="font-semibold text-slate-900">
                  {confirmedOrder.fulfillment_type} · {confirmedOrder.fulfillment_detail}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Batch Slot</span>
                <span className="font-semibold text-slate-900">{confirmedOrder.batch_slot}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Total Paid</span>
                <span className="font-bold font-mono text-emerald-700">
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
                View Digital Collection Pass
              </button>
              <button
                type="button"
                onClick={handleClose}
                className="px-5 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-semibold rounded-xl"
              >
                Continue Exploring
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-col flex-1 overflow-hidden">
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {error && (
                <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" aria-hidden="true" />
                  <span>{error}</span>
                </div>
              )}

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Left Column: Buyer & Fulfillment */}
                <div className="lg:col-span-7 space-y-5">
                  {/* Guest / Student Info */}
                  <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600">
                        1. Buyer Contact (Instant Guest OK)
                      </h3>
                      {!currentUser && (
                        <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[10px] font-bold">
                          Guest Express
                        </span>
                      )}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label
                          htmlFor="checkout-name"
                          className="block text-xs font-semibold text-slate-700 mb-1"
                        >
                          Your Name
                        </label>
                        <input
                          id="checkout-name"
                          type="text"
                          value={buyerName}
                          onChange={(e) => setBuyerName(e.target.value)}
                          placeholder="e.g., Ali Ahmad"
                          className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="checkout-phone"
                          className="block text-xs font-semibold text-slate-700 mb-1"
                        >
                          WhatsApp Phone
                        </label>
                        <input
                          id="checkout-phone"
                          type="tel"
                          value={buyerPhone}
                          onChange={(e) => setBuyerPhone(e.target.value)}
                          placeholder="01122334455"
                          className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Fulfillment Toggle & Batch Slot */}
                  <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-4">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600">
                      2. Pickup or Dorm Delivery &amp; Batch Slot
                    </h3>

                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => setFulfillmentType('Self-Pickup')}
                        className={`p-3 rounded-xl border text-left transition-all ${
                          fulfillmentType === 'Self-Pickup'
                            ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                            : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        <div className="flex items-center gap-1.5 text-xs font-bold">
                          <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                          Self-Pickup
                        </div>
                        <div
                          className={`text-[11px] mt-0.5 ${
                            fulfillmentType === 'Self-Pickup' ? 'text-emerald-100' : 'text-slate-500'
                          }`}
                        >
                          Free campus meetup
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => setFulfillmentType('Dorm Delivery')}
                        className={`p-3 rounded-xl border text-left transition-all ${
                          fulfillmentType === 'Dorm Delivery'
                            ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                            : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        <div className="flex items-center gap-1.5 text-xs font-bold">
                          <Truck className="w-3.5 h-3.5" aria-hidden="true" />
                          Dorm Delivery
                        </div>
                        <div
                          className={`text-[11px] mt-0.5 ${
                            fulfillmentType === 'Dorm Delivery' ? 'text-emerald-100' : 'text-slate-500'
                          }`}
                        >
                          {summary.free_delivery_unlocked
                            ? 'FREE Unlocked!'
                            : `+${formatRM(store.delivery_fee)}`}
                        </div>
                      </button>
                    </div>

                    {fulfillmentType === 'Self-Pickup' ? (
                      <div>
                        <label
                          htmlFor="checkout-pickup-loc"
                          className="block text-xs font-semibold text-slate-700 mb-1"
                        >
                          Pickup Point
                        </label>
                        <select
                          id="checkout-pickup-loc"
                          value={selectedPickupLocation}
                          onChange={(e) => setSelectedPickupLocation(e.target.value)}
                          className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600"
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
                        <label
                          htmlFor="checkout-dorm-address"
                          className="block text-xs font-semibold text-slate-700 mb-1"
                        >
                          Hostel Block &amp; Room Number
                        </label>
                        <input
                          id="checkout-dorm-address"
                          type="text"
                          value={deliveryAddress}
                          onChange={(e) => setDeliveryAddress(e.target.value)}
                          placeholder="e.g., 7th College Block C, Room 308"
                          className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600"
                        />
                      </div>
                    )}

                    <div>
                      <label
                        htmlFor="checkout-batch-slot"
                        className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 mb-1"
                      >
                        <Clock className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                        Select Drop Batch Window
                      </label>
                      <select
                        id="checkout-batch-slot"
                        value={selectedBatchSlot}
                        onChange={(e) => setSelectedBatchSlot(e.target.value)}
                        className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600"
                      >
                        {store.drop_batches.map((slot) => (
                          <option key={slot} value={slot}>
                            {slot}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Order Items Summary */}
                  <div className="border border-slate-200 rounded-2xl p-4 space-y-2.5">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Bag Summary
                    </h3>
                    <div className="space-y-1.5">
                      {summary.items.map((item) => (
                        <div key={item.product_id} className="flex justify-between text-xs">
                          <div>
                            <span className="font-semibold text-slate-900">
                              {item.qty}x {item.name}
                            </span>
                            {item.custom_note && (
                              <p className="text-[11px] text-amber-800 italic">
                                Note: {item.custom_note}
                              </p>
                            )}
                          </div>
                          <span className="font-mono font-semibold text-slate-800 tabular-nums">
                            {formatRM(item.price * item.qty)}
                          </span>
                        </div>
                      ))}
                    </div>
                    <div className="pt-2 border-t border-slate-100 space-y-1 text-xs">
                      <div className="flex justify-between text-slate-600">
                        <span>Subtotal</span>
                        <span className="font-mono">{formatRM(summary.subtotal)}</span>
                      </div>
                      <div className="flex justify-between text-slate-600">
                        <span>Delivery Fee</span>
                        <span className="font-mono">
                          {summary.delivery_fee === 0 ? 'FREE' : formatRM(summary.delivery_fee)}
                        </span>
                      </div>
                      <div className="flex justify-between text-sm font-extrabold text-slate-900 pt-1">
                        <span>Total Payable</span>
                        <span className="font-mono text-emerald-700">
                          {formatRM(summary.total_price)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Right Column: DuitNow QR & Receipt Upload */}
                <div className="lg:col-span-5 space-y-4">
                  <div className="rounded-3xl border-2 border-rose-500 bg-gradient-to-b from-rose-50/70 to-white p-4 text-center space-y-3">
                    <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-600 text-white text-[11px] font-extrabold">
                      <QrCode className="w-3.5 h-3.5" aria-hidden="true" />
                      3. Scan or Tap DuitNow QR
                    </div>

                    <div className="bg-white rounded-2xl p-2 border border-rose-100 inline-block shadow-xs">
                      <img
                        src={store.duitnow_qr_url}
                        alt={`DuitNow QR for ${store.store_name}`}
                        className="w-40 h-44 object-contain mx-auto"
                      />
                    </div>

                    <div className="text-xs text-slate-700 font-medium">{store.bank_details}</div>

                    {/* 3 Mobile-Realism Shortcuts */}
                    <div className="grid grid-cols-1 gap-2 pt-1">
                      <button
                        type="button"
                        onClick={handleSaveQr}
                        className="w-full py-2 px-3 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-800 flex items-center justify-center gap-1.5"
                      >
                        <Download className="w-3.5 h-3.5 text-rose-600" aria-hidden="true" />
                        Save QR to Gallery
                      </button>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            handleCopyText(summary.total_price.toFixed(2), 'Exact RM Total')
                          }
                          className="py-2 px-2.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-[11px] font-semibold text-slate-800 flex items-center justify-center gap-1"
                        >
                          <Copy className="w-3 h-3 text-emerald-600" aria-hidden="true" />
                          Copy Exact RM Total
                        </button>
                        <button
                          type="button"
                          onClick={() => handleCopyText(bankAccountNumber, 'Account Number')}
                          className="py-2 px-2.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-[11px] font-semibold text-slate-800 flex items-center justify-center gap-1"
                        >
                          <Copy className="w-3 h-3 text-emerald-600" aria-hidden="true" />
                          Copy Account No.
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Receipt Upload */}
                  <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                        <Receipt className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                        4. Upload Payment Proof
                      </span>
                      {paymentProofUrl && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700">
                          <Check className="w-3.5 h-3.5" aria-hidden="true" />
                          Attached
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <label className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-200 hover:bg-slate-100 rounded-xl cursor-pointer">
                        <Upload className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                        Upload Screenshot
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleReceiptUpload}
                          className="sr-only"
                        />
                      </label>
                      <button
                        type="button"
                        onClick={handleUseSampleReceipt}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-bold text-amber-900 bg-amber-100 hover:bg-amber-200 rounded-xl transition-colors whitespace-nowrap"
                      >
                        <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                        Use Sample Receipt
                      </button>
                    </div>

                    {paymentProofUrl && (
                      <div className="p-2 bg-white rounded-xl border border-emerald-200 flex items-center gap-3">
                        <img
                          src={paymentProofUrl}
                          alt="Uploaded DuitNow receipt proof"
                          className="w-12 h-14 object-cover rounded-lg border border-slate-200"
                        />
                        <div className="text-[11px] text-slate-600 flex-1">
                          <div className="font-bold text-emerald-700">Receipt Ready</div>
                          <div>AI Scanner will match {formatRM(summary.total_price)}</div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Sticky Footer */}
            <div className="px-6 py-4 border-t border-slate-200 bg-white flex flex-wrap items-center justify-between gap-3 shrink-0">
              <div>
                <div className="text-[11px] text-slate-500">Total Amount</div>
                <div className="text-lg font-extrabold font-mono text-slate-900 tabular-nums">
                  {formatRM(summary.total_price)}
                </div>
              </div>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleClose}
                  className="px-4 py-2.5 text-xs font-semibold text-slate-600 hover:text-slate-900"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-3 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold rounded-xl transition-all active:scale-95 shadow-sm"
                >
                  Submit Order &amp; Get Collection PIN
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
