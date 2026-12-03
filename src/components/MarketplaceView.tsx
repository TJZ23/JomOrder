import {
  ArrowRight,
  BarChart3,
  Building2,
  ChevronDown,
  Crown,
  MapPin,
  PlusCircle,
  Search,
  ShieldCheck,
  Store as StoreIcon,
  TrendingUp,
  Trophy,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import sunwayLogo from '../assets/images/logos/sunway.png';
import taylorsLogo from '../assets/images/logos/taylors.svg';
import umLogo from '../assets/images/logos/um.png';
import usmLogo from '../assets/images/logos/usm.svg';
import uitmLogo from '../assets/images/logos/uitm.svg';
import utarLogo from '../assets/images/logos/utar.png';
import {
  getTranslation,
  translateStoreCategory,
  translateVendorType,
  translateWeekday,
} from '../data/i18n';
import { MALAYSIAN_UNIVERSITIES } from '../data/seedData';
import type { Language, Order, Product, Store, StoreCategory, VendorType } from '../types/jomorder';
import {
  aggregateWeeklySales,
  computeCampusLeaderboard,
  filterStores,
  formatRM,
  getAllCampuses,
} from '../utils/commerce';
import { ProductImage } from './ProductImage';
import { Button, Card } from './ui';

interface MarketplaceViewProps {
  stores: Store[];
  products: Product[];
  orders: Order[];
  language: Language;
  selectedCampus: string;
  onSelectCampus: (campus: string) => void;
  onVisitStore: (storeId: number) => void;
  onOpenCreateStore: () => void;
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

/** Real university logo assets, keyed by campus name from seedData. */
const CAMPUS_LOGOS: Record<string, string> = {
  'Universiti Malaya (UM)': umLogo,
  'Universiti Teknologi MARA (UiTM)': uitmLogo,
  'Universiti Tunku Abdul Rahman (UTAR)': utarLogo,
  'Sunway University / Monash': sunwayLogo,
  "Taylor's University": taylorsLogo,
  'Universiti Sains Malaysia (USM)': usmLogo,
};

export function MarketplaceView({
  stores,
  products,
  orders,
  language,
  selectedCampus,
  onSelectCampus,
  onVisitStore,
  onOpenCreateStore,
}: MarketplaceViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<StoreCategory | 'All'>('All');
  const [selectedVendorType, setSelectedVendorType] = useState<VendorType | 'All'>('All');
  const [leaderboardOpen, setLeaderboardOpen] = useState(false);

  const t = (key: Parameters<typeof getTranslation>[1]) => getTranslation(language, key);

  const filteredStores = useMemo(
    () =>
      filterStores(
        stores,
        products,
        searchQuery,
        selectedCategory,
        selectedCampus,
        selectedVendorType
      ),
    [stores, products, searchQuery, selectedCategory, selectedCampus, selectedVendorType]
  );

  const availableCampuses = useMemo(
    () => getAllCampuses(stores, MALAYSIAN_UNIVERSITIES),
    [stores]
  );

  const campusLeaderboard = useMemo(
    () => computeCampusLeaderboard(stores, orders, availableCampuses),
    [stores, orders, availableCampuses]
  );

  const weeklySales = useMemo(
    () => aggregateWeeklySales(stores, selectedCampus),
    [stores, selectedCampus]
  );
  const maxWeeklySale = Math.max(100, ...weeklySales.map((d) => d.amount_rm));
  const totalWeeklyRevenue = weeklySales.reduce((sum, d) => sum + d.amount_rm, 0);
  const peakDayPoint = weeklySales.reduce(
    (best, cur) => (cur.amount_rm > best.amount_rm ? cur : best),
    weeklySales[0] ?? { day: 'Fri', amount_rm: 0 }
  );

  const hasActiveFilters =
    searchQuery !== '' || selectedCategory !== 'All' || selectedVendorType !== 'All' || selectedCampus !== 'All';

  // Hero visual: two real product photos from an open store
  const heroStore = useMemo(() => stores[0], [stores]);
  const heroPreviewProducts = useMemo(() => {
    if (!heroStore) return [];
    return products
      .filter((p) => p.store_id === heroStore.id && p.stock > 0)
      .sort((a, b) => b.price - a.price)
      .slice(0, 2);
  }, [heroStore, products]);
  const heroStoreName = heroStore?.store_name ?? '';

  const selectClass =
    'px-3 py-2.5 text-sm font-semibold bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-2xl focus:outline-none focus:ring-2 focus:ring-emerald-500 max-w-[190px]';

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

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 py-12 lg:py-16 text-white">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
            {/* Left: copy + CTAs */}
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/15 backdrop-blur border border-white/25 text-xs font-bold mb-5">
                <ShieldCheck className="w-3.5 h-3.5 text-amber-300 shrink-0" aria-hidden="true" />
                <span>{t('zeroDeliveryBadge')}</span>
              </div>

              <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight leading-[1.12] max-w-2xl [text-wrap:balance]">
                {t('heroTitle')}
              </h1>

              <p className="mt-4 text-sm sm:text-base text-emerald-50/90 leading-relaxed max-w-xl">
                {t('heroSubtitle')}
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <a href="#directory-grid">
                  <Button variant="accent" size="lg">
                    {t('exploreLiveDrops')}
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </Button>
                </a>
                <Button
                  size="lg"
                  className="!bg-white/10 !shadow-none border border-white/25 hover:!bg-white/20"
                  onClick={onOpenCreateStore}
                >
                  <PlusCircle className="w-4 h-4" aria-hidden="true" />
                  {t('launchYourShop')}
                </Button>
              </div>

              {/* Weekly pulse: compact stat + mini bars */}
              <div className="mt-10 inline-flex flex-wrap items-center gap-x-6 gap-y-3 px-5 py-3.5 rounded-3xl bg-slate-950/30 backdrop-blur border border-white/15">
                <div className="flex items-center gap-2.5">
                  <BarChart3 className="w-4 h-4 text-amber-300 shrink-0" aria-hidden="true" />
                  <div>
                    <div className="font-mono text-lg font-extrabold tabular-nums leading-tight">
                      {formatRM(totalWeeklyRevenue)}
                    </div>
                    <div className="text-[11px] text-emerald-100/80">{t('weeklySalesSub')}</div>
                  </div>
                </div>

                <div className="hidden sm:flex items-end gap-1 h-8" aria-hidden="true">
                  {weeklySales.map((point) => {
                    const heightPct = Math.max(15, Math.round((point.amount_rm / maxWeeklySale) * 100));
                    const isPeak = point.day === peakDayPoint.day;
                    return (
                      <div
                        key={point.day}
                        style={{ height: `${heightPct}%` }}
                        className={`w-2.5 rounded-full ${isPeak ? 'bg-amber-400' : 'bg-white/35'}`}
                        title={`${translateWeekday(language, point.day)}: ${formatRM(point.amount_rm)}`}
                      />
                    );
                  })}
                </div>

                <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-100">
                  <TrendingUp className="w-3.5 h-3.5 text-amber-300" aria-hidden="true" />
                  {t('peakPrefix')} {translateWeekday(language, peakDayPoint.day)}
                </div>
              </div>
            </div>

            {/* Right: floating product visual */}
            <div className="hidden lg:block lg:col-span-5 relative h-[400px]" aria-hidden="true">
              {/* Main product photo card */}
              <div className="absolute top-4 right-2 w-60 rotate-2 rounded-3xl bg-white p-3 shadow-2xl z-10">
                <div className="h-40 rounded-2xl overflow-hidden">
                  <ProductImage
                    src={heroPreviewProducts[0]?.image_url ?? ''}
                    alt=""
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="px-1.5 pt-2.5 pb-1 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs font-extrabold text-slate-900 truncate">
                      {heroPreviewProducts[0]?.name ?? ''}
                    </div>
                    <div className="text-[11px] text-slate-400 font-semibold truncate">
                      {heroStoreName}
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-emerald-600 text-white text-xs font-extrabold font-mono tabular-nums shrink-0">
                    {formatRM(heroPreviewProducts[0]?.price ?? 0)}
                  </span>
                </div>
              </div>

              {/* Second product photo card, offset behind-left */}
              <div className="absolute top-2 left-2 w-48 -rotate-3 rounded-3xl bg-white p-2.5 shadow-xl">
                <div className="h-28 rounded-2xl overflow-hidden">
                  <ProductImage
                    src={heroPreviewProducts[1]?.image_url ?? ''}
                    alt=""
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="px-1 pt-2 pb-0.5 flex items-center justify-between gap-1.5">
                  <span className="text-[11px] font-extrabold text-slate-900 truncate">
                    {heroPreviewProducts[1]?.name ?? ''}
                  </span>
                  <span className="text-[11px] font-extrabold font-mono text-emerald-700 tabular-nums shrink-0">
                    {formatRM(heroPreviewProducts[1]?.price ?? 0)}
                  </span>
                </div>
              </div>

              {/* PIN pickup pass card */}
              <div className="absolute bottom-10 left-8 right-14 rounded-3xl bg-slate-950/85 backdrop-blur border border-white/15 p-4 shadow-2xl z-20">
                <div className="flex items-center gap-3">
                  <div className="px-3 py-1.5 rounded-2xl bg-amber-400 text-slate-950 text-center shrink-0">
                    <div className="text-[9px] font-extrabold uppercase tracking-wider">PIN</div>
                    <div className="font-mono text-lg font-extrabold leading-none tabular-nums">
                      #5614
                    </div>
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-extrabold text-white flex items-center gap-1">
                      <MapPin className="w-3 h-3 text-amber-300 shrink-0" />
                      <span className="truncate">7th College Block B Foyer</span>
                    </div>
                    <div className="text-[11px] text-emerald-300 font-semibold mt-0.5">
                      Ready in 21 mins · Queue #3
                    </div>
                  </div>
                  <span className="w-7 h-7 rounded-full bg-emerald-500 flex items-center justify-center shrink-0">
                    <ShieldCheck className="w-4 h-4 text-white" />
                  </span>
                </div>
              </div>

              {/* Live order toast chip */}
              <div className="absolute -top-2 right-10 z-20 px-3 py-1.5 rounded-full bg-white text-slate-900 text-[11px] font-extrabold shadow-lg flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                New order · just now
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Campus logos strip */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-8" aria-label={t('campusLabel')}>
        <p className="text-center text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-4">
          {t('campusLabel')} · {t('allCampuses')}
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4">
          <button
            type="button"
            onClick={() => onSelectCampus('All')}
            className={`group flex items-center gap-2.5 pl-2 pr-4 py-2 rounded-2xl border-2 transition-all ${
              selectedCampus === 'All'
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

          {MALAYSIAN_UNIVERSITIES.map((uni) => {
            const logoSrc = CAMPUS_LOGOS[uni];
            const active = selectedCampus === uni;
            return (
              <button
                key={uni}
                type="button"
                onClick={() => onSelectCampus(active ? 'All' : uni)}
                title={uni}
                className={`group flex items-center gap-2.5 pl-2 pr-4 py-2 rounded-2xl border-2 transition-all ${
                  active
                    ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/50 shadow-sm'
                    : 'border-transparent bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-emerald-300'
                }`}
              >
                <span className="w-12 h-12 bg-white rounded-xl border border-slate-100 dark:border-slate-800 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform overflow-hidden p-1">
                  <img
                    src={logoSrc}
                    alt=""
                    loading="lazy"
                    className="w-full h-full object-contain object-center"
                  />
                </span>
                <span className="text-xs font-bold text-slate-700 dark:text-slate-200 max-w-[110px] truncate">
                  {uni.replace(/\s*\(.*\)$/, '')}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Campus leaderboard (collapsed by default) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-6">
        <Card>
          <button
            type="button"
            onClick={() => setLeaderboardOpen((prev) => !prev)}
            aria-expanded={leaderboardOpen}
            className="w-full flex items-center justify-between gap-3 px-5 py-4 text-left"
          >
            <span className="flex items-center gap-2.5 font-display text-base font-extrabold text-slate-900 dark:text-white">
              <Trophy className="w-4.5 h-4.5 text-amber-500 shrink-0" aria-hidden="true" />
              {t('campusLeaderboardTitle')}
              <span className="text-xs font-semibold text-slate-400 hidden sm:inline">
                · {t('campusLeaderboardSubtitle')}
              </span>
            </span>
            <ChevronDown
              className={`w-4 h-4 text-slate-400 transition-transform ${leaderboardOpen ? 'rotate-180' : ''}`}
              aria-hidden="true"
            />
          </button>

          {leaderboardOpen && (
            <div className="px-4 pb-4">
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
            </div>
          )}
        </Card>
      </section>

      {/* Directory: one-row toolbar + store grid */}
      <section id="directory-grid" className="max-w-7xl mx-auto px-4 sm:px-6 pt-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl font-extrabold text-slate-900 dark:text-white">
              {t('directoryTitle')}
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
              {t('directorySubtitle')}
            </p>
          </div>

          <div className="relative w-full lg:w-80">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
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
              className="w-full pl-10 pr-4 py-2.5 text-sm bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-2xl focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>
        </div>

        {/* Single filter toolbar */}
        <div className="mt-5 flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Building2
              className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <label htmlFor="campus-filter" className="sr-only">
              {t('campusLabel')}
            </label>
            <select
              id="campus-filter"
              value={selectedCampus}
              onChange={(e) => onSelectCampus(e.target.value)}
              className={`${selectClass} pl-9`}
            >
              <option value="All">{t('allCampuses')}</option>
              {MALAYSIAN_UNIVERSITIES.map((uni) => (
                <option key={uni} value={uni}>
                  {uni}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label={t('categoryLabel')}>
            {CATEGORY_FILTERS.map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3.5 py-2 text-xs font-bold rounded-full transition-all whitespace-nowrap ${
                    active
                      ? 'grad-brand text-white shadow-sm'
                      : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:border-emerald-400 hover:text-emerald-700 dark:hover:text-emerald-300'
                  }`}
                >
                  {cat === 'All' ? t('vendorTypeAll') : translateStoreCategory(language, cat)}
                </button>
              );
            })}
          </div>

          <select
            value={selectedVendorType}
            onChange={(e) => setSelectedVendorType(e.target.value as VendorType | 'All')}
            aria-label={t('vendorTypeLabel')}
            className={selectClass}
          >
            {VENDOR_TYPE_FILTERS.map((vt) => (
              <option key={vt} value={vt}>
                {vt === 'All'
                  ? t('vendorTypeAll')
                  : vt === 'Student Merchant'
                    ? t('vendorTypeStudent')
                    : t('vendorTypeCottage')}
              </option>
            ))}
          </select>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedCategory('All');
                setSelectedVendorType('All');
                onSelectCampus('All');
              }}
              className="px-3 py-2 text-xs font-semibold text-rose-600 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-full transition-colors"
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
                          store.is_open
                            ? 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-300'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {store.is_open ? t('statusOpenShort') : t('shopPaused')}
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
