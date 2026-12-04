import {
  AlertTriangle,
  Award,
  BarChart3,
  BellRing,
  CheckCheck,
  CheckCircle2,
  ClipboardList,
  Clock,
  Coffee,
  Crown,
  Download,
  Edit3,
  Eye,
  Handshake,
  History,
  Lock,
  MessageCircle,
  Minus,
  MoreHorizontal,
  Package,
  Pause,
  Plus,
  PlusCircle,
  Power,
  PowerOff,
  Receipt,
  Search,
  Settings,
  Share2,
  ShieldCheck,
  Sparkles,
  Store as StoreIcon,
  Trash2,
  Undo2,
  X,
  XCircle,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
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
  AdSlotBooking,
  DayOfWeek,
  Language,
  Order,
  OrderStatus,
  Product,
  Store,
  StoreCategory,
  StoreStatus,
  VendorType,
  WeeklySchedule,
} from '../types/jomorder';
import {
  DAYS_SUN_TO_SAT,
  addMinutesToTime24,
  buildSellerOrderWhatsAppMessage,
  buildWhatsAppUrl,
  computeSellerMetrics,
  createDefaultWeeklySchedule,
  filterSellerOrders,
  formatBreakReturnLabel,
  formatOrderTimestamp,
  formatRM,
  formatWeeklyScheduleSummary,
  generateOrdersCsv,
  getCampusDefaultPickupSpots,
  getPreviousOrderStatus,
  getStoreWeeklyChartPoints,
  resolveStoreDisplayedBadge,
  resolveStorePickupLocations,
  resolveStoreWeeklySchedule,
} from '../utils/commerce';
import { BadgeChip } from './BadgeChip';
import { DailySalesModal } from './DailySalesModal';
import { PrepSheetTab } from './PrepSheetTab';
import { ProductEditorModal } from './ProductEditorModal';
import { ProductImage } from './ProductImage';
import { DropdownMenu } from './ui';

interface SellerDashboardViewProps {
  stores: Store[];
  activeStore: Store | null;
  onSelectStore: (storeId: number) => void;
  products: Product[];
  orders: Order[];
  prepCheckedIds: Record<string, boolean>;
  campuses?: string[];
  language: Language;
  onSetStoreStatus: (storeId: number, status: StoreStatus, breakUntil?: string) => void;
  adBookings: AdSlotBooking[];
  onBookAdSlot: (storeId: number, productId: number, productName: string) => void;
  onCancelAdSlot: (storeId: number, productId: number) => void;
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

const CUSTOM_CAMPUS_OPTION = '__CUSTOM__';

export function SellerDashboardView({
  stores,
  activeStore,
  onSelectStore,
  products,
  orders,
  prepCheckedIds,
  campuses,
  language,
  onSetStoreStatus,
  adBookings,
  onBookAdSlot,
  onCancelAdSlot,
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
  const campusList = campuses && campuses.length > 0 ? campuses : [...MALAYSIAN_UNIVERSITIES];

  const [activeTab, setActiveTab] = useState<StudioTab>('orders');
  const [statusFilter, setStatusFilter] = useState<OrderStatus | 'All'>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [hoveredChartDay, setHoveredChartDay] = useState<string | null>(null);
  const [dailyModalDay, setDailyModalDay] = useState<string | null>(null);
  const [pendingBatchAction, setPendingBatchAction] = useState<'verify' | 'ready' | null>(null);

  // Settings form local state
  const [settingsName, setSettingsName] = useState('');
  const [settingsCampus, setSettingsCampus] = useState<string>(campusList[0] || MALAYSIAN_UNIVERSITIES[0]);
  const [customSettingsCampus, setCustomSettingsCampus] = useState('');
  const [settingsVendorType, setSettingsVendorType] =
    useState<VendorType>('Student Merchant');
  const [settingsCategory, setSettingsCategory] = useState<StoreCategory>('Campus Bites & Bakes');
  const [settingsTagline, setSettingsTagline] = useState('');
  const [settingsAnnouncement, setSettingsAnnouncement] = useState('');
  const [settingsSchedule, setSettingsSchedule] = useState<WeeklySchedule>(() =>
    createDefaultWeeklySchedule()
  );
  const [settingsPickups, setSettingsPickups] = useState('');
  const [breakModalOpen, setBreakModalOpen] = useState(false);
  const [breakUntilInput, setBreakUntilInput] = useState('');
  const [breakTimeError, setBreakTimeError] = useState('');
  const [settingsBasePrep, setSettingsBasePrep] = useState('8');
  const [settingsBank, setSettingsBank] = useState('');
  const [settingsIg, setSettingsIg] = useState('');
  const [settingsTg, setSettingsTg] = useState('');
  const [settingsTiktok, setSettingsTiktok] = useState('');
  const [settingsXhs, setSettingsXhs] = useState('');

  useEffect(() => {
    if (!activeStore) return;
    setSettingsName(activeStore.store_name);
    const listed = campusList.includes(activeStore.campus);
    setSettingsCampus(listed ? activeStore.campus : CUSTOM_CAMPUS_OPTION);
    setCustomSettingsCampus(listed ? '' : activeStore.campus);
    setSettingsVendorType(activeStore.vendor_type);
    setSettingsCategory(activeStore.category);
    setSettingsTagline(activeStore.tagline);
    setSettingsAnnouncement(activeStore.announcement);
    setSettingsSchedule(resolveStoreWeeklySchedule(activeStore));
    setSettingsPickups(resolveStorePickupLocations(activeStore).join(', '));
    const currentStatus =
      activeStore.store_status ?? (activeStore.is_open ? 'open' : 'paused');
    if (currentStatus === 'paused' && !activeStore.break_until) {
      setBreakUntilInput('');
      setBreakTimeError('');
      setBreakModalOpen(true);
    } else {
      setBreakModalOpen(false);
    }
    setSettingsBasePrep(String(activeStore.base_prep_time_minutes));
    setSettingsBank(activeStore.bank_details);
    setSettingsIg(activeStore.social_links.instagram ?? '');
    setSettingsTg(activeStore.social_links.telegram ?? '');
    setSettingsTiktok(activeStore.social_links.tiktok ?? '');
    setSettingsXhs(activeStore.social_links.xhs ?? '');
  }, [activeStore]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (pendingBatchAction === null && !breakModalOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setPendingBatchAction(null);
        setBreakModalOpen(false);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [pendingBatchAction, breakModalOpen]);

  const storeOrders = useMemo(
    () => (activeStore ? orders.filter((o) => o.store_id === activeStore.id) : []),
    [orders, activeStore]
  );

  const storeProducts = useMemo(
    () => (activeStore ? products.filter((p) => p.store_id === activeStore.id) : []),
    [products, activeStore]
  );

  const storeAdBookings = useMemo(
    () => (activeStore ? adBookings.filter((b) => b.store_id === activeStore.id) : []),
    [adBookings, activeStore]
  );

  const [showOrderHistory, setShowOrderHistory] = useState(false);

  // Completed/rejected orders are history: hidden unless toggled or explicitly filtered
  const filteredOrders = useMemo(() => {
    const base = filterSellerOrders(storeOrders, statusFilter, searchQuery);
    if (showOrderHistory || statusFilter !== 'All') return base;
    return base.filter((o) => o.status !== 'Completed' && o.status !== 'Rejected');
  }, [storeOrders, statusFilter, searchQuery, showOrderHistory]);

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
  const pendingOrders = storeOrders.filter((o) => o.status === 'Pending Verification');
  const preparingOrders = storeOrders.filter((o) => o.status === 'Preparing');
  const pendingCount = pendingOrders.length;
  const preparingCount = preparingOrders.length;
  const weeklyPoints = getStoreWeeklyChartPoints(activeStore, storeOrders, storeProducts);
  const maxWeeklyPoint = Math.max(100, ...weeklyPoints.map((d) => d.amount_rm));
  const highestPoint = weeklyPoints.reduce(
    (best, cur) => (cur.amount_rm > best.amount_rm ? cur : best),
    weeklyPoints[0]
  );
  const lowestPoint = weeklyPoints.reduce(
    (low, cur) => (cur.amount_rm < low.amount_rm ? cur : low),
    weeklyPoints[0]
  );
  const todayWeekdayKey = (['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const)[
    new Date().getDay()
  ];
  const storeBadge = resolveStoreDisplayedBadge(activeStore, orders);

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
    const resolvedCampus =
      settingsCampus === CUSTOM_CAMPUS_OPTION
        ? customSettingsCampus.trim()
        : settingsCampus.trim();
    if (!resolvedCampus) {
      onNotify(t('createStoreErrCampus'), 'warning');
      return;
    }
    for (const day of DAYS_SUN_TO_SAT) {
      const entry = settingsSchedule[day];
      if (entry.is_open && (!entry.open_time || !entry.close_time)) {
        onNotify(t('scheduleInvalidTimeErr'), 'warning');
        return;
      }
    }
    onUpdateStore(activeStore.id, {
      store_name: settingsName.trim() || activeStore.store_name,
      campus: resolvedCampus,
      vendor_type: settingsVendorType,
      category: settingsCategory,
      tagline: settingsTagline.trim() || activeStore.tagline,
      announcement: settingsAnnouncement.trim(),
      weekly_schedule: settingsSchedule,
      operating_hours: formatWeeklyScheduleSummary(settingsSchedule, 'en'),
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

  const batchAffectedOrders =
    pendingBatchAction === 'verify'
      ? pendingOrders
      : pendingBatchAction === 'ready'
        ? preparingOrders
        : [];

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
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg font-bold ${
                  activeStore.pro_plan === 'pro_annual'
                    ? 'bg-gradient-to-r from-amber-200 to-yellow-400 text-slate-950 shadow-[0_0_6px_rgba(251,191,36,0.45)]'
                    : 'bg-amber-100 dark:bg-amber-500/20 text-amber-900 dark:text-amber-300'
                }`}
              >
                <Crown className="w-3 h-3" aria-hidden="true" />
                {activeStore.pro_plan === 'pro_annual'
                  ? t('proAnnualActive')
                  : t('proActiveBadge')}
              </span>
            ) : null}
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
          {/* 3-state shop status: Open / Short Break / Closed */}
          <div
            className="inline-flex items-center gap-1 p-1 rounded-2xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
            role="group"
            aria-label={t('shopStatusLabel')}
          >
            {(
              [
                { id: 'open', label: t('statusOpenShort'), icon: Power, tone: 'bg-emerald-600 text-white shadow-sm' },
                { id: 'paused', label: t('statusBreakShort'), icon: Pause, tone: 'bg-amber-500 text-slate-950 shadow-sm' },
                { id: 'closed', label: t('statusClosedShort'), icon: PowerOff, tone: 'bg-rose-600 text-white shadow-sm' },
              ] as Array<{ id: StoreStatus; label: string; icon: typeof Power; tone: string }>
            ).map((opt) => {
              const active = (activeStore.store_status ?? (activeStore.is_open ? 'open' : 'paused')) === opt.id;
              const Icon = opt.icon;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    if (opt.id === 'paused' && !activeStore.break_until) {
                      setBreakUntilInput('');
                      setBreakTimeError('');
                      setBreakModalOpen(true);
                      return;
                    }
                    onSetStoreStatus(activeStore.id, opt.id);
                  }}
                  aria-pressed={active}
                  title={opt.label}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all duration-200 ${
                    active
                      ? opt.tone
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:-translate-y-0.5'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                  {opt.label}
                </button>
              );
            })}
          </div>

          {(activeStore.store_status ?? (activeStore.is_open ? 'open' : 'paused')) === 'paused' && (
            <button
              type="button"
              onClick={() => {
                setBreakUntilInput(activeStore.break_until ?? '');
                setBreakTimeError('');
                setBreakModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-amber-100 dark:bg-amber-500/20 text-amber-900 dark:text-amber-300 border border-amber-300 dark:border-amber-500/40 hover:bg-amber-200 dark:hover:bg-amber-500/30 transition-colors whitespace-nowrap"
              title={t('editBreakTimeBtn')}
            >
              <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              {activeStore.break_until
                ? formatBreakReturnLabel(activeStore, language)
                : t('editBreakTimeBtn')}
            </button>
          )}

          <DropdownMenu
            trigger={
              <>
                <MoreHorizontal className="w-4 h-4" aria-hidden="true" />
                <span className="hidden sm:inline">{t('settingsTitle')}</span>
              </>
            }
            triggerClassName="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-xl transition-colors whitespace-nowrap"
            items={[
              {
                label: t('launchHubBtn'),
                icon: <Share2 className="w-4 h-4 text-emerald-600" aria-hidden="true" />,
                onClick: () => onOpenShareShop(activeStore),
              },
              {
                label: t('previewBtn'),
                icon: <Eye className="w-4 h-4 text-slate-500" aria-hidden="true" />,
                onClick: () => onVisitStorefront(activeStore.id),
              },
              {
                label: t('exportCsvBtn'),
                icon: <Download className="w-4 h-4 text-slate-500" aria-hidden="true" />,
                onClick: handleExportCsv,
              },
              {
                label: t('badgesBtnLabel'),
                icon: <Award className="w-4 h-4 text-amber-500" aria-hidden="true" />,
                onClick: () => onOpenBadgeModal('seller'),
              },
              {
                label: t('upgradeProBtn'),
                icon: <Crown className="w-4 h-4 text-amber-500" aria-hidden="true" />,
                onClick: onOpenProModal,
              },
            ]}
          />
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
          <div className="space-y-1 sm:w-[175px] shrink-0">
            <div className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-400 uppercase">
              <BarChart3 className="w-3.5 h-3.5" aria-hidden="true" />
              {t('weeklySalesTitle')}
            </div>
            <div className="font-mono text-lg font-extrabold text-slate-900 dark:text-white tabular-nums">
              {formatRM(weeklyPoints.reduce((s, d) => s + d.amount_rm, 0))}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
              {t('sellerTrendSub')}
            </div>
          </div>

          <div className="flex-1 grid grid-cols-7 gap-1.5 items-end h-16 pt-2">
            {weeklyPoints.map((pt, idx) => {
              const isHovered = hoveredChartDay === pt.day;
              const isToday = pt.day === todayWeekdayKey;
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
                      className={`pointer-events-none absolute bottom-full mb-2 ${tooltipHorizontalClass} z-30 w-56 rounded-xl bg-slate-950 text-white border border-emerald-500/40 shadow-xl px-3 py-2.5 text-[11px] leading-tight`}
                    >
                      <div className="flex items-center justify-between gap-2 font-bold">
                        <span className="flex items-center gap-1.5 text-amber-300">
                          {translateWeekday(language, pt.day)}
                          {isToday && (
                            <span className="px-1.5 py-0.5 rounded bg-sky-500/25 text-sky-300 text-[9px] font-extrabold uppercase">
                              {t('chartTodayTag')}
                            </span>
                          )}
                        </span>
                        <span className="font-mono tabular-nums">{formatRM(pt.amount_rm)}</span>
                      </div>
                      <div className="text-[10px] text-emerald-200 mt-0.5 tabular-nums">
                        {pt.orders_count} {t('chartOrdersShort')} · {pt.units_sold}{' '}
                        {t('chartUnitsShort')}
                      </div>
                      {highestPoint && lowestPoint && (
                        <div className="mt-1.5 pt-1.5 border-t border-slate-800 space-y-0.5 text-[10px] tabular-nums">
                          <div className="flex items-center justify-between gap-2 text-emerald-300 font-semibold">
                            <span>▲ {t('chartHighestDay')}</span>
                            <span className="font-mono">
                              {translateWeekday(language, highestPoint.day)} ·{' '}
                              {formatRM(highestPoint.amount_rm)}
                            </span>
                          </div>
                          <div className="flex items-center justify-between gap-2 text-rose-300 font-semibold">
                            <span>▼ {t('chartLowestDay')}</span>
                            <span className="font-mono">
                              {translateWeekday(language, lowestPoint.day)} ·{' '}
                              {formatRM(lowestPoint.amount_rm)}
                            </span>
                          </div>
                        </div>
                      )}
                      <div className="text-[10px] text-slate-400 mt-1.5">{t('chartClickToInspect')}</div>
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
                    aria-label={`${translateWeekday(language, pt.day)}${isToday ? ` (${t('chartTodayTag')})` : ''}: ${formatRM(pt.amount_rm)}, ${pt.orders_count} ${t('chartOrdersShort')} — ${t('chartClickToInspect')}`}
                    className="w-full h-full flex flex-col items-center justify-end group focus:outline-none"
                  >
                    <div
                      style={{ height: `${barPct}%` }}
                      className={`relative w-full rounded-t transition-colors ${
                        isHovered
                          ? isToday
                            ? 'bg-amber-400 dark:bg-amber-300 ring-2 ring-sky-400 dark:ring-cyan-300'
                            : 'bg-amber-400 dark:bg-amber-300 ring-2 ring-amber-400/50'
                          : isToday
                            ? 'bg-gradient-to-t from-sky-500 to-cyan-400 dark:from-sky-500 dark:to-cyan-300 ring-2 ring-sky-400/70 dark:ring-cyan-300/70 shadow-sm group-hover:from-amber-400 group-hover:to-amber-300'
                            : 'bg-emerald-500 dark:bg-emerald-400 group-hover:bg-amber-400 dark:group-hover:bg-amber-300'
                      }`}
                    >
                      {isToday && (
                        <span
                          className="absolute -top-2 left-1/2 -translate-x-1/2 w-1.5 h-1.5 rounded-full bg-sky-500 dark:bg-cyan-300"
                          aria-hidden="true"
                        />
                      )}
                    </div>
                    <span
                      className={`text-[9px] mt-1 transition-colors ${
                        isToday
                          ? 'font-extrabold text-sky-600 dark:text-cyan-300 underline decoration-2 underline-offset-2'
                          : isHovered
                            ? 'font-bold text-emerald-700 dark:text-amber-300'
                            : 'font-bold text-slate-400 group-hover:text-slate-700 dark:group-hover:text-slate-200'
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
              className={`inline-flex items-center gap-2 px-5 py-2.5 text-sm font-bold rounded-2xl transition-all whitespace-nowrap shrink-0 ${
                active
                  ? 'grad-brand text-white shadow-md'
                  : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 hover:-translate-y-0.5'
              }`}
            >
              <Icon className="w-4 h-4" aria-hidden="true" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: QUEUE ORDERS + BATCH ACTIONS + AI SCANNER */}
      {activeTab === 'orders' && (
        <div className="space-y-6">
          {/* 1-Tap Batch Actions & Search/Filter Bar */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={pendingCount === 0}
                onClick={() => setPendingBatchAction('verify')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-200 dark:disabled:bg-slate-800 disabled:text-slate-500 text-white rounded-xl transition-all"
              >
                <CheckCheck className="w-3.5 h-3.5" aria-hidden="true" />
                {t('verifyAllBtn')} ({pendingCount})
              </button>

              <button
                type="button"
                disabled={preparingCount === 0}
                onClick={() => setPendingBatchAction('ready')}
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

          {/* Status Filter Pills + order-history toggle */}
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
            {statusFilter === 'All' && (
              <button
                type="button"
                onClick={() => setShowOrderHistory((prev) => !prev)}
                aria-pressed={showOrderHistory}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 ml-auto transition-colors ${
                  showOrderHistory
                    ? 'bg-emerald-600 text-white'
                    : 'bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-600 text-slate-500 dark:text-slate-400 hover:border-emerald-400 hover:text-emerald-600'
                }`}
              >
                <History className="w-3.5 h-3.5" aria-hidden="true" />
                {t('orderHistoryTitle')}
              </button>
            )}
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
                        #{order.id}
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
                          {t('queuePrefix')} #{order.queue_number} · {order.pickup_spot} ·{' '}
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
                      ) : null}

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
                      {(() => {
                        const previousStatus = getPreviousOrderStatus(order);
                        if (!previousStatus) return null;
                        return (
                          <button
                            type="button"
                            onClick={() => onUpdateOrderStatus(order.id, previousStatus)}
                            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded-xl transition-colors"
                          >
                            <Undo2 className="w-3.5 h-3.5" aria-hidden="true" />
                            {t('revertToStatusPrefix')} {translateOrderStatus(language, previousStatus)}
                          </button>
                        );
                      })()}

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
          <div>
            <h2 className="font-display text-lg font-extrabold text-slate-900 dark:text-white">
              {t('settingsTitle')}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">{t('settingsDesc')}</p>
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
                  if (nextCampus === CUSTOM_CAMPUS_OPTION) {
                    const trimmed = customSettingsCampus.trim();
                    if (trimmed) {
                      setSettingsPickups(getCampusDefaultPickupSpots(trimmed).join(', '));
                    }
                  } else {
                    setSettingsPickups(getCampusDefaultPickupSpots(nextCampus).join(', '));
                  }
                }}
                className="w-full px-3.5 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 rounded-xl"
              >
                {campusList.map((uni) => (
                  <option key={uni} value={uni}>
                    {uni}
                  </option>
                ))}
                <option value={CUSTOM_CAMPUS_OPTION}>{t('addNewSchoolOption')}</option>
              </select>
            </div>
          </div>

          {settingsCampus === CUSTOM_CAMPUS_OPTION && (
            <div>
              <label
                htmlFor="set-custom-campus"
                className="block text-xs font-semibold text-emerald-700 dark:text-emerald-400 mb-1"
              >
                {t('customSchoolNameLabel')}
              </label>
              <input
                id="set-custom-campus"
                type="text"
                value={customSettingsCampus}
                onChange={(e) => setCustomSettingsCampus(e.target.value)}
                placeholder={t('customSchoolPlaceholder')}
                className="w-full px-3.5 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-white border border-emerald-300 dark:border-emerald-700 rounded-xl"
              />
            </div>
          )}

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

          <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/40 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-xs font-bold text-slate-800 dark:text-white flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                  {t('operatingHoursLabel')}
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  {t('weeklyHoursSub')}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    const mon = settingsSchedule.Mon;
                    setSettingsSchedule((prev) => ({
                      ...prev,
                      Mon: { ...mon },
                      Tue: { ...mon },
                      Wed: { ...mon },
                      Thu: { ...mon },
                      Fri: { ...mon },
                    }));
                  }}
                  className="px-2.5 py-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/30 hover:bg-emerald-100 rounded-lg transition-colors"
                >
                  {t('copyDayToWeekdaysBtn')}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const source =
                      DAYS_SUN_TO_SAT.map((d) => settingsSchedule[d]).find((s) => s.is_open) ??
                      settingsSchedule.Mon;
                    setSettingsSchedule((prev) => {
                      const next = { ...prev };
                      for (const day of DAYS_SUN_TO_SAT) {
                        next[day] = { ...source };
                      }
                      return next;
                    });
                  }}
                  className="px-2.5 py-1 text-[11px] font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition-colors"
                >
                  {t('copyDayToAllBtn')}
                </button>
              </div>
            </div>

            <div className="divide-y divide-slate-200/80 dark:divide-slate-700/80 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 overflow-hidden">
              {DAYS_SUN_TO_SAT.map((day: DayOfWeek) => {
                const entry = settingsSchedule[day];
                return (
                  <div
                    key={day}
                    className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-2.5 px-3.5 py-2.5"
                  >
                    <div className="flex items-center gap-3 min-w-[130px]">
                      <span className="w-10 text-xs font-extrabold text-slate-800 dark:text-slate-100">
                        {translateWeekday(language, day)}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setSettingsSchedule((prev) => ({
                            ...prev,
                            [day]: { ...prev[day], is_open: !prev[day].is_open },
                          }))
                        }
                        aria-pressed={entry.is_open}
                        className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition-colors ${
                          entry.is_open
                            ? 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/30'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-700'
                        }`}
                      >
                        {entry.is_open ? t('dayOpenBadge') : t('dayClosedBadge')}
                      </button>
                    </div>

                    {entry.is_open ? (
                      <div className="flex items-center gap-2 text-xs">
                        <input
                          type="time"
                          aria-label={`${translateWeekday(language, day)} open time`}
                          value={entry.open_time}
                          onChange={(e) =>
                            setSettingsSchedule((prev) => ({
                              ...prev,
                              [day]: { ...prev[day], open_time: e.target.value },
                            }))
                          }
                          className="px-2.5 py-1.5 text-xs font-mono bg-white dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 rounded-lg"
                        />
                        <span className="text-slate-400 font-bold">–</span>
                        <input
                          type="time"
                          aria-label={`${translateWeekday(language, day)} close time`}
                          value={entry.close_time}
                          onChange={(e) =>
                            setSettingsSchedule((prev) => ({
                              ...prev,
                              [day]: { ...prev[day], close_time: e.target.value },
                            }))
                          }
                          className="px-2.5 py-1.5 text-xs font-mono bg-white dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 rounded-lg"
                        />
                      </div>
                    ) : (
                      <span className="text-xs font-medium text-slate-400 dark:text-slate-500 italic">
                        {t('dayClosedBadge')}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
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

          {/* Pro Product Ad slots (Pro merchants only) */}
          <div className="rounded-2xl border border-amber-300/60 dark:border-amber-500/40 bg-amber-50/60 dark:bg-amber-500/10 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-amber-800 dark:text-amber-300">
                <Crown className="w-3.5 h-3.5" aria-hidden="true" />
                {t('adSlotManagerTitle')}
              </span>
              <span className="text-[10px] font-bold text-amber-700 dark:text-amber-400">
                {t('adSlotRulesLabel')}
              </span>
            </div>

            {!activeStore.is_pro_member ? (
              <p className="text-[11px] font-semibold text-amber-800 dark:text-amber-300/90">
                {t('adSlotProOnlyNote')}
              </p>
            ) : (
              <>
                {storeAdBookings.length > 0 && (
                  <div className="space-y-1.5">
                    {storeAdBookings.map((b) => {
                      const product = storeProducts.find((p) => p.id === b.product_id);
                      return (
                        <div
                          key={`${b.store_id}-${b.product_id}`}
                          className="flex items-center justify-between gap-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 px-3 py-2"
                        >
                          <span className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">
                            {product?.name ?? `#${b.product_id}`}
                          </span>
                          <span className="flex items-center gap-2 shrink-0">
                            <span className="text-[10px] font-semibold text-amber-700 dark:text-amber-400">
                              {t('adSlotDaysLeftPrefix')}{' '}
                              {Math.max(
                                0,
                                Math.ceil(
                                  (new Date(b.posted_at).getTime() +
                                    7 * 24 * 60 * 60 * 1000 -
                                    Date.now()) /
                                    (24 * 60 * 60 * 1000)
                                )
                              )}{' '}
                              {t('adSlotDaysSuffix')}
                            </span>
                            <button
                              type="button"
                              onClick={() => onCancelAdSlot(activeStore.id, b.product_id)}
                              className="px-2 py-1 rounded-lg text-[10px] font-bold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                            >
                              {t('reviewDeleteBtn')}
                            </button>
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}

                {storeProducts.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400">
                      {t('adSlotBookFromLabel')}
                    </span>
                    {storeProducts.map((p) => {
                      const isBooked = storeAdBookings.some((b) => b.product_id === p.id);
                      return (
                        <button
                          key={p.id}
                          type="button"
                          disabled={isBooked}
                          onClick={() => onBookAdSlot(activeStore.id, p.id, p.name)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all ${
                            isBooked
                              ? 'bg-slate-100 dark:bg-slate-800 text-slate-400 cursor-not-allowed line-through'
                              : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:border-amber-400 hover:-translate-y-0.5'
                          }`}
                          title={isBooked ? undefined : t('adSlotBookBtn')}
                        >
                          {p.name}
                        </button>
                      );
                    })}
                  </div>
                )}
              </>
            )}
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

      {/* Double-Confirm Modal for Bulk Batch Actions */}
      {pendingBatchAction !== null && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
          aria-label={
            pendingBatchAction === 'verify'
              ? t('batchVerifyConfirmTitle')
              : t('batchReadyConfirmTitle')
          }
          onClick={() => setPendingBatchAction(null)}
        >
          <div
            className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl max-w-md w-full overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                    pendingBatchAction === 'verify'
                      ? 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                      : 'bg-amber-100 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300'
                  }`}
                >
                  <AlertTriangle className="w-4 h-4" aria-hidden="true" />
                </div>
                <h2 className="font-display text-base font-extrabold text-slate-900 dark:text-white">
                  {pendingBatchAction === 'verify'
                    ? t('batchVerifyConfirmTitle')
                    : t('batchReadyConfirmTitle')}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setPendingBatchAction(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
                aria-label={t('closeBtn')}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {pendingBatchAction === 'verify'
                  ? `${t('batchVerifyConfirmDescPrefix')} ${batchAffectedOrders.length} ${t('batchVerifyConfirmDescSuffix')}`
                  : `${t('batchReadyConfirmDescPrefix')} ${batchAffectedOrders.length} ${t('batchReadyConfirmDescSuffix')}`}
              </p>

              {batchAffectedOrders.length > 0 && (
                <div className="bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-2xl p-3.5 space-y-2">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    {t('batchAffectedOrdersLabel')}
                  </div>
                  <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto">
                    {batchAffectedOrders.map((ord) => (
                      <span
                        key={ord.id}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200"
                      >
                        <span className="font-mono font-extrabold text-emerald-700 dark:text-emerald-400">
                          #{ord.id}
                        </span>
                        <span>· {ord.buyer_name}</span>
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex items-center justify-end gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setPendingBatchAction(null)}
                  className="px-4 py-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl"
                >
                  {t('cancelBtn')}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (pendingBatchAction === 'verify') {
                      onBatchVerifyAllPending(activeStore.id);
                    } else {
                      onBatchMarkAllReady(activeStore.id);
                    }
                    setPendingBatchAction(null);
                  }}
                  className={`inline-flex items-center gap-1.5 px-5 py-2.5 text-xs font-extrabold rounded-xl transition-all active:scale-95 ${
                    pendingBatchAction === 'verify'
                      ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                      : 'bg-amber-400 hover:bg-amber-300 text-slate-950'
                  }`}
                >
                  {pendingBatchAction === 'verify' ? (
                    <CheckCheck className="w-3.5 h-3.5" aria-hidden="true" />
                  ) : (
                    <BellRing className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                  {pendingBatchAction === 'verify'
                    ? t('batchVerifyConfirmBtn')
                    : t('batchReadyConfirmBtn')}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Break Time Reminder Modal — prompts seller when going on Short Break without a return time */}
      {breakModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
          aria-label={t('breakTimeModalTitle')}
          onClick={() => setBreakModalOpen(false)}
        >
          <div
            className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl max-w-md w-full overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl flex items-center justify-center bg-amber-100 dark:bg-amber-500/20 text-amber-700 dark:text-amber-300">
                  <Coffee className="w-4 h-4" aria-hidden="true" />
                </div>
                <h3 className="font-display text-base font-extrabold text-slate-900 dark:text-white">
                  {t('breakTimeModalTitle')}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setBreakModalOpen(false)}
                className="p-2 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
                aria-label={t('closeBtn')}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                {t('breakTimeModalDesc')}
              </p>

              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                  {t('breakTimePresetsLabel')}
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {(
                    [
                      { mins: 15, label: t('breakPreset15m') },
                      { mins: 30, label: t('breakPreset30m') },
                      { mins: 60, label: t('breakPreset1h') },
                      { mins: 120, label: t('breakPreset2h') },
                    ] as const
                  ).map((preset) => (
                    <button
                      key={preset.mins}
                      type="button"
                      onClick={() => {
                        setBreakUntilInput(addMinutesToTime24(preset.mins));
                        setBreakTimeError('');
                      }}
                      className="px-3 py-2 text-xs font-bold rounded-xl bg-amber-50 dark:bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-500/30 hover:bg-amber-100 dark:hover:bg-amber-500/25 transition-colors"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label
                  htmlFor="break-until-time-input"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  {t('breakTimeUntilLabel')}
                </label>
                <input
                  id="break-until-time-input"
                  type="time"
                  value={breakUntilInput}
                  onChange={(e) => {
                    setBreakUntilInput(e.target.value);
                    if (e.target.value) setBreakTimeError('');
                  }}
                  className="w-full px-3.5 py-2.5 text-sm font-mono bg-white dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>

              {breakTimeError && (
                <div className="flex items-start gap-2 rounded-xl bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-500/30 px-3.5 py-2.5 text-xs font-semibold text-rose-700 dark:text-rose-300">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{breakTimeError}</span>
                </div>
              )}

              <div className="flex items-center justify-end gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setBreakModalOpen(false)}
                  className="px-4 py-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl"
                >
                  {t('cancelBtn')}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const cleanTime = breakUntilInput.trim();
                    if (!cleanTime) {
                      setBreakTimeError(t('breakTimeMissingWarn'));
                      return;
                    }
                    onSetStoreStatus(activeStore.id, 'paused', cleanTime);
                    setBreakModalOpen(false);
                  }}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 text-xs font-extrabold rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 transition-all active:scale-95"
                >
                  <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                  {t('confirmBreakTimeBtn')}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
