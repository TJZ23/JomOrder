import {
  ArrowRight,
  BadgeCheck,
  BarChart3,
  Building2,
  Clock,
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
  resolveStoreDisplayedBadge,
} from '../utils/commerce';
import { BadgeChip } from './BadgeChip';
import { ProductImage } from './ProductImage';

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
  const [hoveredDay, setHoveredDay] = useState<string | null>(null);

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

  return (
    <div className="pb-24 md:pb-16">
      {/* Value Analytics Bento Hero Section */}
      <section className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 lg:py-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            {/* Left Bento Card: Value Proposition + Live Campus Pulse */}
            <div className="lg:col-span-7 bg-gradient-to-br from-emerald-950 via-emerald-900 to-slate-900 text-white rounded-3xl p-6 sm:p-8 flex flex-col justify-between shadow-lg border border-emerald-800/60">
              <div>
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-emerald-200 text-xs font-bold mb-4">
                  <ShieldCheck className="w-3.5 h-3.5 text-amber-300 shrink-0" aria-hidden="true" />
                  <span>{t('zeroDeliveryBadge')}</span>
                </div>

                <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight leading-[1.12] [text-wrap:balance]">
                  {t('heroTitle')}
                </h1>

                <p className="mt-3.5 text-sm sm:text-base text-emerald-100/90 leading-relaxed max-w-xl">
                  {t('heroSubtitle')}
                </p>
              </div>

              <div className="mt-7 space-y-6">
                <div className="flex flex-wrap items-center gap-3">
                  <a
                    href="#directory-grid"
                    className="inline-flex items-center gap-2 px-5 py-3 text-sm font-bold text-slate-950 bg-amber-400 hover:bg-amber-300 rounded-xl transition-all active:scale-95 whitespace-nowrap shrink-0 shadow-sm"
                  >
                    {t('exploreLiveDrops')}
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </a>
                  <button
                    type="button"
                    onClick={onOpenCreateStore}
                    className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-white/10 hover:bg-white/20 border border-white/20 rounded-xl transition-all active:scale-95 whitespace-nowrap shrink-0"
                  >
                    <PlusCircle className="w-4 h-4 text-amber-300" aria-hidden="true" />
                    {t('launchYourShop')}
                  </button>
                </div>

                {/* Live Inter-University Comparison Leaderboard (Replaces old 3-cell counter grid) */}
                <div className="pt-5 border-t border-white/15">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                    <div className="flex items-center gap-2">
                      <Trophy className="w-4 h-4 text-amber-300 shrink-0" aria-hidden="true" />
                      <div>
                        <div className="text-xs font-extrabold uppercase tracking-wider text-emerald-200">
                          {t('campusLeaderboardTitle')}
                        </div>
                        <div className="text-[11px] text-emerald-200/75">
                          {t('campusLeaderboardSubtitle')}
                        </div>
                      </div>
                    </div>

                    {selectedCampus !== 'All' && (
                      <button
                        type="button"
                        onClick={() => onSelectCampus('All')}
                        className="px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-amber-300 text-[11px] font-bold transition-colors"
                      >
                        {t('leaderboardShowAll')}
                      </button>
                    )}
                  </div>

                  <div className="rounded-2xl bg-slate-950/35 border border-white/15 overflow-hidden">
                    <div className="grid grid-cols-12 gap-2 px-3 py-2 text-[10px] font-bold uppercase tracking-wider text-emerald-200/75 border-b border-white/10">
                      <div className="col-span-5">{t('leaderboardColCampus')}</div>
                      <div className="col-span-2 text-center">{t('leaderboardColVendors')}</div>
                      <div className="col-span-2 text-center">{t('leaderboardColQueue')}</div>
                      <div className="col-span-3 text-right">{t('leaderboardColWeekly')}</div>
                    </div>

                    <div className="divide-y divide-white/10">
                      {campusLeaderboard.map((entry, idx) => {
                        const isSelected = selectedCampus === entry.campus;
                        return (
                          <button
                            key={entry.campus}
                            type="button"
                            onClick={() =>
                              onSelectCampus(isSelected ? 'All' : entry.campus)
                            }
                            className={`w-full grid grid-cols-12 gap-2 px-3 py-2 text-xs items-center text-left transition-colors ${
                              isSelected
                                ? 'bg-amber-400/20 text-amber-200'
                                : 'hover:bg-white/10 text-emerald-50'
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
                                        : 'bg-white/15 text-emerald-100'
                                }`}
                              >
                                {idx + 1}
                              </span>
                              <span className="font-bold truncate">{entry.short_name}</span>
                            </div>
                            <div className="col-span-2 text-center font-mono tabular-nums">
                              {entry.active_vendors}
                            </div>
                            <div className="col-span-2 text-center font-mono text-amber-300 font-bold tabular-nums">
                              {entry.active_queue_orders}
                            </div>
                            <div className="col-span-3 text-right font-mono font-bold tabular-nums text-white">
                              {formatRM(entry.weekly_gmv_rm)}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Bento Card: Interactive Weekly Sales Trend Analytics */}
            <div className="lg:col-span-5 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-3xl p-6 flex flex-col justify-between shadow-xs">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                    <BarChart3 className="w-4 h-4" aria-hidden="true" />
                    {t('weeklySalesTitle')}
                  </div>
                  <div className="mt-1 font-mono text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tabular-nums">
                    {formatRM(totalWeeklyRevenue)}
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {t('weeklySalesSub')}
                  </p>
                </div>

                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-100 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-300 text-[11px] font-bold whitespace-nowrap">
                  <TrendingUp className="w-3.5 h-3.5" aria-hidden="true" />
                  {t('peakPrefix')} {translateWeekday(language, peakDayPoint.day)}
                </span>
              </div>

              {/* Interactive Mon-Sun Bar Chart */}
              <div className="mt-6 mb-4">
                <div
                  className="grid grid-cols-7 gap-2 items-end h-40 pt-6"
                  role="img"
                  aria-label={t('weeklySalesTitle')}
                >
                  {weeklySales.map((point) => {
                    const heightPct = Math.max(12, Math.round((point.amount_rm / maxWeeklySale) * 100));
                    const isPeak = point.day === peakDayPoint.day;
                    const isHovered = hoveredDay === point.day;
                    const dayLabel = translateWeekday(language, point.day);

                    return (
                      <button
                        key={point.day}
                        type="button"
                        onMouseEnter={() => setHoveredDay(point.day)}
                        onMouseLeave={() => setHoveredDay(null)}
                        onFocus={() => setHoveredDay(point.day)}
                        onBlur={() => setHoveredDay(null)}
                        className="group flex flex-col items-center justify-end h-full focus:outline-none relative"
                        aria-label={`${dayLabel}: ${formatRM(point.amount_rm)}`}
                      >
                        {isHovered && (
                          <span className="absolute -top-2 px-1.5 py-0.5 rounded bg-slate-900 dark:bg-white text-white dark:text-slate-950 font-mono text-[10px] font-bold whitespace-nowrap shadow-sm z-10 tabular-nums">
                            {dayLabel} · {formatRM(point.amount_rm)}
                          </span>
                        )}
                        <div className="w-full flex-1 flex items-end">
                          <div
                            style={{ height: `${heightPct}%` }}
                            className={`w-full rounded-t-xl transition-all duration-200 ${
                              isHovered
                                ? 'bg-amber-400 dark:bg-amber-400'
                                : isPeak
                                  ? 'bg-emerald-600 dark:bg-emerald-500'
                                  : 'bg-emerald-300/80 dark:bg-emerald-700/80 group-hover:bg-emerald-500'
                            }`}
                          />
                        </div>
                        <span
                          className={`mt-2 text-[11px] font-bold ${
                            isPeak || isHovered
                              ? 'text-slate-900 dark:text-white'
                              : 'text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          {dayLabel}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="pt-3.5 border-t border-slate-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 font-semibold text-slate-700 dark:text-slate-200">
                  <Clock className="w-3.5 h-3.5 text-amber-500 shrink-0" aria-hidden="true" />
                  {t('peakRushHour')}
                </span>
                <span className="font-mono font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                  {formatRM(peakDayPoint.amount_rm)} · {t('bestDaySuffix')}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Multi-Campus Directory Filters & Search */}
      <section id="directory-grid" className="max-w-7xl mx-auto px-4 sm:px-6 pt-8">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h2 className="font-display text-2xl font-extrabold text-slate-900 dark:text-white">
              {t('directoryTitle')}
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
              {t('directorySubtitle')}
            </p>
          </div>

          <div className="relative w-full lg:w-96">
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
              className="w-full pl-10 pr-4 py-2.5 text-sm bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>
        </div>

        {/* University Campus Filter Strip */}
        <div className="pt-4 space-y-3">
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label={t('campusLabel')}>
            <button
              type="button"
              onClick={() => onSelectCampus('All')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl transition-all whitespace-nowrap shrink-0 ${
                selectedCampus === 'All'
                  ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-950'
                  : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Building2 className="w-3.5 h-3.5" aria-hidden="true" />
              {t('allCampuses')}
            </button>
            {availableCampuses.map((uni) => {
              const active = selectedCampus === uni;
              return (
                <button
                  key={uni}
                  type="button"
                  onClick={() => onSelectCampus(uni)}
                  className={`px-3.5 py-2 text-xs font-semibold rounded-xl transition-all whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {uni}
                </button>
              );
            })}
          </div>

          {/* Vendor Type + Category Filter Row */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 overflow-x-auto" role="group" aria-label={t('vendorTypeLabel')}>
              {(
                [
                  { value: 'All' as const, label: t('vendorTypeAll') },
                  { value: 'Student Merchant' as const, label: t('vendorTypeStudent') },
                  { value: 'Campus Partner / Cottage Business' as const, label: t('vendorTypeCottage') },
                ]
              ).map((vt) => (
                <button
                  key={vt.value}
                  type="button"
                  onClick={() => setSelectedVendorType(vt.value)}
                  className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                    selectedVendorType === vt.value
                      ? 'bg-amber-400 text-slate-950'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  {vt.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2 overflow-x-auto" role="group" aria-label={t('categoryLabel')}>
              {CATEGORY_FILTERS.map((cat) => {
                const active = selectedCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-emerald-600 text-white'
                        : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    {translateStoreCategory(language, cat)}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Store Bento Grid */}
        {filteredStores.length === 0 ? (
          <div className="mt-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-10 text-center">
            <StoreIcon className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto mb-3" aria-hidden="true" />
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              {t('noMatchingVendors')}
            </h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-md mx-auto">
              {t('noMatchingVendorsDesc')}
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedCategory('All');
                setSelectedVendorType('All');
                onSelectCampus('All');
              }}
              className="mt-4 px-4 py-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 hover:bg-emerald-100 rounded-xl transition-colors"
            >
              {t('showAllVendorsBtn')}
            </button>
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredStores.map((store) => {
              const storeProducts = products.filter((p) => p.store_id === store.id);
              const availableProducts = storeProducts.filter((p) => p.stock > 0);
              const previewProducts = storeProducts.slice(0, 2);
              const startingPrice =
                storeProducts.length > 0 ? Math.min(...storeProducts.map((p) => p.price)) : 0;
              const liveQueue = orders.filter(
                (o) =>
                  o.store_id === store.id &&
                  (o.status === 'Pending Verification' || o.status === 'Preparing')
              ).length;
              const storeBadge = resolveStoreDisplayedBadge(store, orders);

              return (
                <article
                  key={store.id}
                  className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl overflow-hidden flex flex-col justify-between hover:border-emerald-400 dark:hover:border-emerald-500 hover:shadow-lg transition-all duration-200 group"
                >
                  <div>
                    {/* Product Mosaic */}
                    <div className="grid grid-cols-2 gap-1.5 bg-slate-100 dark:bg-slate-800 p-1.5 h-44">
                      {previewProducts.length > 0 ? (
                        previewProducts.map((item) => (
                          <div
                            key={item.id}
                            className="relative rounded-2xl overflow-hidden bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-700"
                          >
                            <ProductImage
                              src={item.image_url}
                              alt={item.name}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                            />
                            <span className="absolute bottom-1.5 left-1.5 px-2 py-0.5 rounded-lg bg-slate-950/85 text-white text-[11px] font-mono font-bold tabular-nums">
                              {formatRM(item.price)}
                            </span>
                          </div>
                        ))
                      ) : (
                        <div className="col-span-2 flex items-center justify-center text-xs text-slate-500 dark:text-slate-400">
                          {t('newVendorMenuSoon')}
                        </div>
                      )}
                    </div>

                    <div className="p-5 space-y-3">
                      {/* Clean Unboxed Metadata Row + Single Status */}
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="text-emerald-700 dark:text-emerald-400 font-bold truncate">
                          {store.campus} · {translateStoreCategory(language, store.category)}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-lg font-bold whitespace-nowrap shrink-0 ${
                            store.is_open
                              ? 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-300'
                              : 'bg-rose-100 dark:bg-rose-500/20 text-rose-800 dark:text-rose-300'
                          }`}
                        >
                          {store.is_open ? t('statusOpenShort') : t('shopPaused')}
                        </span>
                      </div>

                      <div>
                        <div className="flex flex-wrap items-center gap-1.5">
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
                        <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 line-clamp-2">
                          {store.tagline}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-600 dark:text-slate-400">
                        <span className="inline-flex items-center gap-1 font-semibold text-slate-800 dark:text-slate-200">
                          <BadgeCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
                          {store.seller_name}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{translateVendorType(language, store.vendor_type)}</span>
                        {storeBadge && <BadgeChip badge={storeBadge} language={language} compact />}
                      </div>

                      <div className="bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700/80 rounded-2xl p-3 space-y-1.5 text-xs">
                        <div className="flex items-center justify-between text-slate-700 dark:text-slate-200 font-medium">
                          <span className="inline-flex items-center gap-1.5">
                            <MapPin className="w-3.5 h-3.5 text-amber-500 shrink-0" aria-hidden="true" />
                            <span className="truncate max-w-[170px]">
                              {store.pickup_locations[0] ?? t('selfPickupLabel')}
                            </span>
                          </span>
                          <span className="font-mono font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                            ~{store.base_prep_time_minutes}{t('minsShort')} {t('prepShort')}
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                          <span>
                            {availableProducts.length} {t('itemsReadySuffix')}
                          </span>
                          <span>
                            {liveQueue}{' '}
                            {liveQueue === 1 ? t('orderSingular') : t('ordersPlural')}{' '}
                            {t('inQueueSuffix')}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="px-5 py-3.5 bg-slate-50/80 dark:bg-slate-800/50 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
                    <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                      {storeProducts.length > 0 ? (
                        <>
                          {t('fromPrice')}{' '}
                          <span className="font-bold text-slate-900 dark:text-white font-mono text-sm">
                            {formatRM(startingPrice)}
                          </span>
                        </>
                      ) : (
                        <span>{t('selfPickupLabel')}</span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => onVisitStore(store.id)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl transition-all active:scale-95 whitespace-nowrap shrink-0 shadow-xs"
                    >
                      {t('enterShop')}
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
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
