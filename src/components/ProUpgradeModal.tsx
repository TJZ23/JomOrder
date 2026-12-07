import { AlertCircle, ArrowLeft, Check, CheckCircle2, Crown, QrCode, Sparkles, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { getLocalizedSubscriptionPlan, getTranslation } from '../data/i18n';
import { SUBSCRIPTION_PLANS } from '../data/seedData';
import { generateDuitNowQrDataUrl } from '../data/svgAssets';
import type { Language, PaymentMethod, ProPlan, Store } from '../types/jomorder';
import { formatRM } from '../utils/commerce';
import { PaymentGatewaySection, type VerifiedPaymentResult } from './PaymentGatewaySection';

interface ProUpgradeModalProps {
  isOpen: boolean;
  activeStore: Store | null;
  language: Language;
  onClose: () => void;
  onUpgradePlan: (storeId: number, planName: string, planId: ProPlan) => void;
  onUpgradeUserPlan: (userId: string, planName: string, planId: ProPlan) => void;
  onOpenCreateStore: () => void;
  onNotify?: (text: string, type?: 'success' | 'info' | 'warning') => void;
  currentUserId?: string | null;
  currentUserHasPro?: boolean;
  currentUserProPlan?: ProPlan | null;
}

interface SelectedProCheckoutPlan {
  id: ProPlan;
  name: string;
  price_rm: number;
  billing_period: 'monthly' | 'annual';
  targetType: 'store' | 'user';
}

export function ProUpgradeModal({
  isOpen,
  activeStore,
  language,
  onClose,
  onUpgradePlan,
  onUpgradeUserPlan,
  onOpenCreateStore,
  onNotify,
  currentUserId = null,
  currentUserProPlan = null,
}: ProUpgradeModalProps) {
  const t = (key: Parameters<typeof getTranslation>[1]) => getTranslation(language, key);

  const [checkoutPlan, setCheckoutPlan] = useState<SelectedProCheckoutPlan | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('card');
  const [verifiedPayment, setVerifiedPayment] = useState<VerifiedPaymentResult | null>(null);
  const [paymentError, setPaymentError] = useState('');
  const [activatedSummary, setActivatedSummary] = useState<{
    planName: string;
    amountRm: number;
    ref: string;
    summary: string;
  } | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setCheckoutPlan(null);
    setVerifiedPayment(null);
    setPaymentError('');
    setActivatedSummary(null);
    setPaymentMethod('card');
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const platformQrUrl = generateDuitNowQrDataUrl('JomOrder Pro Billing', 'MY-JOMORDER-PRO');

  const handleConfirmProPayment = () => {
    if (!checkoutPlan) return;
    setPaymentError('');
    if (!verifiedPayment?.proofUrl) {
      setPaymentError(
        paymentMethod === 'ewallet' ? t('errNeedReceipt') : t('errCompletePaymentFirst')
      );
      return;
    }

    if (checkoutPlan.targetType === 'store' && activeStore) {
      onUpgradePlan(activeStore.id, checkoutPlan.name, checkoutPlan.id);
    } else if (checkoutPlan.targetType === 'user' && currentUserId) {
      onUpgradeUserPlan(currentUserId, checkoutPlan.name, checkoutPlan.id);
    }

    setActivatedSummary({
      planName: checkoutPlan.name,
      amountRm: checkoutPlan.price_rm,
      ref: verifiedPayment.reference,
      summary: verifiedPayment.summary,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-label={t('proModalTitle')}
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl max-w-4xl w-full max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between sticky top-0 bg-white dark:bg-slate-900 z-10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-400 text-slate-950 flex items-center justify-center shrink-0">
              <Crown className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="font-display text-lg font-extrabold text-slate-900 dark:text-white">
                {t('proModalTitle')}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {activeStore
                  ? `${t('proActiveShopPrefix')} ${activeStore.store_name} (${
                      activeStore.is_pro_member
                        ? activeStore.pro_plan === 'pro_annual'
                          ? t('proAnnualActive')
                          : t('proActiveBadge')
                        : t('proStarterTier')
                    })`
                  : t('proModalDefaultSub')}
              </p>
            </div>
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

        <div className="p-6 space-y-6">
          {activatedSummary ? (
            <div className="py-6 text-center space-y-5 max-w-md mx-auto">
              <div className="w-16 h-16 rounded-2xl bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 mx-auto flex items-center justify-center">
                <CheckCircle2 className="w-9 h-9" aria-hidden="true" />
              </div>
              <div className="space-y-1">
                <h3 className="font-display text-xl font-extrabold text-slate-900 dark:text-white">
                  {t('proActivatedSuccessTitle')}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {t('proActivatedSuccessDesc')}
                </p>
              </div>
              <div className="rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-4 text-xs text-left space-y-2">
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500 dark:text-slate-400">{activatedSummary.planName}</span>
                  <span className="font-mono font-extrabold text-emerald-700 dark:text-emerald-400">
                    {formatRM(activatedSummary.amountRm)}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500 dark:text-slate-400">{t('paymentMethodStep')}</span>
                  <span className="font-semibold text-slate-900 dark:text-white">
                    {activatedSummary.summary}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500 dark:text-slate-400">{t('paymentVerifiedRefPrefix')}</span>
                  <span className="font-mono font-bold text-slate-800 dark:text-slate-200">
                    {activatedSummary.ref}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="w-full py-3 px-6 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-extrabold"
              >
                {t('closeBtn')}
              </button>
            </div>
          ) : checkoutPlan ? (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setCheckoutPlan(null);
                    setVerifiedPayment(null);
                    setPaymentError('');
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
                >
                  <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                  {t('proBackToPlansBtn')}
                </button>
                <span className="text-xs font-bold text-amber-700 dark:text-amber-300 inline-flex items-center gap-1">
                  <Crown className="w-3.5 h-3.5" aria-hidden="true" />
                  {t('proCheckoutTitle')}
                </span>
              </div>

              <div className="rounded-2xl bg-gradient-to-r from-emerald-950 to-slate-900 text-white p-4 flex flex-wrap items-center justify-between gap-3 border border-emerald-700">
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
                    {checkoutPlan.name}
                  </div>
                  <div className="text-xs text-emerald-100 mt-0.5">
                    {activeStore ? activeStore.store_name : t('proModalDefaultSub')}
                  </div>
                  <div className="text-[11px] text-emerald-200/80 mt-0.5">
                    {t('proCheckoutSub')}
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-mono text-2xl font-extrabold text-amber-300 tabular-nums">
                    {formatRM(checkoutPlan.price_rm)}
                  </div>
                  <div className="text-[11px] text-emerald-200">
                    {checkoutPlan.billing_period === 'monthly' ? t('proPerMonth') : t('proPerYear')}
                  </div>
                </div>
              </div>

              {paymentError && (
                <div className="flex items-start gap-2.5 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-xs">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" aria-hidden="true" />
                  <span>{paymentError}</span>
                </div>
              )}

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                {paymentMethod === 'ewallet' && (
                  <div className="lg:col-span-4 rounded-2xl border-2 border-rose-500 bg-gradient-to-b from-rose-50/80 dark:from-rose-950/40 to-white dark:to-slate-900 p-4 flex flex-col items-center text-center gap-2.5">
                    <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-600 text-white text-[11px] font-extrabold">
                      <QrCode className="w-3.5 h-3.5" aria-hidden="true" />
                      DuitNow QR
                    </div>
                    <img
                      src={platformQrUrl}
                      alt="JomOrder Pro DuitNow QR"
                      className="w-36 h-40 object-contain rounded-xl bg-white p-1.5 border border-rose-100"
                    />
                    <div className="text-[11px] font-semibold text-slate-700 dark:text-slate-200">
                      Maybank 514088009911 · JomOrder Sdn Bhd
                    </div>
                  </div>
                )}
                <div className={paymentMethod === 'ewallet' ? 'lg:col-span-8' : 'lg:col-span-12'}>
                  <PaymentGatewaySection
                    idPrefix="pro"
                    amountRm={checkoutPlan.price_rm}
                    recipientName="JomOrder Pro"
                    bankDetails="Maybank 514088009911 - JomOrder Sdn Bhd"
                    language={language}
                    activeMethod={paymentMethod}
                    onMethodChange={setPaymentMethod}
                    verifiedPayment={verifiedPayment}
                    onPaymentVerified={setVerifiedPayment}
                    onNotify={(msg, type) => onNotify?.(msg, type)}
                    onError={setPaymentError}
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => {
                    setCheckoutPlan(null);
                    setVerifiedPayment(null);
                    setPaymentError('');
                  }}
                  className="px-4 py-2.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
                >
                  {t('proBackToPlansBtn')}
                </button>
                <button
                  type="button"
                  onClick={handleConfirmProPayment}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold transition-all active:scale-95 shadow-sm"
                >
                  <Sparkles className="w-4 h-4 text-amber-300" aria-hidden="true" />
                  {t('proPayAndActivateBtn')} · {formatRM(checkoutPlan.price_rm)}
                </button>
              </div>
            </div>
          ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {SUBSCRIPTION_PLANS.map((plan) => {
              const isAnnual = plan.id === 'pro_annual';
              const isFree = plan.id === 'free';
              const isCurrentPro =
                !isFree &&
                ((activeStore?.is_pro_member && activeStore?.pro_plan === plan.id) ||
                  (!activeStore && currentUserProPlan === plan.id));
              const currentUserPlanId = activeStore?.pro_plan ?? currentUserProPlan;
              const localizedPlan = getLocalizedSubscriptionPlan(language, plan.id);
              const periodSuffix =
                plan.billing_period === 'monthly' ? t('proPerMonth') : t('proPerYear');

              return (
                <div
                  key={plan.id}
                  className={`rounded-3xl border p-6 flex flex-col justify-between transition-all ${
                    isAnnual
                      ? 'bg-gradient-to-b from-emerald-950 to-slate-900 text-white border-emerald-600 shadow-lg'
                      : 'bg-slate-50 dark:bg-slate-800/70 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <span
                        className={`text-xs font-extrabold uppercase tracking-wider ${
                          isAnnual
                            ? 'text-amber-300'
                            : 'text-emerald-700 dark:text-emerald-400'
                        }`}
                      >
                        {plan.billing_period === 'free'
                          ? t('proFreeForever')
                          : plan.billing_period === 'monthly'
                            ? t('proFlexibleMonthly')
                            : t('proBestValue')}
                      </span>
                      {isAnnual && (
                        <span className="px-2 py-0.5 rounded-lg bg-amber-400 text-slate-950 text-[10px] font-extrabold">
                          {t('proPopularTag')}
                        </span>
                      )}
                    </div>

                    <h3 className="font-display text-lg font-extrabold leading-snug">
                      {localizedPlan.name}
                    </h3>

                    <div className="mt-3 flex items-baseline gap-1">
                      <span className="font-mono text-3xl font-extrabold tabular-nums">
                        {plan.price_rm === 0 ? 'RM 0' : formatRM(plan.price_rm)}
                      </span>
                      {plan.billing_period !== 'free' && (
                        <span
                          className={`text-xs ${
                            isAnnual ? 'text-emerald-200' : 'text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          {periodSuffix}
                        </span>
                      )}
                    </div>

                    <ul className="mt-5 space-y-2.5 text-xs">
                      {localizedPlan.perks.map((perk) => (
                        <li key={perk} className="flex items-start gap-2">
                          <Check
                            className={`w-4 h-4 shrink-0 mt-0.5 ${
                              isAnnual
                                ? 'text-amber-300'
                                : 'text-emerald-600 dark:text-emerald-400'
                            }`}
                            aria-hidden="true"
                          />
                          <span
                            className={
                              isAnnual
                                ? 'text-emerald-50'
                                : 'text-slate-600 dark:text-slate-300'
                            }
                          >
                            {perk}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="mt-6 pt-4 border-t border-white/15 dark:border-slate-700">
                    {isFree ? (
                      <button
                        type="button"
                        onClick={onClose}
                        className="w-full py-2.5 px-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        {activeStore?.is_pro_member ? t('proIncludedBase') : t('proCurrentFree')}
                      </button>
                    ) : !activeStore ? (
                      currentUserId ? (
                        isCurrentPro ? (
                          <div className="w-full py-2.5 px-4 rounded-xl bg-emerald-500/20 text-emerald-300 text-xs font-extrabold text-center flex items-center justify-center gap-1.5">
                            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                            {currentUserPlanId === 'pro_annual'
                              ? t('proAnnualActive')
                              : t('proActiveBadge')}
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setPaymentError('');
                              setVerifiedPayment(null);
                              setCheckoutPlan({
                                id: plan.id as ProPlan,
                                name: localizedPlan.name,
                                price_rm: plan.price_rm,
                                billing_period:
                                  plan.billing_period === 'annual' ? 'annual' : 'monthly',
                                targetType: 'user',
                              });
                            }}
                            className={`w-full py-3 px-4 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 transition-all active:scale-95 ${
                              isAnnual
                                ? 'bg-amber-400 hover:bg-amber-300 text-slate-950'
                                : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                            }`}
                          >
                            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                            {t('proActivatePrefix')}{' '}
                            {formatRM(plan.price_rm)}
                            {periodSuffix}
                          </button>
                        )
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onOpenCreateStore();
                          }}
                          className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                        >
                          {t('proLaunchShopFirst')}
                        </button>
                      )
                    ) : isCurrentPro ? (
                      <div className="w-full py-2.5 px-4 rounded-xl bg-emerald-500/20 text-emerald-300 text-xs font-extrabold text-center flex items-center justify-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                        {t('proActiveBadge')}
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setPaymentError('');
                          setVerifiedPayment(null);
                          setCheckoutPlan({
                            id: plan.id as ProPlan,
                            name: localizedPlan.name,
                            price_rm: plan.price_rm,
                            billing_period:
                              plan.billing_period === 'annual' ? 'annual' : 'monthly',
                            targetType: 'store',
                          });
                        }}
                        className={`w-full py-3 px-4 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 transition-all active:scale-95 ${
                          isAnnual
                            ? 'bg-amber-400 hover:bg-amber-300 text-slate-950'
                            : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                        }`}
                      >
                        <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                        {t('proActivatePrefix')}{' '}
                        {formatRM(plan.price_rm)}
                        {periodSuffix}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
          )}
        </div>
      </div>
    </div>
  );
}
