import {
  Award,
  BarChart3,
  BellRing,
  CheckCheck,
  CheckCircle2,
  ClipboardList,
  Crown,
  Delete,
  Download,
  Edit3,
  Eye,
  Handshake,
  KeyRound,
  Lock,
  MessageCircle,
  Minus,
  Package,
  Plus,
  PlusCircle,
  Power,
  Receipt,
  Search,
  Settings,
  Share2,
  ShieldCheck,
  Sparkles,
  Store as StoreIcon,
  Trash2,
  XCircle,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  getTranslation,
  translateEstimatedPickup,
  translateOrderStatus,
  translateProductTag,
  translateStoreCategory,
  translateVendorType,
  translateWeekday,
} from '../data/i18n';
import { MALAYSIAN_UNIVERSITIES } from '../data/seedData';
import type {
  Language,
  Order,
  OrderStatus,
  Product,
  Store,
  StoreCategory,
  VendorType,
} from '../types/jomorder';
import {
  buildSellerOrderWhatsAppMessage,
  buildWhatsAppUrl,
  computeSellerMetrics,
  filterSellerOrders,
  findExpressPinOrder,
  formatOrderTimestamp,
  formatRM,
  generateOrdersCsv,
  getCampusDefaultPickupSpots,
  getStoreWeeklyChartPoints,
  resolveStoreDisplayedBadge,
  resolveStorePickupLocations,
} from '../utils/commerce';
import { BadgeChip } from './BadgeChip';
import { DailySalesModal } from './DailySalesModal';
import { PrepSheetTab } from './PrepSheetTab';
import { ProductEditorModal } from './ProductEditorModal';
import { ProductImage } from './ProductImage';

interface SellerDashboardViewProps {
  stores: Store[];
  activeStore: Store | null;
  onSelectStore: (storeId: number) => void;
  products: Product[];
  orders: Order[];
  prepCheckedIds: Record<string, boolean>;
  language: Language;
  expressPinSignal: number;
  autoScanPendingSignal: number;
  onToggleStoreOpen: (storeId: number) => void;
  onUpdateStore: (storeId: number, patch: Partial<Store>) => void;
  onUpdateOrderStatus: (orderId: number, status: OrderStatus) => void;
  onCompleteSellerHandover: (orderId: number) => void;
  onBatchVerifyAllPending: (storeId: number) => void;
  onBatchMarkAllReady: (storeId: number) => void;
  onOpenReceipt: (order: Order, autoScan?: boolean) => void;
  onTogglePrepItem: (storeId: number, productId: number) => void;
  onAddProduct: (input: {
    store_id: number;
    name: string;
    description: string;
    price: number;
    stock: number;
    prep_time_minutes: number;
    image_url: string;
    tags: string[];
  }) => void;
  onUpdateProduct: (productId: number, patch: Partial<Product>) => void;
  onChangeProductStock: (productId: number, value: number, mode: 'delta' | 'set') => void;
  onDeleteProduct: (productId: number) => void;
  onOpenCreateStore: () => void;
  onOpenShareShop: (store: Store) => void;
  onOpenProModal: () => void;
  onOpenBadgeModal: (tab?: 'buyer' | 'seller') => void;
  onVisitStorefront: (storeId: number) => void;
  onNotify: (text: string, type?: 'success' | 'info' | 'warning') => void;
}

type StudioTab = 'orders' | 'prep' | 'products' | 'settings';

const STATUS_FILTERS: Array<OrderStatus | 'All'> = [
  'All',
  'Pending Verification',
  'Preparing',
  'Ready for Pickup',
  'Completed',
  'Rejected',
];

const CATEGORIES: StoreCategory[] = [
  'Campus Bites & Bakes',
  'Thrift & Vintage',
  'Crafts & Merch',
  'Gadgets & Dorm',
];

export function SellerDashboardView({
  stores,
  activeStore,
  onSelectStore,
  products,
  orders,
  prepCheckedIds,
  language,
  expressPinSignal,
  autoScanPendingSignal,
  onToggleStoreOpen,
  onUpdateStore,
  onUpdateOrderStatus,
  onCompleteSellerHandover,
  onBatchVerifyAllPending,
  onBatchMarkAllReady,
  onOpenReceipt,
  onTogglePrepItem,
  onAddProduct,
  onUpdateProduct,
  onChangeProductStock,
  onDeleteProduct,
  onOpenCreateStore,
  onOpenShareShop,
  onOpenProModal,
  onOpenBadgeModal,
  onVisitStorefront,
  onNotify,
}: SellerDashboardViewProps) {
  const t = (key: Parameters<typeof getTranslation>[1]) => getTranslation(language, key);

  const [activeTab, setActiveTab] = useState<StudioTab>('orders');
  const [statusFilter, setStatusFilter] = useState<OrderStatus | 'All'>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [expressPinInput, setExpressPinInput] = useState('');
  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [hoveredChartDay, setHoveredChartDay] = useState<string | null>(null);
  const [dailyModalDay, setDailyModalDay] = useState<string | null>(null);

  const expressPinRef = useRef<HTMLInputElement | null>(null);

  // Settings form local state
  const [settingsName, setSettingsName] = useState('');
  const [settingsCampus, setSettingsCampus] = useState<string>(MALAYSIAN_UNIVERSITIES[0]);
  const [settingsVendorType, setSettingsVendorType] =
    useState<VendorType>('Student Merchant');
  const [settingsCategory, setSettingsCategory] = useState<StoreCategory>('Campus Bites & Bakes');
  const [settingsTagline, setSettingsTagline] = useState('');
  const [settingsAnnouncement, setSettingsAnnouncement] = useState('');
  const [settingsPickups, setSettingsPickups] = useState('');
  const [settingsBasePrep, setSettingsBasePrep] = useState('8');
  const [settingsBank, setSettingsBank] = useState('');
  const [settingsIg, setSettingsIg] = useState('');
  const [settingsTg, setSettingsTg] = useState('');
  const [settingsTiktok, setSettingsTiktok] = useState('');
  const [settingsXhs, setSettingsXhs] = useState('');

  useEffect(() => {
    if (!activeStore) return;
    setSettingsName(activeStore.store_name);
    setSettingsCampus(activeStore.campus);
    setSettingsVendorType(activeStore.vendor_type);
    setSettingsCategory(activeStore.category);
    setSettingsTagline(activeStore.tagline);
    setSettingsAnnouncement(activeStore.announcement);
    setSettingsPickups(resolveStorePickupLocations(activeStore).join(', '));
    setSettingsBasePrep(String(activeStore.base_prep_time_minutes));
    setSettingsBank(activeStore.bank_details);
    setSettingsIg(activeStore.social_links.instagram ?? '');
    setSettingsTg(activeStore.social_links.telegram ?? '');
    setSettingsTiktok(activeStore.social_links.tiktok ?? '');
    setSettingsXhs(activeStore.social_links.xhs ?? '');
  }, [activeStore]);

  // Tour 3 signal: focus POS Rapid PIN Keypad with #4821 pre-filled
  useEffect(() => {
    if (expressPinSignal === 0) return;
    setActiveTab('orders');
    setExpressPinInput('4821');
    window.setTimeout(() => {
      expressPinRef.current?.focus();
      expressPinRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 60);
  }, [expressPinSignal]);

  // Tour 2 signal: open AI Receipt Scanner on pending Order #102
  useEffect(() => {
    if (autoScanPendingSignal === 0 || !activeStore) return;
    setActiveTab('orders');
    const storeOrders = orders.filter((o) => o.store_id === activeStore.id);
    const pendingTarget =
      storeOrders.find((o) => o.id === 102) ??
      storeOrders.find((o) => o.status === 'Pending Verification') ??
      storeOrders[0];
    if (pendingTarget) {
      onOpenReceipt(pendingTarget, true);
    }
  }, [autoScanPendingSignal]); // eslint-disable-line react-hooks/exhaustive-deps

  const storeOrders = useMemo(
    () => (activeStore ? orders.filter((o) => o.store_id === activeStore.id) : []),
    [orders, activeStore]
  );

  const storeProducts = useMemo(
    () => (activeStore ? products.filter((p) => p.store_id === activeStore.id) : []),
    [products, activeStore]
  );

  const filteredOrders = useMemo(
    () => filterSellerOrders(storeOrders, statusFilter, searchQuery),
    [storeOrders, statusFilter, searchQuery]
  );

  const expressOrder = useMemo(
    () => findExpressPinOrder(storeOrders, expressPinInput),
    [storeOrders, expressPinInput]
  );

  const activePickupPins = useMemo(
    () =>
      storeOrders
        .filter((o) => o.status !== 'Completed' && o.status !== 'Rejected')
        .map((o) => o.pickup_pin),
    [storeOrders]
  );

  if (!activeStore) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-16 text-center space-y-4">
        <StoreIcon className="w-12 h-12 text-emerald-600 dark:text-emerald-400 mx-auto" aria-hidden="true" />
        <h1 className="font-display text-2xl font-extrabold text-slate-900 dark:text-white">
          {t('noStoreTitle')}
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
          {t('noStoreDesc')}
        </p>
        <button
          type="button"
          onClick={onOpenCreateStore}
          className="px-6 py-3 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold rounded-xl"
        >
          {t('launchYourShop')}
        </button>
      </div>
    );
  }

  const metrics = computeSellerMetrics(activeStore.id, orders, products);
  const pendingCount = storeOrders.filter((o) => o.status === 'Pending Verification').length;
  const preparingCount = storeOrders.filter((o) => o.status === 'Preparing').length;
  const weeklyPoints = getStoreWeeklyChartPoints(activeStore, storeOrders, storeProducts);
  const maxWeeklyPoint = Math.max(100, ...weeklyPoints.map((d) => d.amount_rm));
  const hoveredPoint = hoveredChartDay
    ? weeklyPoints.find((p) => p.day === hoveredChartDay) ?? null
    : null;
  const storeBadge = resolveStoreDisplayedBadge(activeStore, orders);

  const handleKeypadPress = (digit: string) => {
    setExpressPinInput((prev) => (prev.length < 4 ? prev + digit : digit));
  };

  const handleExportCsv = () => {
    const csv = generateOrdersCsv(storeOrders);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeStore.slug}-orders.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    onNotify(
      `${t('toastExportedCsvPrefix')} ${storeOrders.length} ${t('toastExportedCsvSuffix')}`,
      'success'
    );
  };

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateStore(activeStore.id, {
      store_name: settingsName.trim() || activeStore.store_name,
      campus: settingsCampus,
      vendor_type: settingsVendorType,
      category: settingsCategory,
      tagline: settingsTagline.trim() || activeStore.tagline,
      announcement: settingsAnnouncement.trim(),
      pickup_locations: settingsPickups
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      base_prep_time_minutes: Math.max(2, Number.parseInt(settingsBasePrep, 10) || 8),
      bank_details: settingsBank.trim() || activeStore.bank_details,
      social_links: {
        instagram: settingsIg.trim() || undefined,
        telegram: settingsTg.trim() || undefined,
        tiktok: settingsTiktok.trim() || undefined,
        xhs: settingsXhs.trim() || undefined,
      },
    });
  };

  const getStatusPillClass = (status: OrderStatus) => {
    switch (status) {
      case 'Pending Verification':
        return 'bg-amber-100 dark:bg-amber-500/20 text-amber-900 dark:text-amber-300 border-amber-200 dark:border-amber-500/30';
      case 'Preparing':
        return 'bg-sky-100 dark:bg-sky-500/20 text-sky-900 dark:text-sky-300 border-sky-200 dark:border-sky-500/30';
      case 'Ready for Pickup':
        return 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-900 dark:text-emerald-300 border-emerald-200 dark:border-emerald-500/30';
      case 'Completed':
        return 'bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-100 border-slate-300 dark:border-slate-600';
      case 'Rejected':
        return 'bg-rose-100 dark:bg-rose-500/20 text-rose-900 dark:text-rose-300 border-rose-200 dark:border-rose-500/30';
    }
  };

  const isExpressPaid =
    expressOrder &&
    (expressOrder.status === 'Preparing' ||
      expressOrder.status === 'Ready for Pickup' ||
      expressOrder.status === 'Completed');

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 pb-24 md:pb-16 space-y-6">
      {/* Studio Header */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 sm:p-6 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-bold text-emerald-700 dark:text-emerald-400">
              {t('sellerPosTitle')}
            </span>
            <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">
              ·
            </span>
            <span className="text-slate-500 dark:text-slate-400">{activeStore.campus}</span>
            {activeStore.is_pro_member ? (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-amber-100 dark:bg-amber-500/20 text-amber-900 dark:text-amber-300 font-bold">
                <Crown className="w-3 h-3" aria-hidden="true" />
                {t('proActiveBadge')}
              </span>
            ) : (
              <button
                type="button"
                onClick={onOpenProModal}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold"
              >
                <Crown className="w-3 h-3" aria-hidden="true" />
                {t('upgradeProBtn')}
              </button>
            )}
            {stores.length > 1 && (
              <select
                value={activeStore.id}
                onChange={(e) => onSelectStore(Number(e.target.value))}
                aria-label={t('navSellerPos')}
                className="px-2.5 py-1 text-xs font-semibold bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
              >
                {stores.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.store_name}
                  </option>
                ))}
              </select>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-display text-2xl font-extrabold text-slate-900 dark:text-white">
              {activeStore.store_name}
            </h1>
            {storeBadge && <BadgeChip badge={storeBadge} language={language} />}
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">{t('sellerPosDesc')}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onToggleStoreOpen(activeStore.id)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-xl border transition-colors whitespace-nowrap ${
              activeStore.is_open
                ? 'bg-emerald-50 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-700'
                : 'bg-rose-50 dark:bg-rose-500/20 text-rose-800 dark:text-rose-300 border-rose-200 dark:border-rose-700'
            }`}
          >
            <Power className="w-3.5 h-3.5" aria-hidden="true" />
            {activeStore.is_open ? t('pickupOpenBtn') : t('shopPaused')}
          </button>

          <button
            type="button"
            onClick={() => onOpenBadgeModal('seller')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-amber-900 dark:text-amber-200 bg-amber-50 dark:bg-amber-500/15 hover:bg-amber-100 dark:hover:bg-amber-500/25 border border-amber-200 dark:border-amber-500/30 rounded-xl whitespace-nowrap"
          >
            <Award className="w-3.5 h-3.5 text-amber-500" aria-hidden="true" />
            {t('badgesBtnLabel')}
          </button>

          <button
            type="button"
            onClick={() => onOpenShareShop(activeStore)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl whitespace-nowrap"
          >
            <Share2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
            {t('launchHubBtn')}
          </button>

          <button
            type="button"
            onClick={() => onVisitStorefront(activeStore.id)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl whitespace-nowrap"
          >
            <Eye className="w-3.5 h-3.5" aria-hidden="true" />
            {t('previewBtn')}
          </button>

          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-xl whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            {t('exportCsvBtn')}
          </button>
        </div>
      </section>

      {/* Bento KPI & Store Weekly Trend Strip */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
            <div className="text-xs text-slate-500 dark:text-slate-400 font-medium">
              {t('kpiDirectRevenue')}
            </div>
            <div className="font-mono text-xl font-extrabold text-emerald-700 dark:text-emerald-400 mt-1 tabular-nums">
              {formatRM(metrics.totalRevenue)}
            </div>
          </div>
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
            <div className="text-xs text-slate-500 dark:text-slate-400 font-medium">
              {t('kpiNeedsCheck')}
            </div>
            <div className="font-mono text-xl font-extrabold text-amber-600 dark:text-amber-400 mt-1 tabular-nums">
              {metrics.pendingCount}
            </div>
          </div>
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
            <div className="text-xs text-slate-500 dark:text-slate-400 font-medium">
              {t('kpiQueueOrders')}
            </div>
            <div className="font-mono text-xl font-extrabold text-slate-900 dark:text-white mt-1 tabular-nums">
              {metrics.totalOrders}
            </div>
          </div>
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
            <div className="text-xs text-slate-500 dark:text-slate-400 font-medium">
              {t('kpiMenuItems')}
            </div>
            <div className="font-mono text-xl font-extrabold text-slate-900 dark:text-white mt-1 tabular-nums">
              {metrics.totalProducts}
            </div>
          </div>
        </div>

        {/* Interactive Store Weekly Sales Chart */}
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 relative">
          <div className="space-y-1 sm:max-w-[180px] shrink-0">
            <div className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-400 uppercase">
              <BarChart3 className="w-3.5 h-3.5" aria-hidden="true" />
              {t('weeklySalesTitle')}
            </div>
            <div className="font-mono text-lg font-extrabold text-slate-900 dark:text-white tabular-nums">
              {hoveredPoint
                ? formatRM(hoveredPoint.amount_rm)
                : formatRM(weeklyPoints.reduce((s, d) => s + d.amount_rm, 0))}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
              {hoveredPoint ? (
                <span className="font-semibold text-emerald-700 dark:text-emerald-300">
                  {translateWeekday(language, hoveredPoint.day)} · {hoveredPoint.orders_count}{' '}
                  {t('chartOrdersShort')} · {hoveredPoint.units_sold} {t('chartUnitsShort')}
                </span>
              ) : (
                t('sellerTrendSub')
              )}
            </div>
          </div>

          <div className="flex-1 grid grid-cols-7 gap-1.5 items-end h-16 pt-2">
            {weeklyPoints.map((pt, idx) => {
              const isHovered = hoveredChartDay === pt.day;
              const barPct = Math.max(15, Math.round((pt.amount_rm / maxWeeklyPoint) * 100));
              const tooltipHorizontalClass =
                idx === 0
                  ? 'left-0'
                  : idx === weeklyPoints.length - 1
                    ? 'right-0'
                    : 'left-1/2 -translate-x-1/2';
              return (
                <div key={pt.day} className="relative flex flex-col items-center justify-end h-full">
                  {isHovered && (
                    <div
                      role="tooltip"
                      className={`pointer-events-none absolute bottom-full mb-2 ${tooltipHorizontalClass} z-30 w-44 rounded-xl bg-slate-950 text-white border border-emerald-500/40 shadow-xl px-2.5 py-2 text-[11px] leading-tight`}
                    >
                      <div className="flex items-center justify-between gap-2 font-bold">
                        <span className="text-amber-300">{translateWeekday(language, pt.day)}</span>
                        <span className="font-mono tabular-nums">{formatRM(pt.amount_rm)}</span>
                      </div>
                      <div className="text-[10px] text-emerald-200 mt-0.5 tabular-nums">
                        {pt.orders_count} {t('chartOrdersShort')} · {pt.units_sold}{' '}
                        {t('chartUnitsShort')}
                      </div>
                      <div className="text-[10px] text-slate-300 mt-1">{t('chartClickToInspect')}</div>
                    </div>
                  )}

                  <button
                    type="button"
                    onMouseEnter={() => setHoveredChartDay(pt.day)}
                    onMouseLeave={() =>
                      setHoveredChartDay((current) => (current === pt.day ? null : current))
                    }
                    onFocus={() => setHoveredChartDay(pt.day)}
                    onBlur={() =>
                      setHoveredChartDay((current) => (current === pt.day ? null : current))
                    }
                    onClick={() => setDailyModalDay(pt.day)}
                    aria-label={`${translateWeekday(language, pt.day)}: ${formatRM(pt.amount_rm)}, ${pt.orders_count} ${t('chartOrdersShort')} — ${t('chartClickToInspect')}`}
                    className="w-full h-full flex flex-col items-center justify-end group focus:outline-none"
                  >
                    <div
                      style={{ height: `${barPct}%` }}
                      className={`w-full rounded-t transition-all ${
                        isHovered
                          ? 'bg-amber-400 dark:bg-amber-300 ring-2 ring-amber-400/50'
                          : 'bg-emerald-500 dark:bg-emerald-400 group-hover:bg-amber-400 dark:group-hover:bg-amber-300'
                      }`}
                    />
                    <span
                      className={`text-[9px] font-bold mt-1 transition-colors ${
                        isHovered
                          ? 'text-emerald-700 dark:text-amber-300'
                          : 'text-slate-400 group-hover:text-slate-700 dark:group-hover:text-slate-200'
                      }`}
                    >
                      {translateWeekday(language, pt.day, true)}
                    </span>
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Studio Tabs */}
      <div
        className="flex items-center gap-2 overflow-x-auto border-b border-slate-200 dark:border-slate-800 pb-3"
        role="tablist"
        aria-label={t('sellerPosTitle')}
      >
        {[
          { id: 'orders' as const, label: `${t('tabOrders')} (${storeOrders.length})`, icon: Receipt },
          { id: 'prep' as const, label: t('tabPrep'), icon: ClipboardList },
          { id: 'products' as const, label: `${t('tabCatalog')} (${storeProducts.length})`, icon: Package },
          { id: 'settings' as const, label: t('tabSettings'), icon: Settings },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-xl transition-all whitespace-nowrap shrink-0 ${
                active
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Icon className="w-3.5 h-3.5" aria-hidden="true" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: QUEUE ORDERS + POS PIN KEYPAD + AI SCANNER */}
      {activeTab === 'orders' && (
        <div className="space-y-6">
          {/* POS Rapid PIN Handover Bar */}
          <section className="bg-gradient-to-br from-slate-950 via-emerald-950 to-slate-900 text-white rounded-3xl p-5 sm:p-6 border border-emerald-700/60 shadow-lg">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-5 space-y-3">
                <div className="flex items-center gap-2 text-amber-300 text-xs font-extrabold uppercase tracking-wider">
                  <KeyRound className="w-4 h-4" aria-hidden="true" />
                  {t('expressPinTitle')}
                </div>

                <div className="flex items-center gap-2">
                  <input
                    ref={expressPinRef}
                    type="text"
                    maxLength={4}
                    inputMode="numeric"
                    value={expressPinInput}
                    onChange={(e) =>
                      setExpressPinInput(e.target.value.replace(/\D/g, '').slice(0, 4))
                    }
                    placeholder={t('expressPinPlaceholder')}
                    aria-label={t('expressPinTitle')}
                    className="flex-1 px-4 py-3 text-lg font-mono font-extrabold tracking-[0.25em] bg-white text-slate-950 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-400"
                  />
                  {expressPinInput && (
                    <button
                      type="button"
                      onClick={() => setExpressPinInput('')}
                      className="px-3 py-3 text-xs font-bold bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl"
                    >
                      {t('clearInputBtn')}
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-6 gap-1.5" aria-label={t('expressPinTitle')}>
                  {['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'].map((digit) => (
                    <button
                      key={digit}
                      type="button"
                      onClick={() => handleKeypadPress(digit)}
                      className="py-2 rounded-xl bg-white/10 hover:bg-amber-400 hover:text-slate-950 font-mono text-sm font-bold transition-colors"
                    >
                      {digit}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => setExpressPinInput((prev) => prev.slice(0, -1))}
                    className="col-span-2 py-2 rounded-xl bg-white/10 hover:bg-rose-500/80 text-xs font-bold flex items-center justify-center gap-1"
                    aria-label={t('delKeyLabel')}
                  >
                    <Delete className="w-3.5 h-3.5" aria-hidden="true" />
                    {t('delKeyLabel')}
                  </button>
                </div>

                {activePickupPins.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    <span className="text-[11px] text-emerald-200/80 font-medium">
                      {t('activePinsLabel')}
                    </span>
                    {activePickupPins.map((pin) => (
                      <button
                        key={pin}
                        type="button"
                        onClick={() => setExpressPinInput(pin)}
                        className={`px-2.5 py-1 rounded-full font-mono text-xs font-bold transition-colors ${
                          expressPinInput === pin
                            ? 'bg-amber-400 text-slate-950'
                            : 'bg-emerald-800/70 text-emerald-100 hover:bg-emerald-700'
                        }`}
                      >
                        #{pin}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="lg:col-span-7">
                {expressOrder ? (
                  <div className="bg-white text-slate-900 rounded-2xl p-5 space-y-4 shadow-md">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-lg font-extrabold text-slate-950">
                            {t('pickupPinLabel')} #{expressOrder.pickup_pin}
                          </span>
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-xs font-extrabold ${
                              isExpressPaid
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-amber-100 text-amber-900'
                            }`}
                          >
                            {isExpressPaid ? t('paidBadgeText') : t('verifyReceiptBadgeText')}
                          </span>
                        </div>
                        <h3 className="font-display text-xl font-extrabold text-slate-900 mt-1">
                          {expressOrder.buyer_name}
                        </h3>
                        <p className="text-xs text-slate-500">
                          {t('queuePrefix')} #{expressOrder.queue_number} · {expressOrder.pickup_spot}
                        </p>
                      </div>
                      <div className="text-right">
                        <div className="text-[11px] text-slate-500">{t('totalLabel')}</div>
                        <div className="font-mono text-lg font-extrabold text-emerald-700 tabular-nums">
                          {formatRM(expressOrder.total_price)}
                        </div>
                      </div>
                    </div>

                    <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-1.5">
                      {expressOrder.items.map((item, idx) => (
                        <div key={`${item.product_id}-${idx}`} className="text-sm font-bold text-slate-900">
                          {item.qty}x {item.name}
                          {item.custom_note && (
                            <span className="ml-2 text-xs font-semibold text-amber-700">
                              ({item.custom_note})
                            </span>
                          )}
                        </div>
                      ))}
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5">
                      {expressOrder.status !== 'Completed' && expressOrder.status !== 'Rejected' ? (
                        <button
                          type="button"
                          onClick={() => onCompleteSellerHandover(expressOrder.id)}
                          className="flex-1 py-3 px-4 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-extrabold rounded-xl flex items-center justify-center gap-2 transition-all active:scale-95"
                        >
                          <Handshake className="w-4 h-4" aria-hidden="true" />
                          {t('handOverCompleteBtn')}
                        </button>
                      ) : (
                        <span className="flex-1 py-2.5 px-4 bg-slate-100 text-slate-700 text-xs font-bold rounded-xl text-center">
                          {expressOrder.completed_by === 'buyer'
                            ? t('completedByBuyerBadge')
                            : t('completedBySellerBadge')}
                        </span>
                      )}

                      <button
                        type="button"
                        onClick={() => onOpenReceipt(expressOrder, false)}
                        className="px-4 py-3 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold rounded-xl"
                      >
                        {t('inspectReceiptShort')}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="h-full min-h-[180px] rounded-2xl border border-emerald-700/60 bg-emerald-950/50 p-6 flex flex-col items-center justify-center text-center">
                    <KeyRound className="w-8 h-8 text-amber-300/70 mb-2" aria-hidden="true" />
                    <p className="text-sm font-bold text-white">
                      {expressPinInput.length === 4
                        ? `${t('noPinFoundPrefix')} #${expressPinInput}`
                        : t('tapPinPrompt')}
                    </p>
                    <p className="text-xs text-emerald-200/80 mt-1">{t('tapPinSubPrompt')}</p>
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* 1-Tap Batch Actions & Search/Filter Bar */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={pendingCount === 0}
                onClick={() => onBatchVerifyAllPending(activeStore.id)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-200 dark:disabled:bg-slate-800 disabled:text-slate-500 text-white rounded-xl transition-all"
              >
                <CheckCheck className="w-3.5 h-3.5" aria-hidden="true" />
                {t('verifyAllBtn')} ({pendingCount})
              </button>

              <button
                type="button"
                disabled={preparingCount === 0}
                onClick={() => onBatchMarkAllReady(activeStore.id)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold bg-amber-400 hover:bg-amber-300 disabled:bg-slate-200 dark:disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 rounded-xl transition-all"
              >
                <BellRing className="w-3.5 h-3.5" aria-hidden="true" />
                {t('markBatchReadyBtn')} ({preparingCount})
              </button>
            </div>

            <div className="relative w-full lg:w-72">
              <Search
                className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t('searchSellerOrdersPlaceholder')}
                aria-label={t('searchSellerOrdersPlaceholder')}
                className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>
          </div>

          {/* Status Filter Pills */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {STATUS_FILTERS.map((st) => {
              const active = statusFilter === st;
              return (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                    active
                      ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-950'
                      : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {translateOrderStatus(language, st)}
                </button>
              );
            })}
          </div>

          {/* Order Cards */}
          {filteredOrders.length === 0 ? (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-10 text-center text-sm text-slate-500 dark:text-slate-400">
              {t('noFilterOrdersMsg')}
            </div>
          ) : (
            <div className="space-y-4">
              {filteredOrders.map((order) => (
                <article
                  key={order.id}
                  className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 sm:p-6 space-y-4 shadow-2xs"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <span className="px-3 py-1.5 rounded-xl bg-slate-950 text-amber-300 font-mono text-base font-extrabold tabular-nums">
                        #{order.pickup_pin}
                      </span>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-display text-base font-extrabold text-slate-900 dark:text-white">
                            {order.buyer_name}
                          </h3>
                          <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                            +{order.buyer_phone}
                          </span>
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${getStatusPillClass(
                              order.status
                            )}`}
                          >
                            {translateOrderStatus(language, order.status)}
                          </span>
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          {t('orderLabel')} #{order.id} · {t('queuePrefix')} #{order.queue_number} ·{' '}
                          {order.pickup_spot} ·{' '}
                          {translateEstimatedPickup(language, order.estimated_pickup_time)} ·{' '}
                          {formatOrderTimestamp(order.created_at)}
                        </div>
                      </div>
                    </div>

                    <div className="text-right">
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        {t('orderTotalLabel')}
                      </div>
                      <div className="font-mono text-lg font-extrabold text-emerald-700 dark:text-emerald-400 tabular-nums">
                        {formatRM(order.total_price)}
                      </div>
                    </div>
                  </div>

                  {/* Audit Completion Badge */}
                  {order.status === 'Completed' && (
                    <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-xs font-bold text-emerald-800 dark:text-emerald-300">
                      <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                      {order.completed_by === 'buyer'
                        ? t('completedByBuyerBadge')
                        : t('completedBySellerBadge')}
                    </div>
                  )}

                  {/* Items & AI Scan Summary */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-2xl p-4">
                    <div className="space-y-1">
                      {order.items.map((item, idx) => (
                        <div key={`${item.product_id}-${idx}`} className="text-xs text-slate-800 dark:text-slate-200">
                          <span className="font-bold">
                            {item.qty}x {item.name}
                          </span>
                          {item.custom_note && (
                            <span className="ml-1.5 text-amber-800 dark:text-amber-300 font-semibold">
                              — {t('notePrefix')} {item.custom_note}
                            </span>
                          )}
                        </div>
                      ))}
                    </div>

                    <div className="flex flex-wrap items-center md:justify-end gap-2">
                      {order.ai_scan_result ? (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-100 dark:bg-emerald-500/20 text-emerald-900 dark:text-emerald-300 text-xs font-bold">
                          <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                          {order.ai_scan_result.reference_no} ·{' '}
                          {order.ai_scan_result.confidence_score}% {t('verifiedPctLabel')}
                        </span>
                      ) : activeStore.is_pro_member ? (
                        <button
                          type="button"
                          onClick={() => onOpenReceipt(order, true)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold bg-slate-900 hover:bg-emerald-700 text-amber-300 rounded-xl transition-colors"
                        >
                          <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                          {t('aiAutoVerifyBtn')}
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={onOpenProModal}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold bg-amber-100 dark:bg-amber-500/20 text-amber-900 dark:text-amber-300 border border-amber-300/60 rounded-xl"
                        >
                          <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                          {t('unlockAiOcrBtn')}
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => onOpenReceipt(order, false)}
                        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100 rounded-xl"
                      >
                        <Receipt className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                        {t('viewReceiptBtn')}
                      </button>
                    </div>
                  </div>

                  {/* Lifecycle Action Buttons */}
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <a
                      href={buildWhatsAppUrl(
                        order.buyer_phone,
                        buildSellerOrderWhatsAppMessage(order)
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-emerald-800 dark:text-emerald-200 bg-emerald-50 dark:bg-emerald-950/70 hover:bg-emerald-100 border border-emerald-200 dark:border-emerald-800 rounded-xl"
                    >
                      <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                      {t('pingBuyerWhatsappBtn')}
                    </a>

                    <div className="flex flex-wrap items-center gap-2">
                      {order.status === 'Pending Verification' && (
                        <>
                          <button
                            type="button"
                            onClick={() => onUpdateOrderStatus(order.id, 'Preparing')}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                            {t('verifyAndPrepBtn')}
                          </button>
                          <button
                            type="button"
                            onClick={() => onUpdateOrderStatus(order.id, 'Rejected')}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/60 hover:bg-rose-100 border border-rose-200 dark:border-rose-800 rounded-xl"
                          >
                            <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                            {t('rejectBtn')}
                          </button>
                        </>
                      )}

                      {order.status === 'Preparing' && (
                        <button
                          type="button"
                          onClick={() => onUpdateOrderStatus(order.id, 'Ready for Pickup')}
                          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-slate-950 bg-amber-400 hover:bg-amber-300 rounded-xl"
                        >
                          <BellRing className="w-3.5 h-3.5" aria-hidden="true" />
                          {t('markReadyBtn')}
                        </button>
                      )}

                      {order.status === 'Ready for Pickup' && (
                        <button
                          type="button"
                          onClick={() => onCompleteSellerHandover(order.id)}
                          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl"
                        >
                          <Handshake className="w-3.5 h-3.5" aria-hidden="true" />
                          {t('handOverCompleteBtn')}
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: PREP COUNTER */}
      {activeTab === 'prep' && (
        <PrepSheetTab
          store={activeStore}
          storeProducts={storeProducts}
          storeOrders={storeOrders}
          prepCheckedIds={prepCheckedIds}
          language={language}
          onTogglePrepItem={onTogglePrepItem}
          onNotify={onNotify}
        />
      )}

      {/* TAB 3: MENU & STOCK */}
      {activeTab === 'products' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-extrabold text-slate-900 dark:text-white">
                {t('menuStockTitle')}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">{t('menuStockDesc')}</p>
            </div>
            <button
              type="button"
              onClick={() => {
                setEditingProduct(null);
                setIsProductModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl transition-all active:scale-95"
            >
              <PlusCircle className="w-4 h-4" aria-hidden="true" />
              {t('addNewMenuItemBtn')}
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {storeProducts.map((product) => (
              <div
                key={product.id}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <div className="h-44 bg-slate-100 dark:bg-slate-800 relative">
                    <ProductImage
                      src={product.image_url}
                      alt={product.name}
                      className="w-full h-full object-cover"
                    />
                    {product.tags[0] && (
                      <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-lg bg-white/95 dark:bg-slate-950/90 text-[10px] font-bold text-slate-900 dark:text-white">
                        {translateProductTag(language, product.tags[0])}
                      </span>
                    )}
                  </div>
                  <div className="p-4 space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-display text-sm font-extrabold text-slate-900 dark:text-white">
                        {product.name}
                      </h3>
                      <span className="font-mono text-sm font-bold text-emerald-700 dark:text-emerald-400 shrink-0 tabular-nums">
                        {formatRM(product.price)}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                      {product.description}
                    </p>
                    <p className="text-[11px] font-mono text-slate-400">
                      {t('prepTimePerUnitPrefix')} +{product.prep_time_minutes}{' '}
                      {t('minsPerUnitSuffix')}
                    </p>
                  </div>
                </div>

                <div className="p-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/50 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                      {t('batchStockLabel')}
                    </span>
                    <div className="inline-flex items-center gap-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl p-1">
                      <button
                        type="button"
                        onClick={() => onChangeProductStock(product.id, -1, 'delta')}
                        className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                        aria-label={`-1 ${product.name}`}
                      >
                        <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                      <span className="w-8 text-center font-mono text-xs font-extrabold text-slate-900 dark:text-white tabular-nums">
                        {product.stock}
                      </span>
                      <button
                        type="button"
                        onClick={() => onChangeProductStock(product.id, 1, 'delta')}
                        className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                        aria-label={`+1 ${product.name}`}
                      >
                        <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingProduct(product);
                        setIsProductModalOpen(true);
                      }}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl"
                    >
                      <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                      {t('editBtn')}
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteProduct(product.id)}
                      className="inline-flex items-center justify-center p-2 text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/60 hover:bg-rose-100 border border-rose-200 dark:border-rose-800 rounded-xl"
                      aria-label={product.name}
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: SHOP SETTINGS */}
      {activeTab === 'settings' && (
        <form
          onSubmit={handleSaveSettings}
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 space-y-5 max-w-3xl"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-extrabold text-slate-900 dark:text-white">
                {t('settingsTitle')}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">{t('settingsDesc')}</p>
            </div>
            <button
              type="button"
              onClick={() => onOpenBadgeModal('seller')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-amber-900 dark:text-amber-200 bg-amber-50 dark:bg-amber-500/15 hover:bg-amber-100 dark:hover:bg-amber-500/25 border border-amber-200 dark:border-amber-500/30 rounded-xl"
            >
              <Award className="w-3.5 h-3.5 text-amber-500" aria-hidden="true" />
              {t('badgesBtnLabel')}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="set-name" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                {t('vendorShopNameLabel')}
              </label>
              <input
                id="set-name"
                type="text"
                value={settingsName}
                onChange={(e) => setSettingsName(e.target.value)}
                className="w-full px-3.5 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 rounded-xl"
              />
            </div>

            <div>
              <label htmlFor="set-campus" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                {t('universityCampusLabel')}
              </label>
              <select
                id="set-campus"
                value={settingsCampus}
                onChange={(e) => {
                  const nextCampus = e.target.value;
                  setSettingsCampus(nextCampus);
                  setSettingsPickups(getCampusDefaultPickupSpots(nextCampus).join(', '));
                }}
                className="w-full px-3.5 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 rounded-xl"
              >
                {MALAYSIAN_UNIVERSITIES.map((uni) => (
                  <option key={uni} value={uni}>
                    {uni}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="set-vendor-type" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                {t('vendorTypeLabel')}
              </label>
              <select
                id="set-vendor-type"
                value={settingsVendorType}
                onChange={(e) => setSettingsVendorType(e.target.value as VendorType)}
                className="w-full px-3.5 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 rounded-xl"
              >
                <option value="Student Merchant">{translateVendorType(language, 'Student Merchant')}</option>
                <option value="Campus Partner / Cottage Business">
                  {translateVendorType(language, 'Campus Partner / Cottage Business')}
                </option>
              </select>
            </div>

            <div>
              <label htmlFor="set-category" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                {t('categoryLabel')}
              </label>
              <select
                id="set-category"
                value={settingsCategory}
                onChange={(e) => setSettingsCategory(e.target.value as StoreCategory)}
                className="w-full px-3.5 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 rounded-xl"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {translateStoreCategory(language, cat)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="set-tagline" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              {t('taglineLabel')}
            </label>
            <input
              id="set-tagline"
              type="text"
              value={settingsTagline}
              onChange={(e) => setSettingsTagline(e.target.value)}
              className="w-full px-3.5 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 rounded-xl"
            />
          </div>

          <div>
            <label htmlFor="set-announcement" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              {t('pickupAnnouncementLabel')}
            </label>
            <input
              id="set-announcement"
              type="text"
              value={settingsAnnouncement}
              onChange={(e) => setSettingsAnnouncement(e.target.value)}
              className="w-full px-3.5 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 rounded-xl"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label htmlFor="set-pickups" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                {t('pickupSpotsCsvLabel')}
              </label>
              <input
                id="set-pickups"
                type="text"
                value={settingsPickups}
                onChange={(e) => setSettingsPickups(e.target.value)}
                className="w-full px-3.5 py-2 text-xs bg-white dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 rounded-xl"
              />
            </div>

            <div>
              <label htmlFor="set-base-prep" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                {t('basePrepMinsLabel')}
              </label>
              <input
                id="set-base-prep"
                type="number"
                min="2"
                max="60"
                value={settingsBasePrep}
                onChange={(e) => setSettingsBasePrep(e.target.value)}
                className="w-full px-3.5 py-2 text-sm font-mono bg-white dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 rounded-xl"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label htmlFor="set-ig" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Instagram
              </label>
              <input
                id="set-ig"
                type="text"
                value={settingsIg}
                onChange={(e) => setSettingsIg(e.target.value)}
                placeholder="@handle"
                className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 rounded-xl"
              />
            </div>
            <div>
              <label htmlFor="set-tg" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Telegram
              </label>
              <input
                id="set-tg"
                type="text"
                value={settingsTg}
                onChange={(e) => setSettingsTg(e.target.value)}
                placeholder="t.me/channel"
                className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 rounded-xl"
              />
            </div>
            <div>
              <label htmlFor="set-tt" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                TikTok
              </label>
              <input
                id="set-tt"
                type="text"
                value={settingsTiktok}
                onChange={(e) => setSettingsTiktok(e.target.value)}
                placeholder="@tiktok"
                className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 rounded-xl"
              />
            </div>
            <div>
              <label htmlFor="set-xhs" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Lemon8 / XHS
              </label>
              <input
                id="set-xhs"
                type="text"
                value={settingsXhs}
                onChange={(e) => setSettingsXhs(e.target.value)}
                placeholder="XHS ID"
                className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 rounded-xl"
              />
            </div>
          </div>

          <div>
            <label htmlFor="set-bank" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              {t('duitnowBankLabel')}
            </label>
            <input
              id="set-bank"
              type="text"
              value={settingsBank}
              onChange={(e) => setSettingsBank(e.target.value)}
              className="w-full px-3.5 py-2 text-xs bg-white dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 rounded-xl"
            />
          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold rounded-xl"
            >
              {t('saveShopSettingsBtn')}
            </button>
          </div>
        </form>
      )}

      {/* Product Add/Edit Modal */}
      <ProductEditorModal
        isOpen={isProductModalOpen}
        editingProduct={editingProduct}
        language={language}
        onClose={() => {
          setIsProductModalOpen(false);
          setEditingProduct(null);
        }}
        onSaveProduct={(input) => {
          if (editingProduct) {
            onUpdateProduct(editingProduct.id, input);
          } else {
            onAddProduct({
              store_id: activeStore.id,
              ...input,
            });
          }
        }}
        onNotify={onNotify}
      />

      {/* Daily Sales Drill-Down Modal */}
      <DailySalesModal
        isOpen={dailyModalDay !== null}
        store={activeStore}
        orders={storeOrders}
        products={storeProducts}
        selectedDay={dailyModalDay ?? 'Mon'}
        language={language}
        onSelectDay={(day) => setDailyModalDay(day)}
        onClose={() => setDailyModalDay(null)}
        onInspectOrder={(order) => onOpenReceipt(order, false)}
      />
    </div>
  );
}
