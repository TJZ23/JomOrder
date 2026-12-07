import { X } from 'lucide-react';
import { useEffect } from 'react';
import { getTranslation } from '../data/i18n';
import type { Language, Order } from '../types/jomorder';
import { formatRM } from '../utils/commerce';

interface ReceiptLightboxModalProps {
  order: Order | null;
  language: Language;
  onClose: () => void;
}

export function ReceiptLightboxModal({
  order,
  language,
  onClose,
}: ReceiptLightboxModalProps) {
  const t = (key: Parameters<typeof getTranslation>[1]) => getTranslation(language, key);

  useEffect(() => {
    if (!order) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [order, onClose]);

  if (!order) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`${t('paymentProofTitle')} · ${t('orderLabel')} #${order.id}`}
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl max-w-2xl w-full max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between sticky top-0 bg-white dark:bg-slate-900 z-10">
          <div>
            <h2 className="font-display text-base font-extrabold text-slate-900 dark:text-white">
              {t('paymentProofTitle')} · {t('orderLabel')} #{order.id}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {order.buyer_name} · {t('receiptExpectedLabel')}{' '}
              <strong className="font-mono text-slate-900 dark:text-white">
                {formatRM(order.total_price)}
              </strong>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label={t('closeBtn')}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
          <div className="rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 min-h-48 flex items-center justify-center">
            {order.payment_proof_url ? (
              <img
                src={order.payment_proof_url}
                alt={`${t('paymentProofTitle')} #${order.id}`}
                className="w-full max-h-[400px] object-contain mx-auto bg-white"
              />
            ) : (
              <p className="p-5 text-sm text-slate-500 dark:text-slate-400">
                {t('receiptMissing')}
              </p>
            )}
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            {t('receiptManualReviewDesc')}
          </p>
        </div>
      </div>
    </div>
  );
}
