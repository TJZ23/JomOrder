import {
  Award,
  BadgeCheck,
  Building2,
  Compass,
  Crown,
  Globe,
  LogOut,
  Menu,
  Moon,
  PlusCircle,
  RotateCcw,
  Sparkles,
  Sun,
  Ticket,
  UserCheck,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { getTranslation } from '../data/i18n';
import { MALAYSIAN_UNIVERSITIES } from '../data/seedData';
import type { ActivePage, Language, Order, Store, ThemeMode, UserProfile } from '../types/jomorder';
import { getAllCampuses, resolveUserDisplayedBadge } from '../utils/commerce';
import { BadgeChip } from './BadgeChip';

interface NavbarProps {
  activePage: ActivePage;
  currentUser: UserProfile | null;
  stores: Store[];
  orders: Order[];
  activeOrderCount: number;
  hasOwnedStores: boolean;
  language: Language;
  theme: ThemeMode;
  selectedCampus: string;
  onSelectLanguage: (lang: Language) => void;
  onToggleTheme: () => void;
  onSelectCampus: (campus: string) => void;
  onNavigate: (page: ActivePage) => void;
  onOpenAuth: (initialMode?: 'signin' | 'signup') => void;
  onOpenCreateStore: () => void;
  onOpenProModal: () => void;
  onOpenBadgeModal: (tab?: 'buyer' | 'seller') => void;
  onSwitchDemoUser: (userId: string | null) => void;
  onLogout: () => void;
  onResetDemoData: () => void;
}

const LANGUAGES: Array<{ code: Language; label: string }> = [
  { code: 'en', label: 'EN' },
  { code: 'bm', label: 'BM' },
  { code: 'zh', label: '中文' },
];

export function Navbar({
  activePage,
  currentUser,
  stores,
  orders,
  activeOrderCount,
  hasOwnedStores,
  language,
  theme,
  selectedCampus,
  onSelectLanguage,
  onToggleTheme,
  onSelectCampus,
  onNavigate,
  onOpenAuth,
  onOpenCreateStore,
  onOpenProModal,
  onOpenBadgeModal,
  onSwitchDemoUser,
  onLogout,
  onResetDemoData,
}: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const t = (key: Parameters<typeof getTranslation>[1]) => getTranslation(language, key);
  const userBadge = resolveUserDisplayedBadge(currentUser, stores, orders);
  const availableCampuses = getAllCampuses(stores, MALAYSIAN_UNIVERSITIES);

  const handleSellerAction = () => {
    setMobileMenuOpen(false);
    if (currentUser?.role === 'seller' || hasOwnedStores) {
      onNavigate('seller-dashboard');
    } else if (currentUser) {
      onOpenCreateStore();
    } else {
      onOpenAuth('signup');
    }
  };

  const navLinkClass = (isActive: boolean) =>
    `px-2.5 xl:px-3 py-1.5 text-[13px] font-semibold rounded-xl transition-all whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
      isActive
        ? 'bg-emerald-600 text-white shadow-xs'
        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800'
    }`;

  return (
    <>
      {/* Persistent Multi-Campus Judge & Locale Utility Bar */}
      <div className="bg-slate-900 dark:bg-slate-950 text-slate-200 border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            <span className="text-xs font-bold text-amber-400 whitespace-nowrap mr-0.5">
              {t('demoMode')}
            </span>
            <span className="text-slate-700 hidden sm:inline" aria-hidden="true">
              |
            </span>
            <div className="flex flex-wrap items-center gap-1">
              {[
                { id: 'user-chloe', label: 'Chloe (UM)' },
                { id: 'user-salmah', label: 'Mak Cik Salmah (UiTM)' },
                { id: 'user-hafiz', label: 'Hafiz (UTAR)' },
                { id: 'user-ali', label: `${t('buyerPrefix')} Ali` },
              ].map((demo) => {
                const active = currentUser?.id === demo.id;
                return (
                  <button
                    key={demo.id}
                    type="button"
                    onClick={() => onSwitchDemoUser(demo.id)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white'
                    }`}
                  >
                    {demo.label}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => onSwitchDemoUser(null)}
                className={`px-2.5 py-1 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                  currentUser === null
                    ? 'bg-amber-500 text-slate-950 font-semibold'
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white'
                }`}
              >
                {t('guestBtn')}
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Tri-lingual Language Switcher */}
            <div
              className="inline-flex items-center bg-slate-800 border border-slate-700 rounded-lg p-0.5"
              role="group"
              aria-label="Language switcher"
            >
              <Globe className="w-3.5 h-3.5 text-emerald-400 mx-1.5 shrink-0" aria-hidden="true" />
              {LANGUAGES.map((item) => (
                <button
                  key={item.code}
                  type="button"
                  onClick={() => onSelectLanguage(item.code)}
                  className={`px-2 py-0.5 text-[11px] font-bold rounded-md transition-colors whitespace-nowrap ${
                    language === item.code
                      ? 'bg-emerald-600 text-white'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            {/* Light / Dark Mode Toggle */}
            <button
              type="button"
              onClick={onToggleTheme}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
              aria-label={theme === 'dark' ? t('themeLight') : t('themeDark')}
              title={theme === 'dark' ? t('themeLight') : t('themeDark')}
            >
              {theme === 'dark' ? (
                <Sun className="w-3.5 h-3.5 text-amber-300" aria-hidden="true" />
              ) : (
                <Moon className="w-3.5 h-3.5 text-emerald-300" aria-hidden="true" />
              )}
              <span className="hidden sm:inline">{theme === 'dark' ? t('themeLight') : t('themeDark')}</span>
            </button>

            <button
              type="button"
              onClick={onResetDemoData}
              className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-white transition-colors whitespace-nowrap shrink-0"
              title={t('resetDemo')}
              aria-label={t('resetDemo')}
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">{t('resetDemo')}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Sticky Glassmorphism Top Navigation Bar */}
      <header className="sticky top-0 z-40 bg-white/85 dark:bg-slate-900/85 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          {/* Brand Wordmark & Campus Selector */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('marketplace')}
              className="flex items-center gap-2 text-left whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 rounded-xl"
            >
              <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-800 via-emerald-600 to-emerald-500 text-white flex items-center justify-center font-display font-extrabold text-sm shadow-sm shrink-0">
                JO
              </span>
              <span className="flex items-center gap-1.5">
                <span className="font-display text-lg font-extrabold tracking-tight text-slate-900 dark:text-white">
                  {t('brandName')}
                </span>
                <span className="hidden 2xl:inline-flex items-center px-2 py-0.5 text-[10px] font-bold rounded-full bg-emerald-600 text-white shrink-0">
                  v4.0
                </span>
              </span>
            </button>

            {/* Campus Selector Dropdown */}
            <div className="hidden xl:flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-2.5 py-1.5 shrink-0">
              <Building2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
              <label htmlFor="navbar-campus-select" className="sr-only">
                {t('campusLabel')}
              </label>
              <select
                id="navbar-campus-select"
                value={selectedCampus}
                onChange={(e) => {
                  onSelectCampus(e.target.value);
                  if (activePage !== 'marketplace') {
                    onNavigate('marketplace');
                  }
                }}
                className="bg-transparent text-xs font-semibold text-slate-800 dark:text-slate-100 focus:outline-none max-w-[132px] 2xl:max-w-[160px]"
              >
                <option value="All" className="bg-white dark:bg-slate-900">
                  {t('allCampuses')}
                </option>
                {availableCampuses.map((uni) => (
                  <option key={uni} value={uni} className="bg-white dark:bg-slate-900">
                    {uni}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Primary Navigation Links */}
          <nav className="hidden lg:flex items-center gap-1.5 shrink-0" aria-label="Primary Navigation">
            <button
              type="button"
              onClick={() => onNavigate('marketplace')}
              className={navLinkClass(
                activePage === 'marketplace' || activePage === 'storefront'
              )}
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
                <span
                  className={`ml-0.5 px-1.5 py-0.5 text-[11px] font-bold leading-none rounded-full tabular-nums ${
                    activePage === 'my-orders'
                      ? 'bg-amber-400 text-slate-950'
                      : 'bg-emerald-600 text-white'
                  }`}
                >
                  {activeOrderCount}
                </span>
              )}
            </button>

            {currentUser?.role === 'seller' || hasOwnedStores ? (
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
                className="px-3 py-1.5 text-[13px] font-semibold rounded-xl text-amber-950 bg-amber-300 hover:bg-amber-200 transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5"
              >
                <PlusCircle className="w-4 h-4" aria-hidden="true" />
                {t('navLaunchShop')}
              </button>
            )}
          </nav>

          {/* Account & Pro Controls */}
          <div className="hidden lg:flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() =>
                onOpenBadgeModal(currentUser?.role === 'seller' || hasOwnedStores ? 'seller' : 'buyer')
              }
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold rounded-xl bg-emerald-50 dark:bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-700 hover:bg-emerald-100 dark:hover:bg-emerald-500/25 transition-colors whitespace-nowrap shrink-0"
              title={t('badgeModalTitle')}
              aria-label={t('badgesBtnLabel')}
            >
              <Award className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
              <span className={currentUser ? 'hidden 2xl:inline' : ''}>{t('badgesBtnLabel')}</span>
            </button>

            <button
              type="button"
              onClick={onOpenProModal}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold rounded-xl bg-amber-100 dark:bg-amber-500/20 text-amber-900 dark:text-amber-300 border border-amber-300/70 dark:border-amber-500/40 hover:bg-amber-200 dark:hover:bg-amber-500/30 transition-colors whitespace-nowrap shrink-0"
            >
              <Crown className="w-3.5 h-3.5 text-amber-600 dark:text-amber-300" aria-hidden="true" />
              {t('proLabel')}
            </button>

            {currentUser ? (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    onOpenBadgeModal(
                      currentUser.role === 'seller' || hasOwnedStores ? 'seller' : 'buyer'
                    )
                  }
                  className="flex items-center gap-1.5 text-xs text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200/70 dark:hover:bg-slate-700/70 border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 rounded-xl transition-colors"
                  title={t('badgeModalTitle')}
                >
                  <UserCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
                  <span className="font-semibold text-slate-900 dark:text-white whitespace-nowrap max-w-[95px] truncate">
                    {currentUser.full_name}
                  </span>
                  {currentUser.is_student && (
                    <BadgeCheck
                      className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0"
                      aria-label={t('verifiedStudentEdu')}
                    />
                  )}
                  {userBadge && <BadgeChip badge={userBadge} language={language} compact />}
                </button>
                <button
                  type="button"
                  onClick={onLogout}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0"
                >
                  <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                  {t('logout')}
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => onOpenAuth('signin')}
                className="px-4 py-2 text-sm font-semibold text-white bg-emerald-600 rounded-xl hover:bg-emerald-700 transition-colors whitespace-nowrap shrink-0 shadow-xs"
              >
                {t('signInJoin')}
              </button>
            )}
          </div>

          {/* Mobile & Tablet Hamburger Trigger */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="lg:hidden p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {/* Mobile & Tablet Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-3 space-y-2">
            <div className="pb-2">
              <label
                htmlFor="mobile-campus-select"
                className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1"
              >
                {t('campusLabel')}
              </label>
              <select
                id="mobile-campus-select"
                value={selectedCampus}
                onChange={(e) => {
                  onSelectCampus(e.target.value);
                  setMobileMenuOpen(false);
                }}
                className="w-full px-3 py-2 text-xs font-semibold bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white"
              >
                <option value="All">{t('allCampuses')}</option>
                {availableCampuses.map((uni) => (
                  <option key={uni} value={uni}>
                    {uni}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={() => {
                onNavigate('marketplace');
                setMobileMenuOpen(false);
              }}
              className="w-full text-left px-3 py-2.5 text-sm font-semibold rounded-xl text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2"
            >
              <Compass className="w-4 h-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
              {t('navExplore')}
            </button>

            <button
              type="button"
              onClick={() => {
                onNavigate('my-orders');
                setMobileMenuOpen(false);
              }}
              className="w-full text-left px-3 py-2.5 text-sm font-semibold rounded-xl text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-between"
            >
              <span className="flex items-center gap-2">
                <Ticket className="w-4 h-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                {t('navMyOrders')}
              </span>
              {activeOrderCount > 0 && (
                <span className="px-2 py-0.5 text-xs font-bold rounded-full bg-emerald-600 text-white tabular-nums">
                  {activeOrderCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={handleSellerAction}
              className="w-full text-left px-3 py-2.5 text-sm font-semibold rounded-xl text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2"
            >
              <Sparkles className="w-4 h-4 text-amber-500" aria-hidden="true" />
              {currentUser?.role === 'seller' || hasOwnedStores
                ? t('navSellerPos')
                : t('navLaunchShop')}
            </button>

            <button
              type="button"
              onClick={() => {
                onOpenBadgeModal(
                  currentUser?.role === 'seller' || hasOwnedStores ? 'seller' : 'buyer'
                );
                setMobileMenuOpen(false);
              }}
              className="w-full text-left px-3 py-2.5 text-sm font-semibold rounded-xl text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-500/10 flex items-center gap-2"
            >
              <Award className="w-4 h-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
              {t('badgesBtnLabel')}
            </button>

            <button
              type="button"
              onClick={() => {
                onOpenProModal();
                setMobileMenuOpen(false);
              }}
              className="w-full text-left px-3 py-2.5 text-sm font-semibold rounded-xl text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-500/10 flex items-center gap-2"
            >
              <Crown className="w-4 h-4 text-amber-500" aria-hidden="true" />
              {t('upgradeProBtn')}
            </button>

            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
              {currentUser ? (
                <>
                  <div className="text-xs text-slate-600 dark:text-slate-300 flex flex-wrap items-center gap-1.5">
                    <span className="font-semibold text-slate-900 dark:text-white">
                      {currentUser.full_name}
                    </span>
                    <span>
                      · {currentUser.role === 'seller' ? t('roleSellerTitle') : t('roleBuyerTitle')}
                    </span>
                    {userBadge && <BadgeChip badge={userBadge} language={language} compact />}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onLogout();
                      setMobileMenuOpen(false);
                    }}
                    className="px-3 py-1.5 text-xs font-semibold text-rose-700 bg-rose-50 dark:bg-rose-950 dark:text-rose-300 rounded-lg"
                  >
                    {t('logout')}
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    onOpenAuth('signin');
                    setMobileMenuOpen(false);
                  }}
                  className="w-full px-4 py-2.5 text-sm font-semibold text-white bg-emerald-600 rounded-xl"
                >
                  {t('signInJoin')}
                </button>
              )}
            </div>
          </div>
        )}
      </header>
    </>
  );
}
