import { X, ShieldCheck } from 'lucide-react';
import { formatRM } from '../utils/commerce';

interface ReceiptLightboxModalProps {
  isOpen: boolean;
  onClose: () => void;
  imageUrl: string;
  orderId?: number;
  buyerName?: string;
  totalPrice?: number;
}

export function ReceiptLightboxModal({
  isOpen,
  onClose,
  imageUrl,
  orderId,
  buyerName,
  totalPrice,
}: ReceiptLightboxModalProps) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-label="DuitNow Payment Receipt Inspector"
      onClick={onClose}
    >
      <div
        className="relative bg-white rounded-2xl max-w-lg w-full overflow-hidden border border-slate-200 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-5 h-5 text-rose-600" aria-hidden="true" />
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                {orderId ? `Payment Proof · Order #${orderId}` : 'DuitNow Payment Receipt'}
              </h3>
              {(buyerName || totalPrice !== undefined) && (
                <p className="text-xs text-slate-500 tabular-nums">
                  {buyerName ? `${buyerName} · ` : ''}
                  {totalPrice !== undefined ? `Expected ${formatRM(totalPrice)}` : ''}
                </p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
            aria-label="Close receipt lightbox"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="bg-slate-100 p-6 flex items-center justify-center max-h-[75vh] overflow-auto">
          <img
            src={imageUrl}
            alt={orderId ? `Payment receipt for Order #${orderId}` : 'Payment receipt'}
            referrerPolicy="no-referrer"
            className="max-h-[62vh] w-auto rounded-xl border border-slate-200 bg-white shadow-sm object-contain"
          />
        </div>

        <div className="px-5 py-3 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
          <span className="text-xs text-slate-500">
            Verify recipient name, reference ID, and exact RM amount.
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-100 transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
