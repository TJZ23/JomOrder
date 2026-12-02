import { Award, Check, Eye, EyeOff, Lock, ShoppingBag, Store as StoreIcon, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { getTranslation, type TranslationKey } from '../data/i18n';
import type { AchievementBadge, Language, Order, Store, UserProfile } from '../types/jomorder';
import {
  evaluateBuyerBadges,
  evaluateSellerBadges,
  formatRM,
  resolveStoreDisplayedBadge,
  resolveUserDisplayedBadge,
} from '../utils/commerce';
import { BadgeChip } from './BadgeChip';

interface BadgeCenterModalProps {
  isOpen: boolean;
  initialTab?: 'buyer' | 'seller';
  currentUser: UserProfile | null;
  activeStore: Store | null;
  stores: Store[];
  orders: Order[];
  language: Language;
  onClose: () => void;
  onUpdateUserBadgePrefs: (
    userId: string,
    prefs: { equipped_badge_id?: string | null; show_badge?: boolean }
  ) => void;
  onUpdateStoreBadgePrefs: (
    storeId: number,
    prefs: { equipped_badge_id?: string | null; show_badge?: boolean }
  ) => void;
}

export function BadgeCenterModal({
  isOpen,
  initialTab = 'buyer',
  currentUser,
  activeStore,
  stores,
  orders,
  language,
  onClose,
  onUpdateUserBadgePrefs,
  onUpdateStoreBadgePrefs,
}: BadgeCenterModalProps) {
  const [tab, setTab] = useState<'buyer' | 'seller'>(initialTab);
  const t = (key: Parameters<typeof getTranslation>[1]) => getTranslation(language, key);

  useEffect(() => {
    if (isOpen) {
      setTab(initialTab);
    }
  }, [isOpen, initialTab]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const buyerBadges = evaluateBuyerBadges(currentUser?.id ?? null, orders);
  const sellerBadges = evaluateSellerBadges(activeStore, orders);

  const userShowBadge = currentUser ? currentUser.show_badge !== false : false;
  const storeShowBadge = activeStore ? activeStore.show_badge !== false : false;

  const userActiveBadge = resolveUserDisplayedBadge(currentUser, stores, orders);
  const storeActiveBadge = resolveStoreDisplayedBadge(activeStore, orders);

  const displayedBadges: AchievementBadge[] = tab === 'buyer' ? buyerBadges : sellerBadges;
  const canCustomizeCurrentTab = tab === 'buyer' ? Boolean(currentUser) : Boolean(activeStore);
  const isVisibleOnCurrentTab = tab === 'buyer' ? userShowBadge : storeShowBadge;

  const currentEquippedId =
    tab === 'buyer'
      ? currentUser?.equipped_badge_id ?? userActiveBadge?.id ?? null
      : activeStore?.equipped_badge_id ?? storeActiveBadge?.id ?? null;

  const handleToggleDisplay = () => {
    if (tab === 'buyer' && currentUser) {
      onUpdateUserBadgePrefs(currentUser.id, { show_badge: !userShowBadge });
    } else if (tab === 'seller' && activeStore) {
      onUpdateStoreBadgePrefs(activeStore.id, { show_badge: !storeShowBadge });
    }
  };

  const handleEquipBadge = (badgeId: string) => {
    if (tab === 'buyer' && currentUser) {
      onUpdateUserBadgePrefs(currentUser.id, { equipped_badge_id: badgeId, show_badge: true });
    } else if (tab === 'seller' && activeStore) {
      onUpdateStoreBadgePrefs(activeStore.id, { equipped_badge_id: badgeId, show_badge: true });
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-label={t('badgeModalTitle')}
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl max-w-3xl w-full max-h-[92vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-white dark:bg-slate-900 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-400 text-slate-950 flex items-center justify-center shrink-0">
              <Award className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="font-display text-lg font-extrabold text-slate-900 dark:text-white">
                {t('badgeModalTitle')}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">{t('badgeModalSubtitle')}</p>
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

        {/* Scope Tabs + Visibility Toggle */}
        <div className="px-6 pt-4 pb-3 border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 space-y-3 shrink-0">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div
              className="inline-flex bg-slate-200/80 dark:bg-slate-800 p-1 rounded-xl"
              role="tablist"
              aria-label={t('badgeModalTitle')}
            >
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'buyer'}
                onClick={() => setTab('buyer')}
                className={`inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-bold rounded-lg transition-colors ${
                  tab === 'buyer'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <ShoppingBag className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                {t('buyerBadgesTab')}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'seller'}
                onClick={() => setTab('seller')}
                className={`inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-bold rounded-lg transition-colors ${
                  tab === 'seller'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <StoreIcon className="w-3.5 h-3.5 text-amber-500" aria-hidden="true" />
                {t('sellerBadgesTab')}
              </button>
            </div>

            {canCustomizeCurrentTab && (
              <button
                type="button"
                onClick={handleToggleDisplay}
                role="switch"
                aria-checked={isVisibleOnCurrentTab}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors ${
                  isVisibleOnCurrentTab
                    ? 'bg-emerald-600 text-white border-emerald-600'
                    : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {isVisibleOnCurrentTab ? (
                  <Eye className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                ) : (
                  <EyeOff className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                )}
                <span>
                  {tab === 'buyer' ? t('showBadgeProfileToggle') : t('showBadgeStoreToggle')}
                </span>
              </button>
            )}
          </div>

          {!canCustomizeCurrentTab && (
            <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 text-xs text-amber-900 dark:text-amber-200">
              {tab === 'buyer' ? t('badgeSignInHint') : t('badgeNoStoreHint')}
            </div>
          )}

          {canCustomizeCurrentTab && (
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-300">
              <div className="flex items-center gap-2">
                <span className="font-semibold">
                  {tab === 'buyer' ? currentUser?.full_name : activeStore?.store_name}
                </span>
                {isVisibleOnCurrentTab && (tab === 'buyer' ? userActiveBadge : storeActiveBadge) ? (
                  <BadgeChip
                    badge={(tab === 'buyer' ? userActiveBadge : storeActiveBadge)!}
                    language={language}
                  />
                ) : (
                  <span className="text-[11px] text-slate-400">({t('badgeDisplayOff')})</span>
                )}
              </div>
              <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                {displayedBadges[0]?.current_orders ?? 0} {t('badgeOrdersProgress')} ·{' '}
                {formatRM(displayedBadges[0]?.current_amount_rm ?? 0)} {t('badgeSalesProgress')}
              </span>
            </div>
          )}
        </div>

        {/* Badge Grid */}
        <div className="p-6 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-4">
          {displayedBadges.map((badge) => {
            const titleKey = `badge_${badge.id}_title` as TranslationKey;
            const descKey = `badge_${badge.id}_desc` as TranslationKey;
            const isEquipped =
              badge.unlocked &&
              isVisibleOnCurrentTab &&
              currentEquippedId === badge.id;

            return (
              <div
                key={badge.id}
                className={`rounded-2xl border p-4 flex flex-col justify-between gap-3 transition-all ${
                  isEquipped
                    ? 'bg-emerald-50/70 dark:bg-emerald-950/50 border-emerald-400 dark:border-emerald-500 shadow-xs'
                    : badge.unlocked
                      ? 'bg-white dark:bg-slate-800/70 border-slate-200 dark:border-slate-700'
                      : 'bg-slate-50 dark:bg-slate-900/60 border-slate-200/70 dark:border-slate-800 opacity-85'
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <BadgeChip badge={badge} language={language} />
                    <span
                      className={`inline-flex items-center gap-1 text-[11px] font-bold ${
                        badge.unlocked
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-slate-400 dark:text-slate-500'
                      }`}
                    >
                      {badge.unlocked ? (
                        <Check className="w-3.5 h-3.5" aria-hidden="true" />
                      ) : (
                        <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                      )}
                      {badge.unlocked ? t('unlockedLabel') : t('lockedLabel')}
                    </span>
                  </div>

                  <div>
                    <h3 className="font-display text-sm font-extrabold text-slate-900 dark:text-white">
                      {getTranslation(language, titleKey)}
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5 leading-relaxed">
                      {getTranslation(language, descKey)}
                    </p>
                  </div>

                  <div className="text-[11px] text-slate-500 dark:text-slate-400 font-medium tabular-nums">
                    {t('badgeRequirementPrefix')} {badge.min_orders} {t('badgeOrdersProgress')}{' '}
                    {t('badgeOrText')} {formatRM(badge.min_amount_rm)}
                  </div>
                </div>

                <div className="space-y-2.5">
                  <div className="space-y-1">
                    <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                      <div
                        style={{ width: `${badge.progress_pct}%` }}
                        className={`h-full rounded-full transition-all ${
                          badge.unlocked ? 'bg-emerald-600 dark:bg-emerald-400' : 'bg-amber-400'
                        }`}
                      />
                    </div>
                    <div className="flex justify-between text-[10px] font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                      <span>
                        {Math.min(badge.current_orders, badge.min_orders)}/{badge.min_orders}{' '}
                        {t('badgeOrdersProgress')}
                      </span>
                      <span>{badge.progress_pct}%</span>
                    </div>
                  </div>

                  {canCustomizeCurrentTab && badge.unlocked && (
                    <button
                      type="button"
                      onClick={() => handleEquipBadge(badge.id)}
                      className={`w-full py-2 px-3 rounded-xl text-xs font-bold transition-colors ${
                        isEquipped
                          ? 'bg-emerald-600 text-white'
                          : 'bg-slate-900 dark:bg-white text-white dark:text-slate-950 hover:opacity-90'
                      }`}
                    >
                      {isEquipped ? t('equippedBadgeTag') : t('equipBadgeBtn')}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 border-t border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 flex justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 text-xs font-bold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl"
          >
            {t('closeBtn')}
          </button>
        </div>
      </div>
    </div>
  );
}
