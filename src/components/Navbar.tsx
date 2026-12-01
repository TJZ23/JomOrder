import {
  BadgeCheck,
  LogOut,
  Menu,
  PlusCircle,
  RotateCcw,
  ShoppingBag,
  Store as StoreIcon,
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
    `px-3 py-1.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
      isActive
        ? 'bg-emerald-50 text-emerald-800'
        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
    }`;

  return (
    <>
      {/* Persistent Judge 1-Click Demo Switcher Strip */}
      <div className="bg-slate-900 text-slate-200 border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2 sm:py-1.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            <span className="text-xs font-semibold text-amber-400 whitespace-nowrap mr-1">
              Demo Switcher
            </span>
            <span className="text-slate-600 hidden sm:inline" aria-hidden="true">
              |
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => onSwitchDemoUser('user-sarah')}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  currentUser?.id === 'user-sarah'
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white'
                }`}
              >
                Seller: Auntie Sarah
              </button>
              <button
                type="button"
                onClick={() => onSwitchDemoUser('user-hafiz')}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  currentUser?.id === 'user-hafiz'
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white'
                }`}
              >
                Seller: Hafiz
              </button>
              <button
                type="button"
                onClick={() => onSwitchDemoUser('user-ali')}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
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
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  currentUser === null
                    ? 'bg-amber-600 text-white'
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white'
                }`}
              >
                Log Out / New User
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={onResetDemoData}
            className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-white transition-colors whitespace-nowrap shrink-0"
            title="Restore pre-loaded Malaysian demo stores and orders"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            Reset Demo
          </button>
        </div>
      </div>

      {/* Main Sticky Top Navigation Bar */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-15 flex items-center justify-between gap-6">
          {/* Zone 1: Brand Wordmark */}
          <button
            type="button"
            onClick={() => onNavigate('marketplace')}
            className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 rounded-lg"
          >
            <span className="w-8 h-8 rounded-lg bg-emerald-600 text-white flex items-center justify-center font-display font-extrabold text-sm shadow-xs">
              JO
            </span>
            <span className="font-display text-lg font-extrabold tracking-tight text-slate-900">
              JomOrder
            </span>
          </button>

          {/* Zone 2: Primary Navigation Links */}
          <nav className="hidden md:flex items-center gap-2" aria-label="Primary Navigation">
            <button
              type="button"
              onClick={() => onNavigate('marketplace')}
              className={navLinkClass(
                activePage === 'marketplace' || activePage === 'storefront'
              )}
            >
              <StoreIcon className="w-4 h-4" aria-hidden="true" />
              Explore Shops
            </button>

            <button
              type="button"
              onClick={() => onNavigate('my-orders')}
              className={navLinkClass(activePage === 'my-orders')}
            >
              <ShoppingBag className="w-4 h-4" aria-hidden="true" />
              My Orders
              {activeOrderCount > 0 && (
                <span className="ml-1 px-1.5 py-0.5 text-[11px] font-semibold leading-none rounded-md bg-emerald-600 text-white tabular-nums">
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
                Seller Dashboard
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSellerAction}
                className="px-3 py-1.5 text-sm font-medium rounded-lg text-amber-800 bg-amber-50 hover:bg-amber-100 transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5"
              >
                <PlusCircle className="w-4 h-4" aria-hidden="true" />
                + Open a Shop
              </button>
            )}
          </nav>

          {/* Zone 3: Auth & Account Controls */}
          <div className="hidden md:flex items-center gap-3 shrink-0">
            {currentUser ? (
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-2 text-xs text-slate-700 bg-slate-100 px-3 py-1.5 rounded-lg">
                  <UserCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" aria-hidden="true" />
                  <span className="font-semibold text-slate-900 whitespace-nowrap">
                    {currentUser.full_name}
                  </span>
                  {currentUser.is_verified && (
                    <BadgeCheck
                      className="w-3.5 h-3.5 text-emerald-600 shrink-0"
                      aria-label="Verified Account"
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
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0"
                >
                  <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                  Logout
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => onOpenAuth('signin')}
                className="px-4 py-2 text-sm font-semibold text-white bg-emerald-600 rounded-lg hover:bg-emerald-700 transition-colors whitespace-nowrap shrink-0 shadow-xs"
              >
                Sign In / Register
              </button>
            )}
          </div>

          {/* Mobile Hamburger Trigger */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="md:hidden p-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100"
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
              className="w-full text-left px-3 py-2.5 text-sm font-medium rounded-lg text-slate-800 hover:bg-slate-100 flex items-center gap-2"
            >
              <StoreIcon className="w-4 h-4 text-emerald-600" aria-hidden="true" />
              Explore Shops
            </button>

            <button
              type="button"
              onClick={() => {
                onNavigate('my-orders');
                setMobileMenuOpen(false);
              }}
              className="w-full text-left px-3 py-2.5 text-sm font-medium rounded-lg text-slate-800 hover:bg-slate-100 flex items-center justify-between"
            >
              <span className="flex items-center gap-2">
                <ShoppingBag className="w-4 h-4 text-emerald-600" aria-hidden="true" />
                My Orders
              </span>
              {activeOrderCount > 0 && (
                <span className="px-2 py-0.5 text-xs font-semibold rounded-md bg-emerald-600 text-white tabular-nums">
                  {activeOrderCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={handleSellerAction}
              className="w-full text-left px-3 py-2.5 text-sm font-medium rounded-lg text-slate-800 hover:bg-slate-100 flex items-center gap-2"
            >
              <PlusCircle className="w-4 h-4 text-amber-600" aria-hidden="true" />
              {currentUser?.role === 'seller' || hasOwnedStores
                ? 'Seller Dashboard'
                : '+ Open a Shop'}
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
                  className="w-full px-4 py-2.5 text-sm font-semibold text-white bg-emerald-600 rounded-lg"
                >
                  Sign In / Register
                </button>
              )}
            </div>
          </div>
        )}
      </header>
    </>
  );
}
