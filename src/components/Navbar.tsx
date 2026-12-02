import {
  BadgeCheck,
  Compass,
  LogOut,
  Menu,
  PlusCircle,
  RotateCcw,
  Sparkles,
  Ticket,
  UserCheck,
  X,
} from 'lucide-react';
import { useState } from 'react';
import type { ActivePage, UserProfile } from '../types/jomorder';

interface NavbarProps {
  activePage: ActivePage;
  currentUser: UserProfile | null;
  activeOrderCount: number;
  hasOwnedStores: boolean;
  onNavigate: (page: ActivePage) => void;
  onOpenAuth: (initialMode?: 'signin' | 'signup') => void;
  onOpenCreateStore: () => void;
  onSwitchDemoUser: (userId: string | null) => void;
  onLogout: () => void;
  onResetDemoData: () => void;
}

export function Navbar({
  activePage,
  currentUser,
  activeOrderCount,
  hasOwnedStores,
  onNavigate,
  onOpenAuth,
  onOpenCreateStore,
  onSwitchDemoUser,
  onLogout,
  onResetDemoData,
}: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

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
    `px-3.5 py-2 text-sm font-semibold rounded-xl transition-all whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
      isActive
        ? 'bg-emerald-600 text-white shadow-xs'
        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
    }`;

  return (
    <>
      {/* Persistent Judge 1-Click Demo Switcher Strip */}
      <div className="bg-slate-900/95 backdrop-blur-md text-slate-200 border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2 sm:py-1.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            <span className="text-xs font-bold text-amber-400 whitespace-nowrap mr-1">
              Demo Switcher
            </span>
            <span className="text-slate-700 hidden sm:inline" aria-hidden="true">
              |
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => onSwitchDemoUser('user-chloe')}
                className={`px-2.5 py-1 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                  currentUser?.id === 'user-chloe'
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white'
                }`}
              >
                Creator: Chloe
              </button>
              <button
                type="button"
                onClick={() => onSwitchDemoUser('user-hafiz')}
                className={`px-2.5 py-1 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                  currentUser?.id === 'user-hafiz'
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white'
                }`}
              >
                Creator: Hafiz
              </button>
              <button
                type="button"
                onClick={() => onSwitchDemoUser('user-ali')}
                className={`px-2.5 py-1 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                  currentUser?.id === 'user-ali'
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white'
                }`}
              >
                Buyer: Ali
              </button>
              <button
                type="button"
                onClick={() => onSwitchDemoUser(null)}
                className={`px-2.5 py-1 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                  currentUser === null
                    ? 'bg-amber-500 text-slate-950 font-semibold'
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white'
                }`}
              >
                Guest Buyer
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={onResetDemoData}
            className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-white transition-colors whitespace-nowrap shrink-0"
            title="Restore pre-loaded campus demo data"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            Reset Demo
          </button>
        </div>
      </div>

      {/* Sticky Glassmorphism Top Navigation Bar */}
      <header className="sticky top-0 z-40 bg-white/85 backdrop-blur-md border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          {/* Brand Wordmark */}
          <button
            type="button"
            onClick={() => onNavigate('marketplace')}
            className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 rounded-xl"
          >
            <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-800 via-emerald-600 to-emerald-500 text-white flex items-center justify-center font-display font-extrabold text-sm shadow-sm">
              JO
            </span>
            <div className="flex items-center gap-2">
              <span className="font-display text-lg font-extrabold tracking-tight text-slate-900">
                JomOrder Pro
              </span>
              <span className="hidden sm:inline-flex items-center px-2 py-0.5 text-[10px] font-bold rounded-full bg-gradient-to-r from-emerald-600 to-emerald-500 text-white">
                v4.0
              </span>
            </div>
          </button>

          {/* Primary Navigation Links */}
          <nav className="hidden md:flex items-center gap-2" aria-label="Primary Navigation">
            <button
              type="button"
              onClick={() => onNavigate('marketplace')}
              className={navLinkClass(
                activePage === 'marketplace' || activePage === 'storefront'
              )}
            >
              <Compass className="w-4 h-4" aria-hidden="true" />
              Explore Drops
            </button>

            <button
              type="button"
              onClick={() => onNavigate('my-orders')}
              className={navLinkClass(activePage === 'my-orders')}
            >
              <Ticket className="w-4 h-4" aria-hidden="true" />
              My Pass / Orders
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
                Creator Studio
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSellerAction}
                className="px-3.5 py-2 text-sm font-semibold rounded-xl text-amber-900 bg-amber-100 hover:bg-amber-200 transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5"
              >
                <PlusCircle className="w-4 h-4" aria-hidden="true" />
                Launch a Drop
              </button>
            )}
          </nav>

          {/* Account Controls */}
          <div className="hidden md:flex items-center gap-2.5 shrink-0">
            {currentUser ? (
              <div className="flex items-center gap-2.5">
                <div className="flex items-center gap-2 text-xs text-slate-700 bg-slate-100/90 border border-slate-200 px-3 py-1.5 rounded-xl">
                  <UserCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" aria-hidden="true" />
                  <span className="font-semibold text-slate-900 whitespace-nowrap">
                    {currentUser.full_name}
                  </span>
                  {currentUser.is_student_email && (
                    <BadgeCheck
                      className="w-3.5 h-3.5 text-emerald-600 shrink-0"
                      aria-label="Verified .edu.my Student"
                    />
                  )}
                  <span aria-hidden="true" className="text-slate-400">
                    ·
                  </span>
                  <span className="capitalize text-slate-600 font-medium whitespace-nowrap">
                    {currentUser.role}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={onLogout}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0"
                >
                  <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                  Logout
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => onOpenAuth('signin')}
                className="px-4 py-2 text-sm font-semibold text-white bg-emerald-600 rounded-xl hover:bg-emerald-700 transition-colors whitespace-nowrap shrink-0 shadow-xs"
              >
                Sign In / Join
              </button>
            )}
          </div>

          {/* Mobile Hamburger Trigger */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="md:hidden p-2 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-2">
            <button
              type="button"
              onClick={() => {
                onNavigate('marketplace');
                setMobileMenuOpen(false);
              }}
              className="w-full text-left px-3 py-2.5 text-sm font-semibold rounded-xl text-slate-800 hover:bg-slate-100 flex items-center gap-2"
            >
              <Compass className="w-4 h-4 text-emerald-600" aria-hidden="true" />
              Explore Drops
            </button>

            <button
              type="button"
              onClick={() => {
                onNavigate('my-orders');
                setMobileMenuOpen(false);
              }}
              className="w-full text-left px-3 py-2.5 text-sm font-semibold rounded-xl text-slate-800 hover:bg-slate-100 flex items-center justify-between"
            >
              <span className="flex items-center gap-2">
                <Ticket className="w-4 h-4 text-emerald-600" aria-hidden="true" />
                My Pass / Orders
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
              className="w-full text-left px-3 py-2.5 text-sm font-semibold rounded-xl text-slate-800 hover:bg-slate-100 flex items-center gap-2"
            >
              <Sparkles className="w-4 h-4 text-amber-600" aria-hidden="true" />
              {currentUser?.role === 'seller' || hasOwnedStores
                ? 'Creator Studio'
                : 'Launch a Drop'}
            </button>

            <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
              {currentUser ? (
                <>
                  <div className="text-xs text-slate-600">
                    <span className="font-semibold text-slate-900">{currentUser.full_name}</span>{' '}
                    · <span className="capitalize">{currentUser.role}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onLogout();
                      setMobileMenuOpen(false);
                    }}
                    className="px-3 py-1.5 text-xs font-semibold text-rose-700 bg-rose-50 rounded-lg"
                  >
                    Logout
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
                  Sign In / Join
                </button>
              )}
            </div>
          </div>
        )}
      </header>
    </>
  );
}
