import {
  BadgeCheck,
  ChevronDown,
  Compass,
  Crown,
  FlaskConical,
  Globe,
  LogOut,
  Menu,
  PlusCircle,
  RotateCcw,
  Settings,
  Sparkles,
  Ticket,
  UserRound,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { getTranslation } from '../data/i18n';
import type { ActivePage, Language, Order, Store, UserProfile } from '../types/jomorder';
import { resolveUserDisplayedBadge } from '../utils/commerce';
import { BadgeChip } from './BadgeChip';
import { DropdownMenu } from './ui';

interface NavbarProps {
  activePage: ActivePage;
  currentUser: UserProfile | null;
  stores: Store[];
  orders: Order[];
  activeOrderCount: number;
  hasOwnedStores: boolean;
  language: Language;
  onSelectLanguage: (lang: Language) => void;
  onNavigate: (page: ActivePage) => void;
  onOpenAuth: (initialMode?: 'signin' | 'signup') => void;
  onOpenCreateStore: () => void;
  onOpenProModal: () => void;
  onOpenBadgeModal: (tab?: 'buyer' | 'seller') => void;
  onOpenSettingsModal: () => void;
  onSwitchDemoUser: (userId: string | null) => void;
  onLogout: () => void;
  onResetDemoData: () => void;
}

const LANGUAGES: Array<{ code: Language; label: string }> = [
  { code: 'en', label: 'EN' },
  { code: 'bm', label: 'BM' },
  { code: 'zh', label: '中文' },
];

const DEMO_USERS: Array<{ id: string; label: string }> = [
  { id: 'user-chloe', label: 'Chloe · UM' },
  { id: 'user-salmah', label: 'Mak Cik Salmah · UiTM' },
  { id: 'user-hafiz', label: 'Hafiz · UTAR' },
  { id: 'user-ali', label: 'Ali · Buyer' },
];

export function Navbar({
  activePage,
  currentUser,
  stores,
  orders,
  activeOrderCount,
  hasOwnedStores,
  language,
  onSelectLanguage,
  onNavigate,
  onOpenAuth,
  onOpenCreateStore,
  onOpenProModal,
  onOpenBadgeModal,
  onOpenSettingsModal,
  onSwitchDemoUser,
  onLogout,
  onResetDemoData,
}: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [demoPanelOpen, setDemoPanelOpen] = useState(false);
  const t = (key: Parameters<typeof getTranslation>[1]) => getTranslation(language, key);
  const userBadge = resolveUserDisplayedBadge(currentUser, stores, orders);
  const isSeller = currentUser?.role === 'seller' || hasOwnedStores;

  const handleSellerAction = () => {
    setMobileMenuOpen(false);
    if (isSeller) {
      onNavigate('seller-dashboard');
    } else if (currentUser) {
      onOpenCreateStore();
    } else {
      onOpenAuth('signup');
    }
  };

  const navLinkClass = (isActive: boolean) =>
    `px-3 py-2 text-sm font-semibold rounded-2xl transition-all whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
      isActive
        ? 'grad-brand text-white shadow-sm'
        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800'
    }`;

  const demoUserButtonClass = (active: boolean) =>
    `w-full text-left px-3 py-2 text-xs font-semibold rounded-xl transition-colors ${
      active
        ? 'grad-brand text-white'
        : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700'
    }`;

  return (
    <header className="sticky top-0 z-40 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
        {/* Brand */}
        <button
          type="button"
          onClick={() => onNavigate('marketplace')}
          className="flex items-center gap-2 text-left whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 rounded-2xl"
        >
          <span className="w-9 h-9 rounded-2xl grad-brand text-white flex items-center justify-center font-display font-extrabold text-sm shadow-sm shrink-0">
            JO
          </span>
          <span className="font-display text-lg font-extrabold tracking-tight grad-brand-text">
            {t('brandName')}
          </span>
        </button>

        {/* Primary Navigation */}
        <nav className="hidden lg:flex items-center gap-1.5 shrink-0" aria-label="Primary Navigation">
          <button
            type="button"
            onClick={() => onNavigate('marketplace')}
            className={navLinkClass(activePage === 'marketplace' || activePage === 'storefront')}
          >
            <Compass className="w-4 h-4" aria-hidden="true" />
            {t('navExplore')}
          </button>

          <button
            type="button"
            onClick={() => onNavigate('my-orders')}
            className={navLinkClass(activePage === 'my-orders')}
          >
            <Ticket className="w-4 h-4" aria-hidden="true" />
            {t('navMyOrders')}
            {activeOrderCount > 0 && (
              <span className="ml-0.5 px-1.5 py-0.5 text-[11px] font-bold leading-none rounded-full bg-amber-400 text-slate-950 tabular-nums">
                {activeOrderCount}
              </span>
            )}
          </button>

          {isSeller ? (
            <button
              type="button"
              onClick={() => onNavigate('seller-dashboard')}
              className={navLinkClass(activePage === 'seller-dashboard')}
            >
              <Sparkles className="w-4 h-4" aria-hidden="true" />
              {t('navSellerPos')}
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSellerAction}
              className={navLinkClass(false)}
            >
              <PlusCircle className="w-4 h-4" aria-hidden="true" />
              {t('navLaunchShop')}
            </button>
          )}
        </nav>

        {/* Account controls */}
        <div className="hidden lg:flex items-center gap-2 shrink-0">
          {/* Demo panel trigger */}
          <DropdownMenu
            trigger={
              <>
                <FlaskConical className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="hidden xl:inline">{t('demoMode')}</span>
                <ChevronDown className="w-3 h-3" aria-hidden="true" />
              </>
            }
            triggerClassName="inline-flex items-center gap-1.5 px-2.5 py-2 text-xs font-bold rounded-2xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors border border-dashed border-slate-300 dark:border-slate-700"
            items={[
              ...DEMO_USERS.map((demo) => ({
                label: demo.label,
                icon: (
                  <span
                    className={`w-2 h-2 rounded-full shrink-0 ${
                      currentUser?.id === demo.id ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-slate-600'
                    }`}
                    aria-hidden="true"
                  />
                ),
                onClick: () => onSwitchDemoUser(demo.id),
              })),
              {
                label: t('guestBtn'),
                icon: (
                  <span
                    className={`w-2 h-2 rounded-full shrink-0 ${
                      currentUser === null ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-slate-600'
                    }`}
                    aria-hidden="true"
                  />
                ),
                onClick: () => onSwitchDemoUser(null),
              },
              {
                label: t('resetDemo'),
                icon: <RotateCcw className="w-4 h-4 text-rose-500" aria-hidden="true" />,
                onClick: onResetDemoData,
                danger: true,
              },
            ]}
          />

          {currentUser ? (
            <DropdownMenu
              trigger={
                <>
                  <span className="w-8 h-8 rounded-full grad-brand text-white flex items-center justify-center text-xs font-extrabold shrink-0">
                    {currentUser.full_name.slice(0, 1).toUpperCase()}
                  </span>
                  <span className="font-semibold text-slate-900 dark:text-white whitespace-nowrap max-w-[90px] truncate text-sm">
                    {currentUser.full_name}
                  </span>
                  {currentUser.is_student && (
                    <BadgeCheck
                      className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0"
                      aria-label={t('verifiedStudentEdu')}
                    />
                  )}
                  {userBadge && <BadgeChip badge={userBadge} language={language} compact />}
                  <ChevronDown className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                </>
              }
              triggerClassName="flex items-center gap-1.5 text-sm bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 px-2 py-1.5 rounded-2xl transition-colors"
              items={[
                {
                  label: t('badgesBtnLabel'),
                  icon: <Sparkles className="w-4 h-4 text-emerald-500" aria-hidden="true" />,
                  onClick: () => onOpenBadgeModal(isSeller ? 'seller' : 'buyer'),
                },
                {
                  label: t('upgradeProBtn'),
                  icon: <Crown className="w-4 h-4 text-amber-500" aria-hidden="true" />,
                  onClick: onOpenProModal,
                },
                {
                  label: t('settingsMenuLabel'),
                  icon: <Settings className="w-4 h-4 text-slate-500 dark:text-slate-300" aria-hidden="true" />,
                  onClick: onOpenSettingsModal,
                },
                {
                  label: t('logout'),
                  icon: <LogOut className="w-4 h-4" aria-hidden="true" />,
                  onClick: onLogout,
                  danger: true,
                },
              ]}
            />
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onOpenSettingsModal}
                className="p-2.5 rounded-2xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 transition-colors"
                aria-label={t('settingsMenuLabel')}
              >
                <Settings className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => onOpenAuth('signin')}
                className="px-5 py-2.5 text-sm font-bold text-white grad-brand rounded-2xl hover:opacity-95 transition-opacity shadow-sm"
              >
                {t('signInJoin')}
              </button>
            </div>
          )}
        </div>

        {/* Mobile triggers */}
        <div className="flex lg:hidden items-center gap-1.5">
          {currentUser ? (
            <DropdownMenu
              trigger={
                <span className="w-9 h-9 rounded-full grad-brand text-white flex items-center justify-center text-sm font-extrabold">
                  {currentUser.full_name.slice(0, 1).toUpperCase()}
                </span>
              }
              triggerClassName="shrink-0"
              items={[
                {
                  label: `${currentUser.full_name} · ${currentUser.role === 'seller' ? t('roleSellerTitle') : t('roleBuyerTitle')}`,
                  icon: <UserRound className="w-4 h-4 text-slate-400" aria-hidden="true" />,
                  onClick: () => {},
                },
                {
                  label: t('badgesBtnLabel'),
                  icon: <Sparkles className="w-4 h-4 text-emerald-500" aria-hidden="true" />,
                  onClick: () => onOpenBadgeModal(isSeller ? 'seller' : 'buyer'),
                },
                {
                  label: t('upgradeProBtn'),
                  icon: <Crown className="w-4 h-4 text-amber-500" aria-hidden="true" />,
                  onClick: onOpenProModal,
                },
                {
                  label: t('resetDemo'),
                  icon: <RotateCcw className="w-4 h-4 text-rose-500" aria-hidden="true" />,
                  onClick: onResetDemoData,
                  danger: true,
                },
                {
                  label: t('settingsMenuLabel'),
                  icon: <Settings className="w-4 h-4 text-slate-500 dark:text-slate-300" aria-hidden="true" />,
                  onClick: onOpenSettingsModal,
                },
                {
                  label: t('logout'),
                  icon: <LogOut className="w-4 h-4" aria-hidden="true" />,
                  onClick: onLogout,
                  danger: true,
                },
              ]}
            />
          ) : (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onOpenSettingsModal}
                className="p-2 rounded-2xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 shrink-0"
                aria-label={t('settingsMenuLabel')}
              >
                <Settings className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => onOpenAuth('signin')}
                className="px-4 py-2 text-sm font-bold text-white grad-brand rounded-2xl shadow-sm"
              >
                {t('signInJoin')}
              </button>
            </div>
          )}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="p-2 rounded-2xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-3 space-y-1.5">
          <button
            type="button"
            onClick={() => {
              onNavigate('marketplace');
              setMobileMenuOpen(false);
            }}
            className="w-full text-left px-3 py-2.5 text-sm font-semibold rounded-2xl text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2"
          >
            <Compass className="w-4 h-4 text-emerald-500" aria-hidden="true" />
            {t('navExplore')}
          </button>

          <button
            type="button"
            onClick={() => {
              onNavigate('my-orders');
              setMobileMenuOpen(false);
            }}
            className="w-full text-left px-3 py-2.5 text-sm font-semibold rounded-2xl text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-between"
          >
            <span className="flex items-center gap-2">
              <Ticket className="w-4 h-4 text-emerald-500" aria-hidden="true" />
              {t('navMyOrders')}
            </span>
            {activeOrderCount > 0 && (
              <span className="px-2 py-0.5 text-xs font-bold rounded-full bg-amber-400 text-slate-950 tabular-nums">
                {activeOrderCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={handleSellerAction}
            className="w-full text-left px-3 py-2.5 text-sm font-semibold rounded-2xl text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2"
          >
            <Sparkles className="w-4 h-4 text-amber-500" aria-hidden="true" />
            {isSeller ? t('navSellerPos') : t('navLaunchShop')}
          </button>

          {/* Demo user switcher */}
          <div className="pt-2 mt-2 border-t border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-1.5 mb-2 px-1">
              <FlaskConical className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                {t('demoMode')}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {DEMO_USERS.map((demo) => (
                <button
                  key={demo.id}
                  type="button"
                  onClick={() => {
                    onSwitchDemoUser(demo.id);
                    setMobileMenuOpen(false);
                  }}
                  className={demoUserButtonClass(currentUser?.id === demo.id)}
                >
                  {demo.label}
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  onSwitchDemoUser(null);
                  setMobileMenuOpen(false);
                }}
                className={demoUserButtonClass(currentUser === null)}
              >
                {t('guestBtn')}
              </button>
            </div>
            <div className="flex items-center gap-1.5 mt-2">
              <Globe className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
              {LANGUAGES.map((item) => (
                <button
                  key={item.code}
                  type="button"
                  onClick={() => onSelectLanguage(item.code)}
                  className={`px-2.5 py-1 text-xs font-bold rounded-lg transition-colors ${
                    language === item.code
                      ? 'grad-brand text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
