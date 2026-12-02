import {
  ArrowRight,
  BadgeCheck,
  Clock,
  Flame,
  Instagram,
  MapPin,
  PlusCircle,
  Search,
  Sparkles,
  Store as StoreIcon,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { HERO_BANNER_IMAGE } from '../data/seedData';
import type { Product, Store, StoreCategory } from '../types/jomorder';
import { filterStores, formatRM } from '../utils/commerce';
import { ProductImage } from './ProductImage';

interface MarketplaceViewProps {
  stores: Store[];
  products: Product[];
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
  onVisitStore,
  onOpenCreateStore,
}: MarketplaceViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<StoreCategory | 'All'>('All');

  const filteredStores = useMemo(
    () => filterStores(stores, products, searchQuery, selectedCategory),
    [stores, products, searchQuery, selectedCategory]
  );

  const openStoresCount = stores.filter((s) => s.is_open).length;
  const availableItemsCount = products.filter((p) => p.stock > 0).length;

  return (
    <div className="pb-24 md:pb-16">
      {/* Bento Hero Section */}
      <section className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 lg:py-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            {/* Primary Bento Hero Card */}
            <div className="lg:col-span-7 bg-gradient-to-br from-emerald-950 via-emerald-900 to-slate-900 text-white rounded-3xl p-6 sm:p-8 lg:p-10 flex flex-col justify-between shadow-lg border border-emerald-800/60">
              <div>
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-emerald-200 text-xs font-bold mb-4">
                  <Sparkles className="w-3.5 h-3.5 text-amber-300" aria-hidden="true" />
                  Malaysia Campus &amp; Youth Creator Hub
                </div>
                <h1 className="font-display text-3xl sm:text-4xl lg:text-[42px] font-extrabold tracking-tight leading-[1.1] [text-wrap:balance]">
                  Drop your campus bakes &amp; thrift finds without WhatsApp chaos.
                </h1>
                <p className="mt-4 text-sm sm:text-base text-emerald-100/90 leading-relaxed max-w-xl">
                  Built for student bakers, thrift curators, and club creators. Launch a link in 60 seconds, accept instant DuitNow QR, and hand over orders with 4-digit PIN passes.
                </p>
              </div>

              <div className="mt-7 space-y-6">
                <div className="flex flex-wrap items-center gap-3">
                  <a
                    href="#directory-grid"
                    className="inline-flex items-center gap-2 px-5 py-3 text-sm font-bold text-slate-950 bg-amber-400 hover:bg-amber-300 rounded-xl transition-all active:scale-95 whitespace-nowrap shrink-0 shadow-sm"
                  >
                    Explore Live Drops
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </a>
                  <button
                    type="button"
                    onClick={onOpenCreateStore}
                    className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-white/10 hover:bg-white/20 border border-white/20 rounded-xl transition-all active:scale-95 whitespace-nowrap shrink-0"
                  >
                    <PlusCircle className="w-4 h-4 text-amber-300" aria-hidden="true" />
                    Launch Creator Drop
                  </button>
                </div>

                <div className="pt-5 border-t border-white/15 grid grid-cols-3 gap-4">
                  <div>
                    <div className="text-2xl font-bold font-mono text-white tabular-nums">
                      {openStoresCount}
                    </div>
                    <div className="text-xs text-emerald-200/80 mt-0.5">Live Creator Drops</div>
                  </div>
                  <div>
                    <div className="text-2xl font-bold font-mono text-white tabular-nums">
                      {availableItemsCount}
                    </div>
                    <div className="text-xs text-emerald-200/80 mt-0.5">In-Stock Items</div>
                  </div>
                  <div>
                    <div className="text-2xl font-bold font-mono text-amber-300 tabular-nums">
                      0%
                    </div>
                    <div className="text-xs text-emerald-200/80 mt-0.5">DuitNow Platform Fee</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Bento Visual Stack */}
            <div className="lg:col-span-5 grid grid-cols-1 gap-4">
              <div className="relative h-56 sm:h-64 lg:h-full min-h-[240px] rounded-3xl overflow-hidden border border-slate-200 bg-slate-100 shadow-sm">
                <img
                  src={HERO_BANNER_IMAGE}
                  alt="Malaysian campus creator market showcase"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/95 via-slate-950/75 to-transparent pt-16 p-5">
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[11px] font-extrabold mb-1.5">
                    <Flame className="w-3 h-3" aria-hidden="true" />
                    Featured Today · 7th College &amp; KK12
                  </div>
                  <p className="text-sm font-semibold text-white">
                    Iced Ceremonial Matcha, Sea Salt Brownies &amp; 90s Vintage Drops.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Bento Directory Filter & Search */}
      <section id="directory-grid" className="max-w-7xl mx-auto px-4 sm:px-6 pt-10">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 border-b border-slate-200">
          <div>
            <h2 className="font-display text-2xl font-extrabold text-slate-900">
              Campus Creator Bento Directory
            </h2>
            <p className="text-sm text-slate-500 mt-0.5">
              Tap any creator shop to claim limited drops &amp; pay via DuitNow QR in 15 seconds.
            </p>
          </div>

          <div className="relative w-full lg:w-96">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <label htmlFor="store-search" className="sr-only">
              Search drops, creators, or products
            </label>
            <input
              id="store-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search matcha, brownie, vintage tee, Chloe..."
              className="w-full pl-10 pr-4 py-2.5 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>
        </div>

        {/* Pill Category Filters */}
        <div
          className="flex items-center gap-2 overflow-x-auto py-4"
          role="group"
          aria-label="Filter drops by category"
        >
          {CATEGORY_FILTERS.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-4 py-2 text-xs font-semibold rounded-full transition-all whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {/* Bento Store Grid */}
        {filteredStores.length === 0 ? (
          <div className="mt-6 bg-white border border-slate-200 rounded-3xl p-10 text-center">
            <StoreIcon className="w-10 h-10 text-slate-300 mx-auto mb-3" aria-hidden="true" />
            <h3 className="text-base font-bold text-slate-900">No matching creator drops</h3>
            <p className="text-sm text-slate-500 mt-1 max-w-md mx-auto">
              Clear your search or switch categories to explore all campus creators.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedCategory('All');
              }}
              className="mt-4 px-4 py-2 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-full transition-colors"
            >
              Show All Drops
            </button>
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-6">
            {filteredStores.map((store, idx) => {
              const storeProducts = products.filter((p) => p.store_id === store.id);
              const availableProducts = storeProducts.filter((p) => p.stock > 0);
              const previewProducts = storeProducts.slice(0, 3);
              const startingPrice =
                storeProducts.length > 0 ? Math.min(...storeProducts.map((p) => p.price)) : 0;

              return (
                <article
                  key={store.id}
                  className="bg-white border border-slate-200 rounded-3xl overflow-hidden flex flex-col justify-between hover:border-emerald-400 hover:shadow-lg transition-all duration-200 group"
                >
                  <div>
                    {/* Bento Product Visual Mosaic */}
                    <div className="grid grid-cols-3 gap-1 bg-slate-100 p-1.5 h-44">
                      {previewProducts.length > 0 ? (
                        previewProducts.map((item) => (
                          <div
                            key={item.id}
                            className="relative rounded-2xl overflow-hidden bg-white border border-slate-200/70"
                          >
                            <ProductImage
                              src={item.image_url}
                              alt={item.name}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                            />
                            <span className="absolute bottom-1.5 left-1.5 px-2 py-0.5 rounded-full bg-slate-950/80 text-white text-[10px] font-mono font-bold">
                              {formatRM(item.price)}
                            </span>
                          </div>
                        ))
                      ) : (
                        <div className="col-span-3 flex items-center justify-center text-xs text-slate-500">
                          New creator shop — first drop loading soon
                        </div>
                      )}
                    </div>

                    <div className="p-6 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="px-2.5 py-0.5 rounded-full font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200">
                          {store.category}
                        </span>
                        <div className="flex items-center gap-2">
                          {store.instagram_handle && (
                            <span className="inline-flex items-center gap-1 text-slate-500 font-medium">
                              <Instagram className="w-3.5 h-3.5 text-rose-500" aria-hidden="true" />
                              {store.instagram_handle}
                            </span>
                          )}
                          <span
                            className={`px-2.5 py-0.5 rounded-full font-bold ${
                              store.is_open
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-rose-100 text-rose-800'
                            }`}
                          >
                            {store.is_open ? 'Drop Live' : 'Paused'}
                          </span>
                        </div>
                      </div>

                      <div>
                        <h3 className="font-display text-xl font-extrabold text-slate-900 leading-snug">
                          {store.store_name}
                        </h3>
                        <p className="text-xs text-slate-600 mt-1">{store.tagline}</p>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600">
                        <span className="inline-flex items-center gap-1.5 font-semibold text-slate-800">
                          <BadgeCheck className="w-4 h-4 text-emerald-600 shrink-0" aria-hidden="true" />
                          {store.seller_name}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums font-medium">
                          {availableProducts.length} live {availableProducts.length === 1 ? 'item' : 'items'}
                        </span>
                        {idx === 0 && (
                          <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[10px] font-bold">
                            Free Delivery &ge; {formatRM(store.free_delivery_threshold)}
                          </span>
                        )}
                      </div>

                      <div className="bg-amber-50/70 border border-amber-200/80 rounded-2xl p-3 text-xs text-amber-950 leading-relaxed">
                        {store.announcement}
                      </div>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                        <span className="inline-flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5 text-emerald-600 shrink-0" aria-hidden="true" />
                          {store.drop_batches[0] ?? 'Flexible Meetup'}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-amber-600 shrink-0" aria-hidden="true" />
                          {store.pickup_locations[0] ?? 'Campus Pickup'}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="px-6 py-4 bg-slate-50/80 border-t border-slate-100 flex items-center justify-between gap-3">
                    <div className="text-xs text-slate-500 tabular-nums">
                      {storeProducts.length > 0 ? (
                        <>
                          Drops from{' '}
                          <span className="font-bold text-slate-900 font-mono text-sm">
                            {formatRM(startingPrice)}
                          </span>
                        </>
                      ) : (
                        <span>Ready for drops</span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => onVisitStore(store.id)}
                      className="inline-flex items-center gap-1.5 px-5 py-2.5 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl transition-all active:scale-95 whitespace-nowrap shrink-0 shadow-xs"
                    >
                      Enter Drop Shop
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
