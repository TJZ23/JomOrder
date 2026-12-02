import { Check, Crown, Sparkles, X } from 'lucide-react';
import { useEffect } from 'react';
import { SUBSCRIPTION_PLANS } from '../data/seedData';
import type { Store } from '../types/jomorder';
import { formatRM } from '../utils/commerce';

interface ProUpgradeModalProps {
  isOpen: boolean;
  activeStore: Store | null;
  onClose: () => void;
  onUpgradePlan: (storeId: number, planName: string) => void;
  onOpenCreateStore: () => void;
}

export function ProUpgradeModal({
  isOpen,
  activeStore,
  onClose,
  onUpgradePlan,
  onOpenCreateStore,
}: ProUpgradeModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-label="JomOrder Pro Creator Subscription"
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
                JomOrder Pro — Freemium &amp; SaaS Creator Tiers
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {activeStore
                  ? `Active Shop: ${activeStore.store_name} (${
                      activeStore.is_pro_member ? 'Pro Creator Active' : 'Starter Tier'
                    })`
                  : 'Zero transaction fees on self-pickup. Upgrade anytime for AI OCR & queue automation.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label="Close Pro upgrade modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {SUBSCRIPTION_PLANS.map((plan) => {
              const isAnnual = plan.id === 'pro_annual';
              const isFree = plan.id === 'free';
              const isCurrentPro = !isFree && Boolean(activeStore?.is_pro_member);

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
                          ? 'Free Forever'
                          : plan.billing_period === 'monthly'
                            ? 'Flexible Monthly'
                            : 'Best Value · Save 30%'}
                      </span>
                      {isAnnual && (
                        <span className="px-2 py-0.5 rounded-lg bg-amber-400 text-slate-950 text-[10px] font-extrabold">
                          POPULAR
                        </span>
                      )}
                    </div>

                    <h3 className="font-display text-lg font-extrabold leading-snug">
                      {plan.name}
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
                          /{plan.billing_period === 'monthly' ? 'mo' : 'yr'}
                        </span>
                      )}
                    </div>

                    <ul className="mt-5 space-y-2.5 text-xs">
                      {plan.perks.map((perk) => (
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
                        {activeStore?.is_pro_member ? 'Included Base Features' : 'Current Free Tier'}
                      </button>
                    ) : !activeStore ? (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenCreateStore();
                        }}
                        className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                      >
                        Launch Shop First
                      </button>
                    ) : isCurrentPro ? (
                      <div className="w-full py-2.5 px-4 rounded-xl bg-emerald-500/20 text-emerald-300 text-xs font-extrabold text-center flex items-center justify-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                        Pro Creator Active
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          onUpgradePlan(activeStore.id, plan.name);
                          onClose();
                        }}
                        className={`w-full py-3 px-4 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 transition-all active:scale-95 ${
                          isAnnual
                            ? 'bg-amber-400 hover:bg-amber-300 text-slate-950'
                            : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                        }`}
                      >
                        <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                        Activate {plan.billing_period === 'monthly' ? 'RM 12/mo' : 'RM 99/yr'}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
