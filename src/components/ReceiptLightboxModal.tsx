import { CheckCircle2, ShieldCheck, Sparkles, X, XCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import { getTranslation } from '../data/i18n';
import type { AIReceiptScanResult, Language, Order } from '../types/jomorder';
import { formatRM, generateAiReceiptReport } from '../utils/commerce';

interface ReceiptLightboxModalProps {
  order: Order | null;
  autoScanOnOpen?: boolean;
  language: Language;
  onClose: () => void;
  onSaveAiScan: (orderId: number, report: AIReceiptScanResult) => void;
  onAutoApproveOrder?: (orderId: number, report: AIReceiptScanResult) => void;
  onRejectOrder?: (orderId: number) => void;
}

export function ReceiptLightboxModal({
  order,
  autoScanOnOpen = false,
  language,
  onClose,
  onSaveAiScan,
  onAutoApproveOrder,
  onRejectOrder,
}: ReceiptLightboxModalProps) {
  const t = (key: Parameters<typeof getTranslation>[1]) => getTranslation(language, key);
  const [isScanning, setIsScanning] = useState(false);

  useEffect(() => {
    if (!order) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [order, onClose]);

  useEffect(() => {
    if (!order || !autoScanOnOpen || order.ai_scan_result) {
      setIsScanning(false);
      return;
    }

    setIsScanning(true);
    const timer = window.setTimeout(() => {
      const report = generateAiReceiptReport(order);
      onSaveAiScan(order.id, report);
      setIsScanning(false);
    }, 600);

    return () => window.clearTimeout(timer);
  }, [order, autoScanOnOpen, onSaveAiScan]);

  if (!order) return null;

  const handleRunScan = () => {
    if (isScanning) return;
    setIsScanning(true);
    window.setTimeout(() => {
      const report = generateAiReceiptReport(order);
      onSaveAiScan(order.id, report);
      setIsScanning(false);
    }, 600);
  };

  const scan = order.ai_scan_result;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`${t('receiptScannerTitle')} · ${t('orderLabel')} #${order.id}`}
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl max-w-2xl w-full max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between sticky top-0 bg-white dark:bg-slate-900 z-10">
          <div>
            <h2 className="font-display text-base font-extrabold text-slate-900 dark:text-white">
              {t('receiptScannerTitle')} · {t('orderLabel')} #{order.id}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {order.buyer_name} ({t('pickupPinLabel')} #{order.pickup_pin}) ·{' '}
              {t('receiptExpectedLabel')}{' '}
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
          {/* Receipt Image */}
          <div className="relative rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800">
            <img
              src={order.payment_proof_url}
              alt={`${t('receiptScannerTitle')} #${order.id}`}
              className="w-full max-h-[400px] object-contain mx-auto bg-white"
            />
            {isScanning && (
              <div
                className="absolute inset-0 bg-emerald-950/45 flex flex-col items-center justify-center p-4"
                aria-live="polite"
              >
                <div className="w-full h-1.5 bg-gradient-to-r from-transparent via-amber-400 to-transparent rounded-full shadow-[0_0_16px_rgba(251,191,36,0.9)]" />
                <span className="mt-4 px-3.5 py-1.5 rounded-full bg-slate-950/90 text-amber-300 text-xs font-bold flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                  {t('receiptScanningOverlay')}
                </span>
              </div>
            )}
          </div>

          {/* Scan Report & Actions */}
          <div className="space-y-4">
            {!scan && !isScanning && (
              <div className="bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-2xl p-4 space-y-3">
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {t('receiptIntroDesc')}
                </p>
                <button
                  type="button"
                  onClick={handleRunScan}
                  className="w-full py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 transition-all active:scale-95"
                >
                  <Sparkles className="w-4 h-4 text-amber-300" aria-hidden="true" />
                  {t('receiptAutoVerifyBtn')}
                </button>
              </div>
            )}

            {isScanning && (
              <div className="bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 rounded-2xl p-4 text-xs text-emerald-900 dark:text-emerald-200 font-semibold">
                {t('receiptAnalyzingMsg')}
              </div>
            )}

            {scan && !isScanning && (
              <div className="bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-emerald-800 dark:text-emerald-300">
                    <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                    {t('receiptReportTitle')}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-600 text-white text-[11px] font-bold">
                    {scan.confidence_score}% {t('verifiedPctLabel')}
                  </span>
                </div>

                <div className="space-y-2 text-xs bg-white dark:bg-slate-900 rounded-xl p-3 border border-emerald-100 dark:border-emerald-900">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-500 dark:text-slate-400 shrink-0">
                      {t('receiptDetectedAmount')}
                    </span>
                    <span className="font-mono font-bold text-emerald-700 dark:text-emerald-400 text-right whitespace-nowrap">
                      {formatRM(scan.detected_amount)} (
                      {scan.is_amount_match
                        ? t('receiptAmountMatch')
                        : t('receiptAmountMismatch')}
                      )
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-500 dark:text-slate-400 shrink-0">
                      {t('receiptPaymentChannel')}
                    </span>
                    <span className="font-semibold text-slate-900 dark:text-white text-right">
                      {scan.payment_channel}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-500 dark:text-slate-400 shrink-0">
                      {t('receiptRefCode')}
                    </span>
                    <span className="font-mono font-semibold text-slate-900 dark:text-white text-right">
                      {scan.reference_no}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-500 dark:text-slate-400 shrink-0">
                      {t('receiptConfidence')}
                    </span>
                    <span className="font-bold text-emerald-700 dark:text-emerald-400 text-right whitespace-nowrap">
                      {scan.confidence_score}% {t('verifiedPctLabel')}
                    </span>
                  </div>
                </div>
              </div>
            )}

            {order.status === 'Pending Verification' && onAutoApproveOrder && (
              <div className="space-y-2 pt-2">
                <button
                  type="button"
                  disabled={isScanning && !scan}
                  onClick={() => {
                    const report = scan ?? generateAiReceiptReport(order);
                    onAutoApproveOrder(order.id, report);
                    onClose();
                  }}
                  className="w-full py-3 px-4 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 transition-all active:scale-95"
                >
                  <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                  {t('receiptApprovePrepBtn')}
                </button>

                {onRejectOrder && (
                  <button
                    type="button"
                    disabled={isScanning && !scan}
                    onClick={() => {
                      onRejectOrder(order.id);
                      onClose();
                    }}
                    className="w-full py-2.5 px-4 bg-rose-50 dark:bg-rose-950/60 hover:bg-rose-100 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800 text-xs font-bold rounded-xl flex items-center justify-center gap-1.5"
                  >
                    <XCircle className="w-4 h-4" aria-hidden="true" />
                    {t('receiptRejectRestoreBtn')}
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
