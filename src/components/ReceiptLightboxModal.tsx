import { CheckCircle2, ShieldCheck, Sparkles, X, XCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { AIReceiptScanResult, Order } from '../types/jomorder';
import { formatRM, generateAiReceiptReport } from '../utils/commerce';

interface ReceiptLightboxModalProps {
  order: Order | null;
  autoScanOnOpen?: boolean;
  onClose: () => void;
  onSaveAiScan: (orderId: number, report: AIReceiptScanResult) => void;
  onAutoApproveOrder?: (orderId: number, report: AIReceiptScanResult) => void;
  onRejectOrder?: (orderId: number) => void;
}

export function ReceiptLightboxModal({
  order,
  autoScanOnOpen = false,
  onClose,
  onSaveAiScan,
  onAutoApproveOrder,
  onRejectOrder,
}: ReceiptLightboxModalProps) {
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
    }, 800);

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
    }, 800);
  };

  const scan = order.ai_scan_result;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Receipt Inspector for Order #${order.id}`}
      onClick={onClose}
    >
      <div
        className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-2xl w-full max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between sticky top-0 bg-white z-10">
          <div>
            <h2 className="font-display text-base font-extrabold text-slate-900">
              AI Smart Receipt Scanner · Order #{order.id}
            </h2>
            <p className="text-xs text-slate-500">
              {order.buyer_name} (PIN #{order.pickup_pin}) · Expected{' '}
              <strong className="font-mono text-slate-900">{formatRM(order.total_price)}</strong>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
            aria-label="Close receipt lightbox"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
          {/* Receipt Image with Animated Scanning Beam */}
          <div className="relative rounded-2xl overflow-hidden border border-slate-200 bg-slate-100">
            <img
              src={order.payment_proof_url}
              alt={`DuitNow payment receipt for Order #${order.id}`}
              className="w-full max-h-[400px] object-contain mx-auto bg-white"
            />
            {isScanning && (
              <div
                className="absolute inset-0 bg-emerald-950/35 flex flex-col items-center justify-center p-4"
                aria-live="polite"
              >
                <div className="w-full h-1.5 bg-gradient-to-r from-transparent via-amber-400 to-transparent rounded-full animate-pulse shadow-[0_0_16px_rgba(251,191,36,0.9)]" />
                <span className="mt-4 px-3.5 py-1.5 rounded-full bg-slate-950/90 text-amber-300 text-xs font-bold flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                  AI Scanning DuitNow OCR &amp; Reference...
                </span>
              </div>
            )}
          </div>

          {/* Scan Report & Actions */}
          <div className="space-y-4">
            {!scan && !isScanning && (
              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-3">
                <p className="text-xs text-slate-600 leading-relaxed">
                  Run JomOrder AI Receipt OCR to extract transfer amount, channel, and PayNet
                  reference code automatically.
                </p>
                <button
                  type="button"
                  onClick={handleRunScan}
                  className="w-full py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 transition-all active:scale-95"
                >
                  <Sparkles className="w-4 h-4 text-amber-300" aria-hidden="true" />
                  ✨ AI Auto-Verify Receipt
                </button>
              </div>
            )}

            {isScanning && (
              <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 text-xs text-emerald-900 font-semibold">
                Analyzing receipt pixels, DuitNow QR header, and RM total match...
              </div>
            )}

            {scan && !isScanning && (
              <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-emerald-800">
                    <ShieldCheck className="w-4 h-4 text-emerald-600" aria-hidden="true" />
                    AI Verification Report
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-600 text-white text-[11px] font-bold">
                    {scan.confidence_score}% Verified
                  </span>
                </div>

                <div className="space-y-2 text-xs bg-white rounded-xl p-3 border border-emerald-100">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-500 shrink-0">Detected Amount</span>
                    <span className="font-mono font-bold text-emerald-700 text-right whitespace-nowrap">
                      {formatRM(scan.detected_amount)}{' '}
                      {scan.is_amount_match ? '(100% Match ✅)' : '(Mismatch)'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-500 shrink-0">Payment Channel</span>
                    <span className="font-semibold text-slate-900 text-right">
                      {scan.payment_channel}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-500 shrink-0">Reference Code</span>
                    <span className="font-mono font-semibold text-slate-900 text-right">
                      {scan.reference_no}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-500 shrink-0">Authenticity Score</span>
                    <span className="font-bold text-emerald-700 text-right whitespace-nowrap">
                      {scan.confidence_score}% Verified
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* Verification Action Buttons */}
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
                  Approve &amp; Move to Preparing
                </button>

                {onRejectOrder && (
                  <button
                    type="button"
                    disabled={isScanning && !scan}
                    onClick={() => {
                      onRejectOrder(order.id);
                      onClose();
                    }}
                    className="w-full py-2.5 px-4 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold rounded-xl flex items-center justify-center gap-1.5"
                  >
                    <XCircle className="w-4 h-4" aria-hidden="true" />
                    Reject &amp; Restore Stock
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
