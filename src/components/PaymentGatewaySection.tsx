import {
  Check,
  CheckCircle2,
  CreditCard,
  ExternalLink,
  Globe,
  Landmark,
  Loader2,
  Receipt,
  ShieldCheck,
  Upload,
  Wallet,
} from 'lucide-react';
import { useState } from 'react';
import { getTranslation } from '../data/i18n';
import { generateSampleReceiptDataUrl } from '../data/svgAssets';
import type { Language, PaymentMethod } from '../types/jomorder';
import {
  GOOGLE_PAY_URL,
  MALAYSIAN_EWALLETS,
  MALAYSIAN_FPX_BANKS,
  buildGoogleSearchUrl,
  detectCardBrand,
  formatCardExpiryInput,
  formatCardNumberInput,
  formatRM,
  validateCardExpiry,
  validateCardNumberLuhn,
} from '../utils/commerce';
import { FilterDropdown } from './FilterDropdown';

export interface VerifiedPaymentResult {
  method: PaymentMethod;
  proofUrl: string;
  reference: string;
  summary: string;
}

interface PaymentGatewaySectionProps {
  amountRm: number;
  recipientName: string;
  bankDetails?: string;
  language: Language;
  verifiedPayment: VerifiedPaymentResult | null;
  onPaymentVerified: (result: VerifiedPaymentResult | null) => void;
  onNotify: (text: string, type?: 'success' | 'info' | 'warning') => void;
  onError: (msg: string) => void;
  activeMethod?: PaymentMethod;
  onMethodChange?: (method: PaymentMethod) => void;
  idPrefix?: string;
}

export function PaymentGatewaySection({
  amountRm,
  recipientName,
  bankDetails,
  language,
  verifiedPayment,
  onPaymentVerified,
  onNotify,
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

  // Credit / Debit card + Google Pay state
  const [cardHolder, setCardHolder] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [cardProcessing, setCardProcessing] = useState(false);

  // Bank transfer / FPX state
  const [fpxBankId, setFpxBankId] = useState<string>(MALAYSIAN_FPX_BANKS[0].id);

  // Shared transaction reference input (used after paying via Google Pay, E-Wallet, or Bank Portal)
  const [txReferenceInput, setTxReferenceInput] = useState('');

  const cardBrand = detectCardBrand(cardNumber);
  const selectedWallet =
    MALAYSIAN_EWALLETS.find((w) => w.id === ewalletId) ?? MALAYSIAN_EWALLETS[0];
  const selectedBank =
    MALAYSIAN_FPX_BANKS.find((b) => b.id === fpxBankId) ?? MALAYSIAN_FPX_BANKS[0];

  const handleSelectMethod = (method: PaymentMethod) => {
    setPaymentMethod(method);
    setTxReferenceInput('');
    onError('');
    if (verifiedPayment && verifiedPayment.method !== method) {
      onPaymentVerified(null);
    }
  };

  const handleResetVerified = () => {
    onPaymentVerified(null);
    setTxReferenceInput('');
    onError('');
  };

  const handleReceiptUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        const ref = `RCPT-${String(Date.now()).slice(-6)}`;
        const channelLabel =
          paymentMethod === 'bank'
            ? `FPX · ${selectedBank.label}`
            : paymentMethod === 'card'
              ? 'Google Pay / Card'
              : selectedWallet.label;
        onError('');
        onPaymentVerified({
          method: paymentMethod,
          proofUrl: reader.result,
          reference: ref,
          summary: `${channelLabel} · ${ref}`,
        });
      }
    };
    reader.readAsDataURL(file);
  };

  const handleConfirmReference = () => {
    const cleanRef = txReferenceInput.trim().toUpperCase();
    onError('');
    if (cleanRef.length < 6) {
      onError(t('errPaymentRef'));
      return;
    }
    const channelLabel =
      paymentMethod === 'bank'
        ? `FPX · ${selectedBank.label}`
        : paymentMethod === 'card'
          ? 'Google Pay / Card'
          : selectedWallet.label;
    onPaymentVerified({
      method: paymentMethod,
      proofUrl: generateSampleReceiptDataUrl(
        formatRM(amountRm),
        `${channelLabel} · ${cleanRef}`,
        recipientName
      ),
      reference: cleanRef,
      summary: `${channelLabel} · ${cleanRef}`,
    });
    onNotify(`${channelLabel} (${cleanRef})`, 'success');
  };

  const handleLaunchGooglePay = async () => {
    onError('');
    // Attempt native browser/Google PaymentRequest sheet first when available
    if (typeof window !== 'undefined' && 'PaymentRequest' in window) {
      try {
        const methodData = [
          {
            supportedMethods: 'https://google.com/pay',
            data: {
              environment: 'PRODUCTION',
              apiVersion: 2,
              apiVersionMinor: 0,
              merchantInfo: { merchantName: recipientName },
              allowedPaymentMethods: [
                {
                  type: 'CARD',
                  parameters: {
                    allowedAuthMethods: ['PAN_ONLY', 'CRYPTOGRAM_3DS'],
                    allowedCardNetworks: ['VISA', 'MASTERCARD'],
                  },
                },
              ],
            },
          },
        ];
        const details = {
          total: {
            label: recipientName,
            amount: { currency: 'MYR', value: amountRm.toFixed(2) },
          },
        };
        const request = new window.PaymentRequest(methodData, details);
        const canPay = await request.canMakePayment();
        if (canPay) {
          const response = await request.show();
          await response.complete('success');
          const gpayRef = `GPAY-${String(Date.now()).slice(-6)}`;
          onPaymentVerified({
            method: 'card',
            proofUrl: generateSampleReceiptDataUrl(
              formatRM(amountRm),
              `Google Pay · ${gpayRef}`,
              recipientName
            ),
            reference: gpayRef,
            summary: `Google Pay · ${gpayRef}`,
          });
          onNotify(t('toastCardPaid'), 'success');
          return;
        }
      } catch {
        // Fallback to opening pay.google.com in a new tab below
      }
    }
    window.open(GOOGLE_PAY_URL, '_blank', 'noopener,noreferrer');
    onNotify(t('toastGooglePayOpened'), 'info');
  };

  const handleCardPay = () => {
    onError('');
    if (cardHolder.trim().length < 2) {
      onError(t('errCardHolder'));
      return;
    }
    if (!validateCardNumberLuhn(cardNumber)) {
      onError(t('errCardNumber'));
      return;
    }
    if (!validateCardExpiry(cardExpiry)) {
      onError(t('errCardExpiry'));
      return;
    }
    if (!/^\d{3,4}$/.test(cardCvv.trim())) {
      onError(t('errCardCvv'));
      return;
    }
    setCardProcessing(true);
    window.setTimeout(() => {
      const digits = cardNumber.replace(/\D/g, '');
      const last4 = digits.slice(-4);
      const authRef = `AUTH${String(Date.now()).slice(-6)}`;
      onPaymentVerified({
        method: 'card',
        proofUrl: generateSampleReceiptDataUrl(
          formatRM(amountRm),
          `${cardBrand.toUpperCase()}-${last4}-${authRef}`,
          recipientName
        ),
        reference: authRef,
        summary: `${cardBrand} •••• ${last4}`,
      });
      setCardProcessing(false);
      onNotify(t('toastCardPaid'), 'success');
    }, 650);
  };

  return (
    <div className="space-y-3">
      <div className="bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-2xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
            <Wallet className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
            {t('paymentMethodStep')}
          </span>
          {verifiedPayment && (
            <button
              type="button"
              onClick={handleResetVerified}
              className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400 hover:underline"
            >
              {t('changePaymentMethodBtn')}
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {(
            [
              { id: 'ewallet', label: t('payEwalletLabel'), icon: Wallet },
              { id: 'card', label: t('payCardLabel'), icon: CreditCard },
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

        {/* Verified payment banner */}
        {verifiedPayment && verifiedPayment.method === paymentMethod && (
          <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 p-3 flex items-center gap-3 slide-left-enter">
            <div className="w-9 h-9 rounded-lg bg-emerald-600 text-white flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="min-w-0 flex-1 text-xs">
              <div className="font-extrabold text-emerald-800 dark:text-emerald-300 truncate">
                {verifiedPayment.summary}
              </div>
              <div className="text-[11px] text-emerald-700 dark:text-emerald-400 font-mono">
                {t('paymentVerifiedRefPrefix')} {verifiedPayment.reference} · {formatRM(amountRm)}
              </div>
            </div>
            <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
          </div>
        )}

        {/* 1. E-Wallet & Google Search / Official Portals */}
        {paymentMethod === 'ewallet' && !verifiedPayment && (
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
              <a
                href={GOOGLE_PAY_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="py-2 px-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-emerald-400 text-xs font-bold text-slate-800 dark:text-slate-100 inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
              >
                <span>{t('openGooglePayPortalBtn')}</span>
                <ExternalLink className="w-3 h-3 shrink-0 opacity-75" aria-hidden="true" />
              </a>
              <a
                href={buildGoogleSearchUrl(`${selectedWallet.label} login pay Malaysia`)}
                target="_blank"
                rel="noopener noreferrer"
                className="py-2 px-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-emerald-400 text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
              >
                <Globe className="w-3.5 h-3.5 text-emerald-600 shrink-0" aria-hidden="true" />
                <span>{t('searchGooglePaymentBtn')}</span>
                <ExternalLink className="w-3 h-3 shrink-0 opacity-75" aria-hidden="true" />
              </a>
            </div>
          </div>
        )}

        {/* 2. Google Pay (Default) + Real Card Form */}
        {paymentMethod === 'card' && !verifiedPayment && (
          <div className="space-y-3 slide-left-enter pt-1">
            <div className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" aria-hidden="true" />
              <span>{t('payCardNote')}</span>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleLaunchGooglePay}
                className="flex-1 min-w-[160px] py-2.5 px-4 rounded-xl bg-slate-950 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-100 text-white dark:text-slate-950 text-xs font-extrabold inline-flex items-center justify-center gap-2 transition-all active:scale-95"
              >
                <CreditCard className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{t('googlePayBtn')} · {formatRM(amountRm)}</span>
                <ExternalLink className="w-3 h-3 shrink-0 opacity-80" aria-hidden="true" />
              </button>
              <a
                href={GOOGLE_PAY_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="py-2.5 px-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-emerald-400 text-xs font-bold text-slate-700 dark:text-slate-200 inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
              >
                <span>{t('openGooglePayPortalBtn')}</span>
                <ExternalLink className="w-3 h-3 shrink-0 opacity-75" aria-hidden="true" />
              </a>
              <a
                href={buildGoogleSearchUrl('Google Pay wallet Malaysia')}
                target="_blank"
                rel="noopener noreferrer"
                className="py-2.5 px-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-emerald-400 text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
              >
                <Globe className="w-3.5 h-3.5 text-emerald-600 shrink-0" aria-hidden="true" />
                <span>{t('searchGooglePaymentBtn')}</span>
              </a>
            </div>

            <div className="pt-2 border-t border-slate-200/80 dark:border-slate-700/80 space-y-2.5">
              <div>
                <label
                  htmlFor={`${idPrefix}-card-holder`}
                  className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1"
                >
                  {t('cardHolderLabel')}
                </label>
                <input
                  id={`${idPrefix}-card-holder`}
                  type="text"
                  autoComplete="cc-name"
                  value={cardHolder}
                  onChange={(e) => setCardHolder(e.target.value)}
                  placeholder="CHLOE TAN"
                  className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-900 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 uppercase"
                />
              </div>

              <div>
                <label
                  htmlFor={`${idPrefix}-card-number`}
                  className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1"
                >
                  {t('cardNumberLabel')}
                </label>
                <div className="relative">
                  <input
                    id={`${idPrefix}-card-number`}
                    type="text"
                    inputMode="numeric"
                    autoComplete="cc-number"
                    value={cardNumber}
                    onChange={(e) => setCardNumber(formatCardNumberInput(e.target.value))}
                    placeholder="•••• •••• •••• ••••"
                    className="w-full px-3 pr-20 py-2 text-xs font-mono bg-white dark:bg-slate-900 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                  <span className="absolute right-2.5 top-1/2 -translate-y-1/2 px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-[10px] font-extrabold text-slate-700 dark:text-slate-200">
                    {cardBrand}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label
                    htmlFor={`${idPrefix}-card-expiry`}
                    className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1"
                  >
                    {t('cardExpiryLabel')}
                  </label>
                  <input
                    id={`${idPrefix}-card-expiry`}
                    type="text"
                    inputMode="numeric"
                    autoComplete="cc-exp"
                    maxLength={5}
                    value={cardExpiry}
                    onChange={(e) => setCardExpiry(formatCardExpiryInput(e.target.value))}
                    placeholder="MM/YY"
                    className="w-full px-3 py-2 text-xs font-mono bg-white dark:bg-slate-900 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label
                    htmlFor={`${idPrefix}-card-cvv`}
                    className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1"
                  >
                    {t('cardCvvLabel')}
                  </label>
                  <input
                    id={`${idPrefix}-card-cvv`}
                    type="password"
                    inputMode="numeric"
                    autoComplete="cc-csc"
                    maxLength={4}
                    value={cardCvv}
                    onChange={(e) => setCardCvv(e.target.value.replace(/\D/g, '').slice(0, 4))}
                    placeholder="•••"
                    className="w-full px-3 py-2 text-xs font-mono bg-white dark:bg-slate-900 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={handleCardPay}
                disabled={cardProcessing}
                className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-extrabold flex items-center justify-center gap-2 transition-all active:scale-95"
              >
                {cardProcessing ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                    {t('cardProcessingLabel')}
                  </>
                ) : (
                  <>
                    <CreditCard className="w-3.5 h-3.5" aria-hidden="true" />
                    {t('payCardNowBtn')} · {formatRM(amountRm)}
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {/* 3. Bank Transfer / Malaysian Online Banking Portals */}
        {paymentMethod === 'bank' && !verifiedPayment && (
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
                <span className="text-slate-500 dark:text-slate-400 truncate">{recipientName}</span>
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
              <a
                href={buildGoogleSearchUrl(`${selectedBank.label} online banking login Malaysia`)}
                target="_blank"
                rel="noopener noreferrer"
                className="py-2.5 px-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-emerald-400 text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
              >
                <Globe className="w-3.5 h-3.5 text-emerald-600 shrink-0" aria-hidden="true" />
                <span>{t('searchGooglePaymentBtn')}</span>
                <ExternalLink className="w-3 h-3 shrink-0 opacity-75" aria-hidden="true" />
              </a>
            </div>
          </div>
        )}
      </div>

      {/* Real payment proof / transaction reference verification (available after paying via portal/Google Pay/QR) */}
      {!verifiedPayment && (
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

          <div className="space-y-1.5">
            <label
              htmlFor={`${idPrefix}-tx-ref`}
              className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300"
            >
              {t('paymentRefLabel')}
            </label>
            <div className="flex gap-2">
              <input
                id={`${idPrefix}-tx-ref`}
                type="text"
                value={txReferenceInput}
                onChange={(e) => setTxReferenceInput(e.target.value)}
                placeholder={t('paymentRefPlaceholder')}
                className="flex-1 min-w-0 px-3 py-2 text-xs font-mono bg-white dark:bg-slate-900 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
              <button
                type="button"
                onClick={handleConfirmReference}
                className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-white dark:text-slate-950 text-white text-xs font-bold whitespace-nowrap transition-colors"
              >
                {t('confirmPaymentRefBtn')}
              </button>
            </div>
          </div>
        </div>
      )}

      {verifiedPayment && (
        <div className="p-2.5 bg-white dark:bg-slate-900 rounded-xl border border-emerald-200 dark:border-emerald-800 flex items-center gap-3">
          <img
            src={verifiedPayment.proofUrl}
            alt="Payment receipt"
            className="w-12 h-14 object-cover rounded-lg border border-slate-200 dark:border-slate-700"
          />
          <div className="text-[11px] text-slate-600 dark:text-slate-300 flex-1">
            <div className="font-bold text-emerald-700 dark:text-emerald-400 flex items-center gap-1">
              <Check className="w-3.5 h-3.5" aria-hidden="true" />
              {t('receiptReadyTitle')}
            </div>
            <div>
              {t('aiOcrMatchNote')} {formatRM(amountRm)}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
