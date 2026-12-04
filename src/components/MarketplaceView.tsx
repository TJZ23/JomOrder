import {
  ArrowRight,
  Building2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Coffee,
  Crown,
  MapPin,
  PlusCircle,
  Search,
  ShieldCheck,
  ShoppingBag,
  Store as StoreIcon,
  Trophy,
} from 'lucide-react';import { useCallback, useEffect, useMemo, useState } from 'react';
import iiumLogo from '../assets/images/logos/iium.svg';
import mmuLogo from '../assets/images/logos/mmu.png';
import monashLogo from '../assets/images/logos/monash.svg';
import sunwayLogo from '../assets/images/logos/sunway.png';
import tarumtLogo from '../assets/images/logos/tarumt.png';
import taylorsLogo from '../assets/images/logos/taylors.svg';
import ucsiLogo from '../assets/images/logos/ucsi.png';
import ukmLogo from '../assets/images/logos/ukm.png';
import umLogo from '../assets/images/logos/um.png';
import umsLogo from '../assets/images/logos/ums.png';
import upmLogo from '../assets/images/logos/upm.png';
import upsiLogo from '../assets/images/logos/upsi.jpg';
import usmLogo from '../assets/images/logos/usm.svg';
import utmLogo from '../assets/images/logos/utm.png';
import utpLogo from '../assets/images/logos/utp.png';
import uitmLogo from '../assets/images/logos/uitm.svg';
import utarLogo from '../assets/images/logos/utar.png';
import uumLogo from '../assets/images/logos/uum.jpg';
import xmumLogo from '../assets/images/logos/xmum.svg';
import {
  getTranslation,
  translateOrderStatus,
  translateStoreCategory,
  translateVendorType,
} from '../data/i18n';
import { MALAYSIAN_UNIVERSITIES, UNIVERSITY_SECTOR_MAP } from '../data/seedData';
import type {
  AdSlotBooking,
  CustomUniversity,
  Language,
  Order,
  Product,
  Store,
  StoreCategory,
  UniversitySector,
  UserProfile,
  VendorType,
} from '../types/jomorder';
import {
  computeCampusLeaderboard,
  filterStores,
  formatBreakReturnLabel,
  formatRM,
  getAllCampuses,
  getTodayOperatingHoursLabel,
  getUniversitySector,
} from '../utils/commerce';
import { ProductImage } from './ProductImage';
import { FilterDropdown, type DropdownOption } from './FilterDropdown';
import { Button, Card } from './ui';

interface MarketplaceViewProps {
  stores: Store[];
  products: Product[];
  orders: Order[];
  customUniversities: CustomUniversity[];
  adBookings: AdSlotBooking[];
  language: Language;
  isSeller: boolean;
  currentUser: UserProfile | null;
  myOrders: Order[];
  sellerStore: Store | null;
  selectedCampus: string;
  onSelectCampus: (campus: string) => void;
  onVisitStore: (storeId: number) => void;
  onOpenCreateStore: () => void;
  onOpenRequestUniversity: () => void;
  onNavigateMyOrders: () => void;
  onOpenSellerPos: () => void;
}

const CATEGORY_FILTERS: Array<StoreCategory | 'All'> = [
  'All',
  'Campus Bites & Bakes',
  'Thrift & Vintage',
  'Crafts & Merch',
  'Gadgets & Dorm',
];

const VENDOR_TYPE_FILTERS: Array<VendorType | 'All'> = [
  'All',
  'Student Merchant',
  'Campus Partner / Cottage Business',
];

/** Real official university logo assets, keyed by campus name from seedData. */
const CAMPUS_LOGOS: Record<string, string> = {
  'Universiti Malaya (UM)': umLogo,
  'Universiti Teknologi MARA (UiTM)': uitmLogo,
  'Universiti Sains Malaysia (USM)': usmLogo,
  'Universiti Kebangsaan Malaysia (UKM)': ukmLogo,
  'Universiti Putra Malaysia (UPM)': upmLogo,
  'Universiti Teknologi Malaysia (UTM)': utmLogo,
  'Universiti Utara Malaysia (UUM)': uumLogo,
  'International Islamic University Malaysia (IIUM)': iiumLogo,
  'Universiti Malaysia Sabah (UMS)': umsLogo,
  'Universiti Pendidikan Sultan Idris (UPSI)': upsiLogo,
  'Universiti Tunku Abdul Rahman (UTAR)': utarLogo,
  'Sunway University': sunwayLogo,
  'Monash University Malaysia': monashLogo,
  "Taylor's University": taylorsLogo,
  'Multimedia University (MMU)': mmuLogo,
  'Tunku Abdul Rahman University (TAR UMT)': tarumtLogo,
  'UCSI University': ucsiLogo,
  'Universiti Teknologi PETRONAS (UTP)': utpLogo,
  'Xiamen University Malaysia (XMUM)': xmumLogo,
};

const PUBLIC_UNIVERSITIES = MALAYSIAN_UNIVERSITIES.filter(
  (uni) => UNIVERSITY_SECTOR_MAP[uni] === 'public'
);
const PRIVATE_UNIVERSITIES = MALAYSIAN_UNIVERSITIES.filter(
  (uni) => UNIVERSITY_SECTOR_MAP[uni] === 'private'
);

export function MarketplaceView({
  stores,
  products,
  orders,
  customUniversities,
  adBookings,
  language,
  isSeller,
  currentUser,
  myOrders,
  sellerStore,
  selectedCampus,
  onSelectCampus,
  onVisitStore,
  onOpenCreateStore,
  onOpenRequestUniversity,
  onNavigateMyOrders,
  onOpenSellerPos,
}: MarketplaceViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<StoreCategory | 'All'>('All');
  const [selectedVendorType, setSelectedVendorType] = useState<VendorType | 'All'>('All');
  const [selectedUniSector, setSelectedUniSector] = useState<'all' | UniversitySector>('all');
  const [campusStripExpanded, setCampusStripExpanded] = useState(false);
  const [campusSubTab, setCampusSubTab] = useState<'campuses' | 'leaderboard'>('campuses');

  const t = (key: Parameters<typeof getTranslation>[1]) => getTranslation(language, key);

  const allUniversities = useMemo(() => {
    const presetEntries = MALAYSIAN_UNIVERSITIES.map((name) => ({
      name,
      sector: UNIVERSITY_SECTOR_MAP[name],
      logoUrl: CAMPUS_LOGOS[name],
    }));
    const customEntries = customUniversities
      .filter((cu) => !MALAYSIAN_UNIVERSITIES.some((u) => u.toLowerCase() === cu.name.toLowerCase()))
      .map((cu) => ({
        name: cu.name,
        sector: cu.sector,
        logoUrl: cu.logo_url,
      }));
    return [...presetEntries, ...customEntries];
  }, [customUniversities]);

  const publicUniversitiesList = useMemo(
    () => allUniversities.filter((u) => u.sector === 'public'),
    [allUniversities]
  );
  const privateUniversitiesList = useMemo(
    () => allUniversities.filter((u) => u.sector === 'private'),
    [allUniversities]
  );

  const filteredStores = useMemo(() => {
    const base = filterStores(
      stores,
      products,
      searchQuery,
      selectedCategory,
      selectedCampus,
      selectedVendorType
    );
    if (selectedCampus !== 'All' || selectedUniSector === 'all') return base;
    return base.filter(
      (store) => getUniversitySector(store.campus, customUniversities) === selectedUniSector
    );
  }, [
    stores,
    products,
    searchQuery,
    selectedCategory,
    selectedCampus,
    selectedVendorType,
    selectedUniSector,
    customUniversities,
  ]);

  const visibleUniversities = useMemo(() => {
    if (selectedUniSector === 'all') return allUniversities;
    return allUniversities.filter((uni) => uni.sector === selectedUniSector);
  }, [allUniversities, selectedUniSector]);

  const availableCampuses = useMemo(
    () => getAllCampuses(stores, allUniversities.map((u) => u.name)),
    [stores, allUniversities]
  );

  const campusLeaderboard = useMemo(
    () => computeCampusLeaderboard(stores, orders, availableCampuses),
    [stores, orders, availableCampuses]
  );

  // Pro product-ad carousel: live bookings (7-day run) from Pro stores, rotating every 5 seconds
  const proAdItems = useMemo(() => {
    const now = Date.now();
    const runMs = 7 * 24 * 60 * 60 * 1000;
    return adBookings
      .filter((b) => now - new Date(b.posted_at).getTime() < runMs)
      .map((b) => {
        const store = stores.find((s) => s.id === b.store_id);
        const product = products.find((p) => p.id === b.product_id && p.store_id === b.store_id);
        return store && product && store.is_pro_member ? { booking: b, store, product } : null;
      })
      .filter((x): x is { booking: AdSlotBooking; store: Store; product: Product } => x !== null);
  }, [adBookings, stores, products]);
  const [proAdIndex, setProAdIndex] = useState(0);
  const [proAdDirection, setProAdDirection] = useState<'next' | 'prev'>('next');
  const goProAd = useCallback((delta: 1 | -1) => {
    setProAdDirection(delta === 1 ? 'next' : 'prev');
    setProAdIndex((prev) => (prev + delta + proAdItems.length) % proAdItems.length);
  }, [proAdItems.length]);
  useEffect(() => {
    if (proAdItems.length <= 1) return;
    const timer = window.setInterval(() => goProAd(1), 5000);
    return () => window.clearInterval(timer);
  }, [proAdItems.length, goProAd]);
  const activeAd = proAdItems.length > 0 ? proAdItems[proAdIndex % proAdItems.length] : null;

  // Live order carousel: signed-in user's own active orders (buyer or seller-buying),
  // rotating every 3 seconds with queue ETA info
  const liveOrders = useMemo(() => {
    const base = currentUser
      ? myOrders.filter(
          (o) =>
            (o.buyer_id === currentUser.id ||
              o.buyer_name === currentUser.full_name ||
              o.buyer_phone === currentUser.phone) &&
            (o.status === 'Pending Verification' ||
              o.status === 'Preparing' ||
              o.status === 'Ready for Pickup')
        )
      : orders.filter(
          (o) =>
            o.status === 'Pending Verification' ||
            o.status === 'Preparing' ||
            o.status === 'Ready for Pickup'
        );
    return base;
  }, [currentUser, myOrders, orders]);
  const [liveOrderIndex, setLiveOrderIndex] = useState(0);
  const [liveOrderDirection, setLiveOrderDirection] = useState<'next' | 'prev'>('next');
  const goLiveOrder = useCallback((delta: 1 | -1) => {
    setLiveOrderDirection(delta === 1 ? 'next' : 'prev');
    setLiveOrderIndex((prev) => (prev + delta + liveOrders.length) % liveOrders.length);
  }, [liveOrders.length]);
  useEffect(() => {
    if (liveOrders.length <= 1) return;
    const timer = window.setInterval(() => goLiveOrder(1), 3000);
    return () => window.clearInterval(timer);
  }, [liveOrders.length, goLiveOrder]);
  const activeLiveOrder =
    liveOrders.length > 0 ? liveOrders[liveOrderIndex % liveOrders.length] : null;
  const liveOrderStore = activeLiveOrder
    ? stores.find((s) => s.id === activeLiveOrder.store_id) ?? null
    : null;

  // Seller's own store snapshot for the store-status card
  const sellerStoreQueueCount = useMemo(
    () =>
      sellerStore
        ? orders.filter(
            (o) =>
              o.store_id === sellerStore.id &&
              (o.status === 'Pending Verification' || o.status === 'Preparing')
          ).length
        : 0,
    [orders, sellerStore]
  );

  // Nearest open stall suggestion when there are no live orders
  const nearestOpenStore = useMemo(() => {
    const open = stores.filter(
      (s) => (s.store_status ?? (s.is_open ? 'open' : 'paused')) === 'open'
    );
    return open.length > 0 ? open[0] : null;
  }, [stores]);

  const hasActiveFilters =
    searchQuery !== '' ||
    selectedCategory !== 'All' ||
    selectedVendorType !== 'All' ||
    selectedCampus !== 'All' ||
    selectedUniSector !== 'all';

  // Hero visual: current live ad creative is selected from bookings below

  return (
    <div className="pb-24 md:pb-16">
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 grad-brand" aria-hidden="true" />
        {/* Decorative texture: glow blobs + dot grid */}
        <div
          className="absolute -top-24 -right-24 w-96 h-96 rounded-full bg-amber-400/25 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="absolute top-1/2 -left-24 w-80 h-80 rounded-full bg-teal-300/20 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="absolute inset-0 opacity-[0.12] mix-blend-overlay"
          style={{
            backgroundImage:
              'radial-gradient(circle at 1px 1px, white 1px, transparent 0)',
            backgroundSize: '22px 22px',
          }}
          aria-hidden="true"
        />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 py-6 lg:py-8 text-white">
          {/* Center: big search bar as the hero anchor (drives the directory search) */}
          <div className="max-w-2xl mx-auto">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                document.getElementById('directory-grid')?.scrollIntoView({ behavior: 'smooth' });
              }}
              className="flex items-stretch gap-0 bg-white rounded-2xl shadow-2xl p-1.5"
            >
              <Search className="w-5 h-5 text-slate-400 self-center mx-3 shrink-0" aria-hidden="true" />
              <label htmlFor="hero-search" className="sr-only">
                {t('searchPlaceholder')}
              </label>
              <input
                id="hero-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t('searchPlaceholder')}
                className="flex-1 min-w-0 py-2.5 text-sm text-slate-900 bg-transparent focus:outline-none"
              />
              <Button variant="primary" className="!rounded-xl shrink-0" type="submit">
                {t('exploreLiveDrops')}
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Button>
            </form>

            {/* Quiet secondary links under the search bar */}
            <div className="mt-3 flex flex-wrap items-center justify-center gap-x-5 gap-y-1.5 text-xs font-bold">
              {isSeller ? (
                <button
                  type="button"
                  onClick={onOpenSellerPos}
                  className="inline-flex items-center gap-1.5 text-emerald-100 hover:text-white hover:gap-2.5 transition-all"
                >
                  <StoreIcon className="w-3.5 h-3.5" aria-hidden="true" />
                  {t('navSellerPos')}
                  <ArrowRight className="w-3 h-3" aria-hidden="true" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onOpenCreateStore}
                  className="inline-flex items-center gap-1.5 text-emerald-100 hover:text-white hover:gap-2.5 transition-all"
                >
                  <PlusCircle className="w-3.5 h-3.5" aria-hidden="true" />
                  {t('launchYourShop')}
                </button>
              )}
              <span className="w-1 h-1 rounded-full bg-white/40" aria-hidden="true" />
              <a href="#directory-grid" className="inline-flex items-center gap-1.5 text-emerald-100 hover:text-white hover:gap-2.5 transition-all">
                {t('campusHubTitle')}
                <ArrowRight className="w-3 h-3" aria-hidden="true" />
              </a>
            </div>
          </div>

          {/* Cards row: unified dark-glass tiles, equal height, 1/2/3 columns */}
          <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-3.5">
              {/* Pro product ad carousel — 7-day ad slots from Pro merchants, rotates every 5s */}
              {activeAd ? (
                <div className="relative rounded-3xl bg-white/10 backdrop-blur-md border border-amber-300/50 p-4 shadow-xl">
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-gradient-to-r from-amber-300 to-yellow-400 text-slate-950 text-[10px] font-extrabold tracking-wider">
                      <Crown className="w-3 h-3" aria-hidden="true" />
                      {t('proAdBadge')}
                    </span>
                    <span className="flex items-center gap-1.5" aria-hidden="true">
                      {proAdItems.map((item, i) => (
                        <button
                          key={`${item.booking.store_id}-${item.booking.product_id}`}
                          type="button"
                          onClick={() => {
                            setProAdDirection(i > proAdIndex % proAdItems.length ? 'next' : 'prev');
                            setProAdIndex(i);
                          }}
                          className={`h-1.5 rounded-full transition-all duration-300 ${
                            i === proAdIndex % proAdItems.length
                              ? 'w-5 bg-amber-400'
                              : 'w-1.5 bg-white/40 hover:bg-amber-300'
                          }`}
                          aria-label={`${t('heroAdDotLabel')} ${i + 1}`}
                        />
                      ))}
                    </span>
                  </div>

                  <div
                    key={`${activeAd.booking.store_id}-${activeAd.booking.product_id}-${proAdDirection}`}
                    className={`flex items-stretch gap-3.5 ${
                      proAdDirection === 'next' ? 'slide-left-enter' : 'slide-right-enter'
                    }`}
                  >
                    <div className="w-24 h-24 rounded-2xl overflow-hidden bg-slate-100 shrink-0">
                      <ProductImage
                        src={activeAd.product.image_url}
                        alt={activeAd.product.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => onVisitStore(activeAd.store.id)}
                      className="flex-1 min-w-0 text-left group/ad flex flex-col"
                    >
                      <div className="font-display text-base font-extrabold text-white leading-snug line-clamp-2 group-hover/ad:text-amber-300 transition-colors">
                        {activeAd.product.name}
                      </div>
                      <div className="text-[11px] text-emerald-100/80 font-semibold truncate mt-0.5">
                        {activeAd.store.store_name}
                      </div>
                      <div className="mt-auto flex items-center gap-2 pt-2">
                        <span className="px-2.5 py-1 rounded-lg bg-amber-400 text-slate-950 text-xs font-extrabold font-mono tabular-nums">
                          {formatRM(activeAd.product.price)}
                        </span>
                        <span className="text-[11px] font-extrabold text-amber-300 group-hover/ad:gap-2 inline-flex items-center gap-1.5 transition-all">
                          {t('heroAdShopNow')}
                          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                        </span>
                      </div>
                    </button>
                  </div>

                  {proAdItems.length > 1 && (
                    <>
                      <button
                        type="button"
                        onClick={() => goProAd(-1)}
                        className="absolute left-2.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-white/15 backdrop-blur border border-white/25 flex items-center justify-center text-white hover:bg-white/25 transition-all"
                        aria-label={t('heroAdPrev')}
                      >
                        <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => goProAd(1)}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-white/15 backdrop-blur border border-white/25 flex items-center justify-center text-white hover:bg-white/25 transition-all"
                        aria-label={t('heroAdNext')}
                      >
                        <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </>
                  )}
                </div>
              ) : null}

              {/* Seller's own store status card (sellers only) */}
              {isSeller && sellerStore && (
                <button
                  type="button"
                  onClick={onOpenSellerPos}
                  className="block w-full text-left rounded-3xl bg-white/10 backdrop-blur-md border border-white/20 p-4 shadow-xl group transition-all duration-200 ease-out hover:-translate-y-0.5 hover:border-emerald-300/50"
                >
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-emerald-200">
                      <StoreIcon className="w-3 h-3" aria-hidden="true" />
                      {t('heroYourStoreTitle')}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                        (sellerStore.store_status ?? (sellerStore.is_open ? 'open' : 'paused')) ===
                        'open'
                          ? 'bg-emerald-500 text-white'
                          : (sellerStore.store_status ?? 'paused') === 'paused'
                            ? 'bg-amber-400 text-slate-950'
                            : 'bg-rose-500 text-white'
                      }`}
                    >
                      {(sellerStore.store_status ?? (sellerStore.is_open ? 'open' : 'paused')) ===
                      'open'
                        ? t('statusOpenShort')
                        : (sellerStore.store_status ?? 'paused') === 'paused'
                          ? t('statusBreakShort')
                          : t('statusClosedShort')}
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="w-11 h-11 rounded-2xl bg-white/15 border border-white/25 text-white flex items-center justify-center font-display text-xs font-extrabold shrink-0">
                      {sellerStore.store_name.slice(0, 2).toUpperCase()}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-extrabold text-white truncate">
                        {sellerStore.store_name}
                      </div>
                      <div className="text-[11px] text-emerald-200 font-semibold mt-0.5">
                        {sellerStoreQueueCount > 0
                          ? `${sellerStoreQueueCount} ${t('heroStoreQueueSuffix')}`
                          : t('heroStoreNoQueue')}
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-emerald-200 group-hover:translate-x-1 transition-transform shrink-0" aria-hidden="true" />
                  </div>
                </button>
              )}

              {/* Live order status carousel — the user's own orders, rotates every 3s */}
              {activeLiveOrder && (
              <button
                type="button"
                onClick={onNavigateMyOrders}
                className="block w-full text-left rounded-3xl bg-white/10 backdrop-blur-md border border-white/20 p-4 shadow-xl group transition-all duration-200 ease-out hover:-translate-y-0.5 hover:border-emerald-300/50"
              >
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-emerald-200">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" aria-hidden="true" />
                    {isSeller ? t('heroMyBuyingTitle') : t('heroLiveOrdersTitle')}
                  </span>
                  {liveOrders.length > 1 && (
                    <span className="flex items-center gap-1" aria-hidden="true">
                      {liveOrders.map((o, i) => (
                        <span
                          key={o.id}
                          className={`h-1.5 rounded-full transition-all duration-300 ${
                            i === liveOrderIndex % liveOrders.length ? 'w-4 bg-emerald-400' : 'w-1.5 bg-white/30'
                          }`}
                        />
                      ))}
                    </span>
                  )}
                </div>

                <div
                  key={`${activeLiveOrder.id}-${liveOrderDirection}`}
                  className={`flex items-center gap-3 ${
                    liveOrderDirection === 'next' ? 'slide-left-enter' : 'slide-right-enter'
                  }`}
                >
                  <div className="px-3 py-1.5 rounded-2xl bg-amber-400 text-slate-950 text-center shrink-0">
                    <div className="text-[9px] font-extrabold uppercase tracking-wider">
                      {t('orderLabel')}
                    </div>
                    <div className="font-mono text-lg font-extrabold leading-none tabular-nums">
                      #{activeLiveOrder.id}
                    </div>
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-extrabold text-white flex items-center gap-1">
                      <MapPin className="w-3 h-3 text-amber-300 shrink-0" aria-hidden="true" />
                      <span className="truncate">{activeLiveOrder.pickup_spot}</span>
                    </div>
                    <div className="text-[11px] text-emerald-300 font-semibold mt-0.5">
                      {translateOrderStatus(language, activeLiveOrder.status)} ·{' '}
                      {t('queuePrefix')} #{activeLiveOrder.queue_number}
                      {liveOrderStore
                        ? ` · ~${Math.max(
                            liveOrderStore.base_prep_time_minutes,
                            activeLiveOrder.queue_number * liveOrderStore.base_prep_time_minutes
                          )}${t('prepShort')}`
                        : ''}
                    </div>
                  </div>
                  <span className="w-7 h-7 rounded-full bg-emerald-500 flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform">
                    <ShieldCheck className="w-4 h-4 text-white" />
                  </span>
                </div>

                {liveOrders.length > 1 && (
                  <span className="flex items-center justify-end gap-1 mt-2" aria-hidden="true">
                    <span
                      role="button"
                      tabIndex={-1}
                      onClick={(e) => {
                        e.stopPropagation();
                        goLiveOrder(-1);
                      }}
                      className="w-6 h-6 rounded-full bg-white/10 border border-white/20 flex items-center justify-center text-white/70 hover:text-white hover:bg-white/20 transition-all"
                    >
                      <ChevronLeft className="w-3 h-3" aria-hidden="true" />
                    </span>
                    <span
                      role="button"
                      tabIndex={-1}
                      onClick={(e) => {
                        e.stopPropagation();
                        goLiveOrder(1);
                      }}
                      className="w-6 h-6 rounded-full bg-white/10 border border-white/20 flex items-center justify-center text-white/70 hover:text-white hover:bg-white/20 transition-all"
                    >
                      <ChevronRight className="w-3 h-3" aria-hidden="true" />
                    </span>
                  </span>
                )}
              </button>
              )}

              {/* Suggestion card when the user has no live orders */}
              {!activeLiveOrder && (
                <button
                  type="button"
                  onClick={() => onVisitStore(nearestOpenStore?.id ?? stores[0]?.id)}
                  className="block w-full text-left rounded-3xl bg-slate-950/85 backdrop-blur border border-white/15 p-4 shadow-2xl group transition-all duration-200 ease-out hover:-translate-y-0.5"
                >
                  <div className="flex items-center gap-3 slide-left-enter">
                    <span className="w-9 h-9 rounded-full bg-emerald-500 flex items-center justify-center shrink-0">
                      <ShoppingBag className="w-4 h-4 text-white" aria-hidden="true" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-extrabold text-white">
                        {t('heroNoLiveOrdersTitle')}
                      </div>
                      <div className="text-[11px] text-emerald-300 font-semibold mt-0.5 truncate">
                        {nearestOpenStore
                          ? `${t('heroNearestStall')} ${nearestOpenStore.store_name}`
                          : t('heroNoLiveOrders')}
                      </div>
                    </div>
                    {nearestOpenStore && (
                      <ArrowRight className="w-4 h-4 text-emerald-300 group-hover:translate-x-1 transition-transform shrink-0" aria-hidden="true" />
                    )}
                  </div>
                </button>
              )}
            </div>

          {/* Campus Hub — a floating tail bar of the hero panel (creatively merged) */}
          <div className="mt-5">
            <Card className="shadow-xl">
              <button
                type="button"
                onClick={() => setCampusStripExpanded((prev) => !prev)}
                aria-expanded={campusStripExpanded}
                className="w-full flex items-center justify-between gap-3 px-5 py-3.5 text-left"
              >
                <span className="flex items-center gap-2.5 font-display text-base font-extrabold text-slate-900 dark:text-white">
                  <span className="w-8 h-8 rounded-xl bg-gradient-to-br from-amber-300 to-yellow-400 text-slate-950 flex items-center justify-center shrink-0">
                    <Trophy className="w-4 h-4" aria-hidden="true" />
                  </span>
                  {t('campusHubTitle')}
                  <span className="text-xs font-semibold text-slate-400 truncate hidden sm:inline">
                    ·{' '}
                    {selectedCampus === 'All'
                      ? `${t('allCampuses')} (${allUniversities.length})`
                      : selectedCampus.replace(/\s*\(.*\)$/, '')}
                  </span>
                </span>
                <ChevronDown
                  className={`w-4 h-4 text-slate-400 transition-transform ${campusStripExpanded ? 'rotate-180' : ''}`}
                  aria-hidden="true"
                />
              </button>

              {campusStripExpanded && (
                <div className="px-4 pb-4 space-y-4 slide-left-enter">
              {/* Sub-tabs: campuses grid / leaderboard */}
              <div className="flex items-center gap-2">
                {(
                  [
                    { id: 'campuses', label: t('campusLabel') },
                    { id: 'leaderboard', label: t('campusLeaderboardTitle') },
                  ] as const
                ).map((opt) => {
                  const active = campusSubTab === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setCampusSubTab(opt.id)}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all whitespace-nowrap ${
                        active
                          ? 'grad-brand text-white shadow-sm'
                          : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:border-emerald-400'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}

                {/* Public vs Private university filter (campuses view) */}
                {campusSubTab === 'campuses' && (
                  <div
                    className="ml-auto inline-flex items-center gap-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-full p-1"
                    role="group"
                    aria-label={t('campusLabel')}
                  >
                    {(
                      [
                        { id: 'all', label: t('uniSectorAll') },
                        { id: 'public', label: t('uniSectorPublic') },
                        { id: 'private', label: t('uniSectorPrivate') },
                      ] as const
                    ).map((opt) => {
                      const active = selectedUniSector === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => {
                            setSelectedUniSector(opt.id);
                            if (
                              opt.id !== 'all' &&
                              selectedCampus !== 'All' &&
                              getUniversitySector(selectedCampus, customUniversities) !== opt.id
                            ) {
                              onSelectCampus('All');
                            }
                          }}
                          className={`px-3 py-1 rounded-full text-[11px] font-bold transition-all whitespace-nowrap ${
                            active
                              ? 'grad-brand text-white shadow-xs'
                              : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {campusSubTab === 'campuses' ? (
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedUniSector('all');
                      onSelectCampus('All');
                    }}
                    className={`group flex items-center gap-2.5 pl-2 pr-4 py-2 rounded-2xl border-2 transition-all ${
                      selectedCampus === 'All' && selectedUniSector === 'all'
                        ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/50 shadow-sm'
                        : 'border-transparent bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-emerald-300'
                    }`}
                  >
                    <span className="w-10 h-10 rounded-xl grad-brand text-white flex items-center justify-center font-display text-[11px] font-extrabold shrink-0">
                      ALL
                    </span>
                    <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
                      {t('allCampuses')}
                    </span>
                  </button>

                  {visibleUniversities.map((uni) => {
                    const active = selectedCampus === uni.name;
                    const isPublic = uni.sector === 'public';
                    return (
                      <button
                        key={uni.name}
                        type="button"
                        onClick={() => onSelectCampus(active ? 'All' : uni.name)}
                        title={uni.name}
                        className={`group flex items-center gap-2.5 pl-2 pr-3.5 py-2 rounded-2xl border-2 transition-all text-left ${
                          active
                            ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/50 shadow-sm'
                            : 'border-transparent bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-emerald-300'
                        }`}
                      >
                        <span className="w-12 h-12 bg-white rounded-xl border border-slate-100 dark:border-slate-800 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform overflow-hidden p-1">
                          <img
                            src={uni.logoUrl}
                            alt=""
                            loading="lazy"
                            className="w-full h-full object-contain object-center"
                          />
                        </span>
                        <div className="min-w-0 flex flex-col items-start gap-0.5">
                          <span className="text-xs font-bold text-slate-700 dark:text-slate-200 max-w-[125px] truncate">
                            {uni.name.replace(/\s*\(.*\)$/, '')}
                          </span>
                          <span
                            className={`px-1.5 py-0.5 rounded-md text-[10px] font-extrabold leading-none ${
                              isPublic
                                ? 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-300'
                                : 'bg-indigo-100 dark:bg-indigo-500/20 text-indigo-800 dark:text-indigo-300'
                            }`}
                          >
                            {isPublic ? t('uniSectorPublicBadge') : t('uniSectorPrivateBadge')}
                          </span>
                        </div>
                      </button>
                    );
                  })}

                  <button
                    type="button"
                    onClick={onOpenRequestUniversity}
                    className="flex items-center gap-2 px-4 py-3 rounded-2xl border-2 border-dashed border-emerald-400/70 dark:border-emerald-600/70 bg-emerald-50/50 dark:bg-emerald-950/30 hover:bg-emerald-100/70 dark:hover:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 transition-all"
                  >
                    <PlusCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span className="text-xs font-extrabold whitespace-nowrap">
                      {t('requestUniBtn')}
                    </span>
                  </button>
                </div>
              ) : (
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
                  <div className="grid grid-cols-12 gap-2 px-3 py-2 text-[10px] font-bold uppercase tracking-wider text-slate-400 bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800">
                    <div className="col-span-5">{t('leaderboardColCampus')}</div>
                    <div className="col-span-2 text-center">{t('leaderboardColVendors')}</div>
                    <div className="col-span-2 text-center">{t('leaderboardColQueue')}</div>
                    <div className="col-span-3 text-right">{t('leaderboardColWeekly')}</div>
                  </div>
                  <div className="divide-y divide-slate-100 dark:divide-slate-800">
                    {campusLeaderboard.map((entry, idx) => {
                      const isSelected = selectedCampus === entry.campus;
                      return (
                        <button
                          key={entry.campus}
                          type="button"
                          onClick={() => onSelectCampus(isSelected ? 'All' : entry.campus)}
                          className={`w-full grid grid-cols-12 gap-2 px-3 py-2 text-xs items-center text-left transition-colors ${
                            isSelected
                              ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-200'
                              : 'hover:bg-slate-50 dark:hover:bg-slate-800/60 text-slate-700 dark:text-slate-200'
                          }`}
                        >
                          <div className="col-span-5 flex items-center gap-2 min-w-0">
                            <span
                              className={`w-5 h-5 rounded-md font-mono text-[10px] font-extrabold flex items-center justify-center shrink-0 ${
                                idx === 0
                                  ? 'bg-amber-400 text-slate-950'
                                  : idx === 1
                                    ? 'bg-slate-200 text-slate-900'
                                    : idx === 2
                                      ? 'bg-amber-700 text-amber-100'
                                      : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                              }`}
                            >
                              {idx + 1}
                            </span>
                            <span className="font-bold truncate">{entry.short_name}</span>
                            {getUniversitySector(entry.campus, customUniversities) && (
                              <span
                                className={`px-1.5 py-0.5 rounded text-[9px] font-extrabold shrink-0 ${
                                  getUniversitySector(entry.campus, customUniversities) === 'public'
                                    ? 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-300'
                                    : 'bg-indigo-100 dark:bg-indigo-500/20 text-indigo-800 dark:text-indigo-300'
                                }`}
                              >
                                {getUniversitySector(entry.campus, customUniversities) === 'public'
                                  ? t('uniSectorPublicBadge')
                                  : t('uniSectorPrivateBadge')}
                              </span>
                            )}
                          </div>
                          <div className="col-span-2 text-center font-mono tabular-nums">
                            {entry.active_vendors}
                          </div>
                          <div className="col-span-2 text-center font-mono font-bold text-amber-600 dark:text-amber-400 tabular-nums">
                            {entry.active_queue_orders}
                          </div>
                          <div className="col-span-3 text-right font-mono font-bold tabular-nums">
                            {formatRM(entry.weekly_gmv_rm)}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
            </Card>
          </div>
        </div>
      </section>

      {/* Directory: combined filter bar + store grid */}
      <section id="directory-grid" className="max-w-7xl mx-auto px-4 sm:px-6 pt-6">
        <div className="mb-4">
          <h2 className="font-display text-2xl font-extrabold text-slate-900 dark:text-white">
            {t('directoryTitle')}
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            {t('directorySubtitle')}
          </p>
        </div>

        {/* Combined filter bar: search + campus + vendor type + category in one row */}
        <div className="flex flex-wrap items-center gap-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-2 shadow-xs">
          {/* Search */}
          <div className="relative flex-1 min-w-[180px]">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <label htmlFor="store-search" className="sr-only">
              {t('searchPlaceholder')}
            </label>
            <input
              id="store-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t('searchPlaceholder')}
              className="w-full pl-9 pr-3 py-2.5 text-sm bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-transparent focus:border-emerald-400 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
            />
          </div>

          {/* Campus dropdown (custom listbox, opens downward, stays in bounds) */}
          <FilterDropdown
            id="campus-filter"
            label={t('campusLabel')}
            value={selectedCampus}
            onChange={(v) => onSelectCampus(v)}
            maxWidthClass="max-w-[200px]"
            options={[
              { value: 'All', label: t('allCampuses') },
              ...publicUniversitiesList.map((uni) => ({
                value: uni.name,
                label: uni.name,
                group: t('uniSectorPublic'),
              })),
              ...privateUniversitiesList.map((uni) => ({
                value: uni.name,
                label: uni.name,
                group: t('uniSectorPrivate'),
              })),
            ]}
          />

          {/* Vendor type dropdown (custom listbox) */}
          <FilterDropdown
            id="vendor-type-filter"
            label={t('vendorTypeLabel')}
            value={selectedVendorType}
            onChange={(v) => setSelectedVendorType(v as VendorType | 'All')}
            maxWidthClass="max-w-[170px]"
            options={VENDOR_TYPE_FILTERS.map((vt) => ({
              value: vt as string,
              label:
                vt === 'All'
                  ? t('vendorTypeAll')
                  : vt === 'Student Merchant'
                    ? t('vendorTypeStudent')
                    : t('vendorTypeCottage'),
            }))}
          />

          {/* Category pills */}
          <div
            className="flex flex-wrap items-center gap-1.5"
            role="group"
            aria-label={t('categoryLabel')}
          >
            {CATEGORY_FILTERS.map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3 py-2 text-xs font-bold rounded-full transition-all whitespace-nowrap ${
                    active
                      ? 'grad-brand text-white shadow-sm'
                      : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:border-emerald-400 hover:text-emerald-700 dark:hover:text-emerald-300 border border-transparent'
                  }`}
                >
                  {cat === 'All' ? t('categoryAll') : translateStoreCategory(language, cat)}
                </button>
              );
            })}
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedCategory('All');
                setSelectedVendorType('All');
                setSelectedUniSector('all');
                onSelectCampus('All');
              }}
              className="px-3 py-2 text-xs font-semibold text-rose-600 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-full transition-colors ml-auto"
            >
              {t('showAllVendorsBtn')}
            </button>
          )}
        </div>

        {/* Store grid */}
        {filteredStores.length === 0 ? (
          <Card className="mt-6 p-10 text-center">
            <StoreIcon className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto mb-3" aria-hidden="true" />
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              {t('noMatchingVendors')}
            </h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-md mx-auto">
              {t('noMatchingVendorsDesc')}
            </p>
          </Card>
        ) : (
          <div className="mt-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredStores.map((store) => {
              const storeProducts = products.filter((p) => p.store_id === store.id);
              const previewProducts = storeProducts.slice(0, 2);
              const startingPrice =
                storeProducts.length > 0 ? Math.min(...storeProducts.map((p) => p.price)) : 0;

              return (
                <article
                  key={store.id}
                  className="group bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl overflow-hidden hover:border-emerald-400 dark:hover:border-emerald-500 hover:shadow-lg transition-all duration-200 flex flex-col"
                >
                  {/* Product mosaic */}
                  <button
                    type="button"
                    onClick={() => onVisitStore(store.id)}
                    className="block w-full grid grid-cols-2 gap-1.5 bg-slate-100 dark:bg-slate-800 p-1.5 h-40 text-left"
                    aria-label={`${t('enterShop')} · ${store.store_name}`}
                  >
                    {previewProducts.length > 0 ? (
                      previewProducts.map((item) => (
                        <div
                          key={item.id}
                          className="relative rounded-2xl overflow-hidden bg-white dark:bg-slate-900"
                        >
                          <ProductImage
                            src={item.image_url}
                            alt={item.name}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                        </div>
                      ))
                    ) : (
                      <div className="col-span-2 flex items-center justify-center text-xs text-slate-500 dark:text-slate-400">
                        {t('newVendorMenuSoon')}
                      </div>
                    )}
                  </button>

                  <div className="p-5 flex flex-col flex-1 gap-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold uppercase tracking-wide text-emerald-700 dark:text-emerald-400 truncate">
                        {translateStoreCategory(language, store.category)}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-bold whitespace-nowrap shrink-0 ${
                          (store.store_status ?? (store.is_open ? 'open' : 'paused')) === 'open'
                            ? 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-300'
                            : store.store_status === 'closed'
                              ? 'bg-rose-100 dark:bg-rose-500/20 text-rose-700 dark:text-rose-300'
                              : 'bg-amber-100 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300'
                        }`}
                      >
                        {store.store_status === 'closed'
                          ? t('statusClosedShort')
                          : store.is_open
                            ? t('statusOpenShort')
                            : t('statusBreakShort')}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <h3 className="font-display text-lg font-extrabold text-slate-900 dark:text-white leading-snug">
                        {store.store_name}
                      </h3>
                      {store.is_pro_member && (
                        <Crown
                          className="w-4 h-4 text-amber-500 shrink-0"
                          aria-label={t('proVerifiedLabel')}
                        />
                      )}
                    </div>

                    <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-1">
                      {store.tagline}
                    </p>

                    {/* Operating hours / break return time */}
                    {(() => {
                      const cardStatus =
                        store.store_status ?? (store.is_open ? 'open' : 'paused');
                      const hoursText = getTodayOperatingHoursLabel(store, language);
                      const breakText =
                        cardStatus === 'paused' ? formatBreakReturnLabel(store, language) : '';
                      if (!hoursText && !breakText) return null;
                      return (
                        <div className="text-[11px] leading-relaxed space-y-0.5">
                          {hoursText && (
                            <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                              <Clock className="w-3 h-3 shrink-0 text-emerald-500" aria-hidden="true" />
                              <span className="truncate">{hoursText}</span>
                            </div>
                          )}
                          {breakText && (
                            <div className="flex items-center gap-1.5 text-amber-700 dark:text-amber-400">
                              <Coffee className="w-3 h-3 shrink-0" aria-hidden="true" />
                              <span className="truncate">{breakText}</span>
                            </div>
                          )}
                        </div>
                      );
                    })()}

                    <div className="mt-auto pt-2 flex items-center justify-between gap-3">
                      <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                        {storeProducts.length > 0 ? (
                          <>
                            {t('fromPrice')}{' '}
                            <span className="font-bold text-slate-900 dark:text-white font-mono text-sm">
                              {formatRM(startingPrice)}
                            </span>
                          </>
                        ) : (
                          <span className="text-[11px]">{store.campus}</span>
                        )}
                      </div>
                      <Button size="sm" onClick={() => onVisitStore(store.id)}>
                        {t('enterShop')}
                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </Button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
