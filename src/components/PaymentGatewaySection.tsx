import {
  Check,
  CheckCircle2,
  ExternalLink,
  Landmark,
  Receipt,
  Upload,
  Wallet,
} from 'lucide-react';
import { useState } from 'react';
import { getTranslation } from '../data/i18n';
import type { Language, PaymentMethod } from '../types/jomorder';
import {
  MALAYSIAN_EWALLETS,
  MALAYSIAN_FPX_BANKS,
  formatRM,
} from '../utils/commerce';
import { FilterDropdown } from './FilterDropdown';

export interface PaymentProof {
  method: PaymentMethod;
  proofUrl: string;
  summary: string;
}

interface PaymentGatewaySectionProps {
  amountRm: number;
  bankDetails?: string;
  language: Language;
  paymentProof: PaymentProof | null;
  onPaymentProofChange: (result: PaymentProof | null) => void;
  onError: (msg: string) => void;
  activeMethod?: PaymentMethod;
  onMethodChange?: (method: PaymentMethod) => void;
  idPrefix?: string;
}

export function PaymentGatewaySection({
  amountRm,
  bankDetails,
  language,
  paymentProof,
  onPaymentProofChange,
  onError,
  activeMethod,
  onMethodChange,
  idPrefix = 'pay',
}: PaymentGatewaySectionProps) {
  const t = (key: Parameters<typeof getTranslation>[1]) => getTranslation(language, key);

  const [internalMethod, setInternalMethod] = useState<PaymentMethod>('ewallet');
  const paymentMethod = activeMethod ?? internalMethod;
  const setPaymentMethod = (next: PaymentMethod) => {
    setInternalMethod(next);
    onMethodChange?.(next);
  };

  // E-wallet / DuitNow QR state
  const [ewalletId, setEwalletId] = useState<string>(MALAYSIAN_EWALLETS[0].id);

  // Bank transfer / FPX state
  const [fpxBankId, setFpxBankId] = useState<string>(MALAYSIAN_FPX_BANKS[0].id);

  const selectedWallet =
    MALAYSIAN_EWALLETS.find((w) => w.id === ewalletId) ?? MALAYSIAN_EWALLETS[0];
  const selectedBank =
    MALAYSIAN_FPX_BANKS.find((b) => b.id === fpxBankId) ?? MALAYSIAN_FPX_BANKS[0];

  const handleSelectMethod = (method: PaymentMethod) => {
    setPaymentMethod(method);
    onError('');
    if (paymentProof && paymentProof.method !== method) {
      onPaymentProofChange(null);
    }
  };

  const handleRemoveProof = () => {
    onPaymentProofChange(null);
    onError('');
  };

  const handleReceiptUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') {
        onError(t('errReceiptRead'));
        return;
      }
      const channelLabel =
        paymentMethod === 'bank' ? `FPX · ${selectedBank.label}` : selectedWallet.label;
      onError('');
      onPaymentProofChange({
        method: paymentMethod,
        proofUrl: reader.result,
        summary: channelLabel,
      });
    };
    reader.onerror = () => onError(t('errReceiptRead'));
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-3">
      <div className="bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-2xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
            <Wallet className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
            {t('paymentMethodStep')}
          </span>
          {paymentProof && (
            <button
              type="button"
              onClick={handleRemoveProof}
              className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400 hover:underline"
            >
              {t('changePaymentMethodBtn')}
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {(
            [
              { id: 'ewallet', label: t('payEwalletLabel'), icon: Wallet },
              { id: 'bank', label: t('payBankLabel'), icon: Landmark },
            ] as const
          ).map((m) => {
            const active = paymentMethod === m.id;
            const Icon = m.icon;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => handleSelectMethod(m.id)}
                className={`px-3 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 whitespace-nowrap ${
                  active
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:border-emerald-400'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">{m.label}</span>
              </button>
            );
          })}
        </div>
        <p className="text-[11px] text-slate-600 dark:text-slate-300">
          {t('totalPayableLabel')}: <strong className="font-mono">{formatRM(amountRm)}</strong>
        </p>

        {/* Payment proof attachment */}
        {paymentProof && paymentProof.method === paymentMethod && (
          <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 p-3 flex items-center gap-3 slide-left-enter">
            <div className="w-9 h-9 rounded-lg bg-emerald-600 text-white flex items-center justify-center shrink-0">
              <Receipt className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="min-w-0 flex-1 text-xs">
              <div className="font-extrabold text-emerald-800 dark:text-emerald-300 truncate">
                {t('receiptReadyTitle')}
              </div>
              <div className="text-[11px] text-emerald-700 dark:text-emerald-400">
                {paymentProof.summary}
              </div>
            </div>
            <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
          </div>
        )}

        {/* E-Wallet official portals */}
        {paymentMethod === 'ewallet' && !paymentProof && (
          <div className="space-y-3 slide-left-enter">
            <div className="flex flex-wrap gap-1.5">
              {MALAYSIAN_EWALLETS.map((w) => {
                const active = ewalletId === w.id;
                return (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => setEwalletId(w.id)}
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

            <div className="flex flex-wrap gap-2">
              <a
                href={selectedWallet.portalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 min-w-[140px] py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
              >
                <Wallet className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{t('openWalletPortalBtn')}</span>
                <ExternalLink className="w-3 h-3 shrink-0 opacity-85" aria-hidden="true" />
              </a>
            </div>
          </div>
        )}

        {/* Bank transfer / official online banking portals */}
        {paymentMethod === 'bank' && !paymentProof && (
          <div className="space-y-3 slide-left-enter pt-1">
            <div className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
              <Landmark className="w-3.5 h-3.5 text-emerald-600 shrink-0" aria-hidden="true" />
              <span>{t('payBankNote')}</span>
            </div>

            <div>
              <label
                htmlFor={`${idPrefix}-fpx-bank`}
                className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1"
              >
                {t('fpxSelectBankLabel')}
              </label>
              <FilterDropdown
                id={`${idPrefix}-fpx-bank`}
                label={t('fpxSelectBankLabel')}
                variant="form"
                value={fpxBankId}
                onChange={(val) => setFpxBankId(val)}
                options={MALAYSIAN_FPX_BANKS.map((bank) => ({
                  value: bank.id,
                  label: bank.label,
                }))}
              />
            </div>

            {bankDetails && (
              <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 px-3 py-2 text-[11px] flex items-center justify-between gap-2">
                <span className="font-mono font-bold text-slate-800 dark:text-slate-200 truncate">
                  {bankDetails}
                </span>
              </div>
            )}

            <div className="flex flex-wrap gap-2">
              <a
                href={selectedBank.portalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 min-w-[160px] py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
              >
                <Landmark className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{t('openBankPortalBtn')}</span>
                <ExternalLink className="w-3 h-3 shrink-0 opacity-85" aria-hidden="true" />
              </a>
            </div>
          </div>
        )}
      </div>

      {/* Payment proof upload for seller verification */}
      {!paymentProof && (
        <div className="bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-2xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
              <Receipt className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
              {t('paymentProofStep')}
            </span>
          </div>

          <label className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-semibold text-slate-800 dark:text-slate-100 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl cursor-pointer transition-colors">
            <Upload className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
            {t('uploadReceiptBtn')}
            <input
              type="file"
              accept="image/*"
              onChange={handleReceiptUpload}
              className="sr-only"
            />
          </label>

        </div>
      )}

      {paymentProof && (
        <div className="p-2.5 bg-white dark:bg-slate-900 rounded-xl border border-emerald-200 dark:border-emerald-800 flex items-center gap-3">
          <img
            src={paymentProof.proofUrl}
            alt={t('paymentProofTitle')}
            className="w-12 h-14 object-cover rounded-lg border border-slate-200 dark:border-slate-700"
          />
          <div className="text-[11px] text-slate-600 dark:text-slate-300 flex-1">
            <div className="font-bold text-emerald-700 dark:text-emerald-400 flex items-center gap-1">
              <Check className="w-3.5 h-3.5" aria-hidden="true" />
              {t('receiptReadyTitle')}
            </div>
            <div>{paymentProof.summary}</div>
          </div>
        </div>
      )}
    </div>
  );
}
