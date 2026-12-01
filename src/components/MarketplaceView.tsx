import {
  ArrowRight,
  BadgeCheck,
  MapPin,
  PlusCircle,
  Search,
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
  'Food & Homemade',
  'Preloved & Thrift',
  'Crafts & Merch',
  'Events & Services',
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
    <div className="pb-16">
      {/* Hero Section */}
      <section className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 lg:py-14">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-xs font-semibold tracking-wide text-emerald-700 mb-3">
                Malaysia Campus & Neighbourhood Micro-Commerce
              </p>
              <h1 className="font-display text-3xl sm:text-4xl lg:text-[42px] font-extrabold text-slate-900 tracking-tight leading-[1.12] [text-wrap:balance]">
                Zero-chaos WhatsApp ordering & DuitNow QR checkout.
              </h1>
              <p className="mt-4 text-base text-slate-600 leading-relaxed max-w-xl">
                Built for Malaysian campus entrepreneurs, residential college kuih sellers, and local home businesses. Browse live stock, pay via DuitNow QR, and track every order without messy chat threads.
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <a
                  href="#directory-grid"
                  className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-emerald-600 rounded-xl hover:bg-emerald-700 transition-colors whitespace-nowrap shrink-0 shadow-xs"
                >
                  Explore Shops
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </a>
                <button
                  type="button"
                  onClick={onOpenCreateStore}
                  className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors whitespace-nowrap shrink-0"
                >
                  <PlusCircle className="w-4 h-4 text-amber-600" aria-hidden="true" />
                  Open Your Own Shop
                </button>
              </div>

              <div className="mt-8 pt-6 border-t border-slate-100 grid grid-cols-3 gap-6">
                <div>
                  <div className="text-2xl font-bold font-mono text-slate-900 tabular-nums">
                    {openStoresCount}
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5">Open Shops Today</div>
                </div>
                <div>
                  <div className="text-2xl font-bold font-mono text-slate-900 tabular-nums">
                    {availableItemsCount}
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5">In-Stock Items</div>
                </div>
                <div>
                  <div className="text-2xl font-bold font-mono text-emerald-700 tabular-nums">
                    0%
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5">DuitNow Commission</div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="relative h-64 sm:h-80 lg:h-full min-h-[280px] rounded-2xl overflow-hidden border border-slate-200 bg-slate-100">
                <img
                  src={HERO_BANNER_IMAGE}
                  alt="Malaysian campus community pop-up table selling homemade kuih and handmade crochet crafts"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/95 via-slate-950/75 to-transparent pt-16 p-5">
                  <p className="text-xs font-semibold text-emerald-200">
                    ILMUcode: Jom Bina · Community Showcase
                  </p>
                  <p className="text-sm font-semibold text-white mt-0.5">
                    From homemade Nasi Lemak Bungkus to graduating dorm clearances — all in one link.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Directory Filter & Search Bar */}
      <section id="directory-grid" className="max-w-7xl mx-auto px-4 sm:px-6 pt-10">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 border-b border-slate-200">
          <div>
            <h2 className="font-display text-2xl font-bold text-slate-900">
              Campus & Community Shops
            </h2>
            <p className="text-sm text-slate-500 mt-0.5">
              Select a shop to browse live inventory and checkout via DuitNow QR.
            </p>
          </div>

          <div className="relative w-full lg:w-88">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <label htmlFor="store-search" className="sr-only">
              Search stores, sellers, or products
            </label>
            <input
              id="store-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search kuih, textbook, capybara, Sarah..."
              className="w-full pl-10 pr-4 py-2.5 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>
        </div>

        {/* Category Filter Buttons */}
        <div className="flex items-center gap-2 overflow-x-auto py-4" role="group" aria-label="Filter shops by category">
          {CATEGORY_FILTERS.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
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

        {/* Store Cards Grid */}
        {filteredStores.length === 0 ? (
          <div className="mt-6 bg-white border border-slate-200 rounded-2xl p-10 text-center">
            <StoreIcon className="w-10 h-10 text-slate-300 mx-auto mb-3" aria-hidden="true" />
            <h3 className="text-base font-semibold text-slate-900">No matching shops found</h3>
            <p className="text-sm text-slate-500 mt-1 max-w-md mx-auto">
              Try clearing your search term or switching back to all categories.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedCategory('All');
              }}
              className="mt-4 px-4 py-2 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-lg transition-colors"
            >
              Clear Filters
            </button>
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredStores.map((store) => {
              const storeProducts = products.filter((p) => p.store_id === store.id);
              const availableProducts = storeProducts.filter((p) => p.stock > 0);
              const previewProducts = storeProducts.slice(0, 3);
              const startingPrice =
                storeProducts.length > 0
                  ? Math.min(...storeProducts.map((p) => p.price))
                  : 0;

              return (
                <article
                  key={store.id}
                  className="bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col justify-between hover:border-emerald-300 hover:shadow-md transition-all"
                >
                  <div>
                    {/* Top Visual Strip */}
                    <div className="grid grid-cols-3 gap-0.5 bg-slate-100 h-32">
                      {previewProducts.length > 0 ? (
                        previewProducts.map((item) => (
                          <div key={item.id} className="relative overflow-hidden bg-slate-100">
                            <ProductImage
                              src={item.image_url}
                              alt={item.name}
                              className="w-full h-full object-cover"
                            />
                          </div>
                        ))
                      ) : (
                        <div className="col-span-3 flex items-center justify-center text-xs text-slate-500">
                          New shop — inventory coming soon
                        </div>
                      )}
                      {previewProducts.length > 0 &&
                        previewProducts.length < 3 &&
                        Array.from({ length: 3 - previewProducts.length }).map((_, idx) => (
                          <div
                            key={`spacer-${idx}`}
                            className="bg-slate-50 flex items-center justify-center text-slate-300"
                          >
                            <StoreIcon className="w-5 h-5" aria-hidden="true" />
                          </div>
                        ))}
                    </div>

                    <div className="p-5">
                      {/* Unboxed Metadata Row */}
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-medium text-slate-500 truncate">
                          {store.category}
                        </span>
                        <span
                          className={`font-semibold whitespace-nowrap ${
                            store.is_open ? 'text-emerald-700' : 'text-rose-700'
                          }`}
                        >
                          {store.is_open ? 'Open Now' : 'Closed'}
                        </span>
                      </div>

                      <h3 className="mt-1.5 text-lg font-bold text-slate-900 leading-snug">
                        {store.store_name}
                      </h3>

                      <div className="mt-1.5 flex items-center gap-1.5 text-xs text-slate-600">
                        <BadgeCheck className="w-4 h-4 text-emerald-600 shrink-0" aria-hidden="true" />
                        <span className="font-medium text-slate-800">{store.seller_name}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">
                          {availableProducts.length} {availableProducts.length === 1 ? 'item' : 'items'} available
                        </span>
                      </div>

                      <p className="mt-3 text-xs text-slate-600 bg-slate-50 border border-slate-100 rounded-xl p-3 leading-relaxed line-clamp-2">
                        {store.announcement}
                      </p>

                      <div className="mt-3 flex items-center gap-1.5 text-xs text-slate-500">
                        <MapPin className="w-3.5 h-3.5 text-amber-600 shrink-0" aria-hidden="true" />
                        <span className="truncate">
                          {store.pickup_locations[0] ?? 'Campus Pickup'}
                          {store.pickup_locations.length > 1
                            ? ` +${store.pickup_locations.length - 1} more`
                            : ''}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="px-5 py-3.5 bg-slate-50/70 border-t border-slate-100 flex items-center justify-between gap-3">
                    <div className="text-xs text-slate-500 tabular-nums">
                      {storeProducts.length > 0 ? (
                        <>
                          From{' '}
                          <span className="font-semibold text-slate-900 font-mono">
                            {formatRM(startingPrice)}
                          </span>
                        </>
                      ) : (
                        <span>Ready for items</span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => onVisitStore(store.id)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors whitespace-nowrap shrink-0"
                    >
                      Visit Shop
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
