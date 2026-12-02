import {
  BellRing,
  CheckCheck,
  CheckCircle2,
  ClipboardList,
  Delete,
  Download,
  Edit3,
  Eye,
  Handshake,
  KeyRound,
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
  Sparkles,
  Store as StoreIcon,
  Trash2,
  XCircle,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import type {
  AIReceiptScanResult,
  Order,
  OrderStatus,
  Product,
  Store,
  StoreCategory,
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
} from '../utils/commerce';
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
  expressPinSignal: number;
  autoScanPendingSignal: number;
  onToggleStoreOpen: (storeId: number) => void;
  onUpdateStore: (storeId: number, patch: Partial<Store>) => void;
  onUpdateOrderStatus: (orderId: number, status: OrderStatus) => void;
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
    image_url: string;
    tags: string[];
  }) => void;
  onUpdateProduct: (productId: number, patch: Partial<Product>) => void;
  onChangeProductStock: (productId: number, value: number, mode: 'delta' | 'set') => void;
  onDeleteProduct: (productId: number) => void;
  onOpenCreateStore: () => void;
  onOpenShareShop: (store: Store) => void;
  onVisitStorefront: (storeId: number) => void;
  onNotify: (text: string, type?: 'success' | 'info' | 'warning') => void;
}

type StudioTab = 'orders' | 'prep' | 'products' | 'settings';

const STATUS_FILTERS: Array<OrderStatus | 'All'> = [
  'All',
  'Pending Verification',
  'Preparing Order',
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
  expressPinSignal,
  autoScanPendingSignal,
  onToggleStoreOpen,
  onUpdateStore,
  onUpdateOrderStatus,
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
  onVisitStorefront,
  onNotify,
}: SellerDashboardViewProps) {
  const [activeTab, setActiveTab] = useState<StudioTab>('orders');
  const [statusFilter, setStatusFilter] = useState<OrderStatus | 'All'>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [expressPinInput, setExpressPinInput] = useState('');
  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  const expressPinRef = useRef<HTMLInputElement | null>(null);

  // Settings form local state
  const [settingsName, setSettingsName] = useState('');
  const [settingsCategory, setSettingsCategory] = useState<StoreCategory>('Campus Bites & Bakes');
  const [settingsTagline, setSettingsTagline] = useState('');
  const [settingsAnnouncement, setSettingsAnnouncement] = useState('');
  const [settingsPickups, setSettingsPickups] = useState('');
  const [settingsBatches, setSettingsBatches] = useState('');
  const [settingsFee, setSettingsFee] = useState('1.50');
  const [settingsThreshold, setSettingsThreshold] = useState('18.00');
  const [settingsBank, setSettingsBank] = useState('');
  const [settingsIg, setSettingsIg] = useState('');

  useEffect(() => {
    if (!activeStore) return;
    setSettingsName(activeStore.store_name);
    setSettingsCategory(activeStore.category);
    setSettingsTagline(activeStore.tagline);
    setSettingsAnnouncement(activeStore.announcement);
    setSettingsPickups(activeStore.pickup_locations.join(', '));
    setSettingsBatches(activeStore.drop_batches.join(', '));
    setSettingsFee(activeStore.delivery_fee.toFixed(2));
    setSettingsThreshold(activeStore.free_delivery_threshold.toFixed(2));
    setSettingsBank(activeStore.bank_details);
    setSettingsIg(activeStore.instagram_handle ?? '');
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

  // Tour 2 signal: open AI Receipt Scanner on pending Order #1042
  useEffect(() => {
    if (autoScanPendingSignal === 0 || !activeStore) return;
    setActiveTab('orders');
    const storeOrders = orders.filter((o) => o.store_id === activeStore.id);
    const pendingTarget =
      storeOrders.find((o) => o.id === 1042) ??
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
        <StoreIcon className="w-12 h-12 text-emerald-600 mx-auto" aria-hidden="true" />
        <h1 className="font-display text-2xl font-extrabold text-slate-900">
          Launch Your First Creator Drop Shop
        </h1>
        <p className="text-sm text-slate-500 max-w-md mx-auto">
          You don&apos;t have a creator shop yet. Launch one in 60 seconds or switch to Creator: Chloe
          or Creator: Hafiz in the top navbar.
        </p>
        <button
          type="button"
          onClick={onOpenCreateStore}
          className="px-6 py-3 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold rounded-xl"
        >
          Launch Creator Drop
        </button>
      </div>
    );
  }

  const metrics = computeSellerMetrics(activeStore.id, orders, products);
  const pendingCount = storeOrders.filter((o) => o.status === 'Pending Verification').length;
  const preparingCount = storeOrders.filter((o) => o.status === 'Preparing Order').length;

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
    onNotify(`Exported ${storeOrders.length} orders to CSV.`, 'success');
  };

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateStore(activeStore.id, {
      store_name: settingsName.trim() || activeStore.store_name,
      category: settingsCategory,
      tagline: settingsTagline.trim() || activeStore.tagline,
      announcement: settingsAnnouncement.trim(),
      pickup_locations: settingsPickups
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      drop_batches: settingsBatches
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      delivery_fee: Math.max(0, Number.parseFloat(settingsFee) || 0),
      free_delivery_threshold: Math.max(0, Number.parseFloat(settingsThreshold) || 0),
      bank_details: settingsBank.trim() || activeStore.bank_details,
      instagram_handle: settingsIg.trim() || undefined,
    });
  };

  const getStatusPillClass = (status: OrderStatus) => {
    switch (status) {
      case 'Pending Verification':
        return 'bg-amber-100 text-amber-900 border-amber-200';
      case 'Preparing Order':
        return 'bg-sky-100 text-sky-900 border-sky-200';
      case 'Ready for Pickup':
        return 'bg-emerald-100 text-emerald-900 border-emerald-200';
      case 'Completed':
        return 'bg-slate-200 text-slate-800 border-slate-300';
      case 'Rejected':
        return 'bg-rose-100 text-rose-900 border-rose-200';
    }
  };

  const isExpressPaid =
    expressOrder &&
    (expressOrder.status === 'Preparing Order' ||
      expressOrder.status === 'Ready for Pickup' ||
      expressOrder.status === 'Completed');

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 pb-24 md:pb-16 space-y-6">
      {/* Studio Header */}
      <section className="bg-white border border-slate-200 rounded-3xl p-5 sm:p-6 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold">
              Creator Studio
            </span>
            {stores.length > 1 && (
              <select
                value={activeStore.id}
                onChange={(e) => onSelectStore(Number(e.target.value))}
                aria-label="Select active creator shop"
                className="px-2.5 py-1 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-lg"
              >
                {stores.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.store_name}
                  </option>
                ))}
              </select>
            )}
          </div>
          <h1 className="font-display text-2xl font-extrabold text-slate-900">
            {activeStore.store_name}
          </h1>
          <p className="text-xs text-slate-500">
            Verify DuitNow receipts with AI, run kitchen prep counts, and hand over drops by PIN.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onToggleStoreOpen(activeStore.id)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-xl border transition-colors ${
              activeStore.is_open
                ? 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
                : 'bg-rose-50 text-rose-800 border-rose-200 hover:bg-rose-100'
            }`}
          >
            <Power className="w-3.5 h-3.5" aria-hidden="true" />
            {activeStore.is_open ? 'Drop Live' : 'Drop Paused'}
          </button>

          <button
            type="button"
            onClick={() => onOpenShareShop(activeStore)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-xl"
          >
            <Share2 className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
            Drop Poster
          </button>

          <button
            type="button"
            onClick={() => onVisitStorefront(activeStore.id)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-xl"
          >
            <Eye className="w-3.5 h-3.5" aria-hidden="true" />
            Preview Shop
          </button>

          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            Export CSV
          </button>
        </div>
      </section>

      {/* Bento KPI Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <div className="text-xs text-slate-500 font-medium">Confirmed + Pending Revenue</div>
          <div className="font-mono text-2xl font-extrabold text-emerald-700 mt-1 tabular-nums">
            {formatRM(metrics.totalRevenue)}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <div className="text-xs text-slate-500 font-medium">Needs Receipt Check</div>
          <div className="font-mono text-2xl font-extrabold text-amber-600 mt-1 tabular-nums">
            {metrics.pendingCount}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <div className="text-xs text-slate-500 font-medium">Total Drop Orders</div>
          <div className="font-mono text-2xl font-extrabold text-slate-900 mt-1 tabular-nums">
            {metrics.totalOrders}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <div className="text-xs text-slate-500 font-medium">Catalog Items</div>
          <div className="font-mono text-2xl font-extrabold text-slate-900 mt-1 tabular-nums">
            {metrics.totalProducts}
          </div>
        </div>
      </section>

      {/* Studio Tabs */}
      <div
        className="flex items-center gap-2 overflow-x-auto border-b border-slate-200 pb-3"
        role="tablist"
        aria-label="Creator Studio sections"
      >
        {[
          { id: 'orders' as const, label: `Live Orders (${storeOrders.length})`, icon: Receipt },
          { id: 'prep' as const, label: 'Prep Counter & Broadcast', icon: ClipboardList },
          { id: 'products' as const, label: `Drop Catalog (${storeProducts.length})`, icon: Package },
          { id: 'settings' as const, label: 'Shop Settings', icon: Settings },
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
                  : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
              }`}
            >
              <Icon className="w-3.5 h-3.5" aria-hidden="true" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: ORDERS + POS PIN KEYPAD + AI SCANNER + BATCH ACTIONS */}
      {activeTab === 'orders' && (
        <div className="space-y-6">
          {/* POS-Style Rapid PIN Handover Bar */}
          <section className="bg-gradient-to-br from-slate-950 via-emerald-950 to-slate-900 text-white rounded-3xl p-5 sm:p-6 border border-emerald-700/60 shadow-lg">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left: Input + Keypad */}
              <div className="lg:col-span-5 space-y-3">
                <div className="flex items-center gap-2 text-amber-300 text-xs font-extrabold uppercase tracking-wider">
                  <KeyRound className="w-4 h-4" aria-hidden="true" />
                  POS Rapid PIN Collection Keypad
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
                    placeholder="Enter 4-digit PIN (e.g. 4821)"
                    aria-label="Express pickup 4-digit PIN"
                    className="flex-1 px-4 py-3 text-lg font-mono font-extrabold tracking-[0.25em] bg-white text-slate-950 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-400"
                  />
                  {expressPinInput && (
                    <button
                      type="button"
                      onClick={() => setExpressPinInput('')}
                      className="px-3 py-3 text-xs font-bold bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl"
                    >
                      Clear
                    </button>
                  )}
                </div>

                {/* Clickable Numeric Keypad */}
                <div className="grid grid-cols-6 gap-1.5" aria-label="Numeric PIN keypad">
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
                    aria-label="Backspace PIN digit"
                  >
                    <Delete className="w-3.5 h-3.5" aria-hidden="true" />
                    Del
                  </button>
                </div>

                {/* Quick Active PIN Pills */}
                {activePickupPins.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    <span className="text-[11px] text-emerald-200/80 font-medium">
                      Active PINs:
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

              {/* Right: Matched Order Handover Card */}
              <div className="lg:col-span-7">
                {expressOrder ? (
                  <div className="bg-white text-slate-900 rounded-2xl p-5 space-y-4 shadow-md">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-lg font-extrabold text-slate-950">
                            PIN #{expressOrder.pickup_pin}
                          </span>
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-xs font-extrabold ${
                              isExpressPaid
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-amber-100 text-amber-900'
                            }`}
                          >
                            {isExpressPaid ? 'PAID ✅' : 'VERIFY RECEIPT ⚠️'}
                          </span>
                        </div>
                        <h3 className="font-display text-xl font-extrabold text-slate-900 mt-1">
                          {expressOrder.buyer_name}
                        </h3>
                        <p className="text-xs text-slate-500">
                          {expressOrder.fulfillment_type} · {expressOrder.fulfillment_detail}
                        </p>
                      </div>
                      <div className="text-right">
                        <div className="text-[11px] text-slate-500">Total</div>
                        <div className="font-mono text-lg font-extrabold text-emerald-700">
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
                          onClick={() => onUpdateOrderStatus(expressOrder.id, 'Completed')}
                          className="flex-1 py-3 px-4 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-extrabold rounded-xl flex items-center justify-center gap-2 transition-all active:scale-95"
                        >
                          <Handshake className="w-4 h-4" aria-hidden="true" />
                          Hand Over &amp; Complete
                        </button>
                      ) : (
                        <span className="flex-1 py-2.5 px-4 bg-slate-100 text-slate-700 text-xs font-bold rounded-xl text-center">
                          Status: {expressOrder.status}
                        </span>
                      )}

                      <button
                        type="button"
                        onClick={() => onOpenReceipt(expressOrder, false)}
                        className="px-4 py-3 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold rounded-xl"
                      >
                        Inspect Receipt
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="h-full min-h-[180px] rounded-2xl border border-emerald-700/60 bg-emerald-950/50 p-6 flex flex-col items-center justify-center text-center">
                    <KeyRound className="w-8 h-8 text-amber-300/70 mb-2" aria-hidden="true" />
                    <p className="text-sm font-bold text-white">
                      {expressPinInput.length === 4
                        ? `No order found for PIN #${expressPinInput}`
                        : 'Type or tap a 4-digit PIN for 1-second handover'}
                    </p>
                    <p className="text-xs text-emerald-200/80 mt-1">
                      Try tapping #4821 or #7392 to verify items &amp; complete pickup immediately.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* 1-Tap Batch Actions & Search/Filter Bar */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-white border border-slate-200 rounded-2xl p-4">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={pendingCount === 0}
                onClick={() => onBatchVerifyAllPending(activeStore.id)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-200 disabled:text-slate-500 text-white rounded-xl transition-all"
              >
                <CheckCheck className="w-3.5 h-3.5" aria-hidden="true" />
                Verify All Receipts ({pendingCount})
              </button>

              <button
                type="button"
                disabled={preparingCount === 0}
                onClick={() => onBatchMarkAllReady(activeStore.id)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold bg-amber-400 hover:bg-amber-300 disabled:bg-slate-200 disabled:text-slate-500 text-slate-950 rounded-xl transition-all"
              >
                <BellRing className="w-3.5 h-3.5" aria-hidden="true" />
                Drop Ready! Alert All Buyers ({preparingCount})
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
                placeholder="Search PIN, buyer, or phone..."
                aria-label="Filter seller orders"
                className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600"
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
                      ? 'bg-slate-900 text-white'
                      : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {st}
                </button>
              );
            })}
          </div>

          {/* Order Cards */}
          {filteredOrders.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-3xl p-10 text-center text-sm text-slate-500">
              No orders match this filter.
            </div>
          ) : (
            <div className="space-y-4">
              {filteredOrders.map((order) => (
                <article
                  key={order.id}
                  className="bg-white border border-slate-200 rounded-3xl p-5 sm:p-6 space-y-4 shadow-2xs"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <span className="px-3 py-1.5 rounded-xl bg-slate-950 text-amber-300 font-mono text-base font-extrabold">
                        #{order.pickup_pin}
                      </span>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-display text-base font-extrabold text-slate-900">
                            {order.buyer_name}
                          </h3>
                          <span className="text-xs font-mono text-slate-500">
                            +{order.buyer_phone}
                          </span>
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${getStatusPillClass(
                              order.status
                            )}`}
                          >
                            {order.status}
                          </span>
                        </div>
                        <div className="text-xs text-slate-500 mt-0.5">
                          Order #{order.id} · {order.batch_slot} · {order.fulfillment_type} (
                          {order.fulfillment_detail}) · {formatOrderTimestamp(order.created_at)}
                        </div>
                      </div>
                    </div>

                    <div className="text-right">
                      <div className="text-[11px] text-slate-500">Order Total</div>
                      <div className="font-mono text-lg font-extrabold text-emerald-700 tabular-nums">
                        {formatRM(order.total_price)}
                      </div>
                    </div>
                  </div>

                  {/* Items & AI Scan Summary */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-slate-50 border border-slate-200 rounded-2xl p-4">
                    <div className="space-y-1">
                      {order.items.map((item, idx) => (
                        <div key={`${item.product_id}-${idx}`} className="text-xs text-slate-800">
                          <span className="font-bold">
                            {item.qty}x {item.name}
                          </span>
                          {item.custom_note && (
                            <span className="ml-1.5 text-amber-800 font-semibold">
                              — Note: {item.custom_note}
                            </span>
                          )}
                        </div>
                      ))}
                    </div>

                    <div className="flex flex-wrap items-center md:justify-end gap-2">
                      {order.ai_scan_result ? (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-100 text-emerald-900 text-xs font-bold">
                          <Sparkles className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                          {order.ai_scan_result.reference_no} ·{' '}
                          {order.ai_scan_result.confidence_score}% Verified
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onOpenReceipt(order, true)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold bg-slate-900 hover:bg-emerald-700 text-amber-300 rounded-xl transition-colors"
                        >
                          <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                          ✨ AI Auto-Verify Receipt
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => onOpenReceipt(order, false)}
                        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-white border border-slate-200 hover:bg-slate-100 text-slate-800 rounded-xl"
                      >
                        <Receipt className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                        View Receipt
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
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-xl"
                    >
                      <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                      Ping Buyer on WhatsApp
                    </a>

                    <div className="flex flex-wrap items-center gap-2">
                      {order.status === 'Pending Verification' && (
                        <>
                          <button
                            type="button"
                            onClick={() => onUpdateOrderStatus(order.id, 'Preparing Order')}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                            Verify &amp; Prep
                          </button>
                          <button
                            type="button"
                            onClick={() => onUpdateOrderStatus(order.id, 'Rejected')}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-xl"
                          >
                            <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                            Reject
                          </button>
                        </>
                      )}

                      {order.status === 'Preparing Order' && (
                        <button
                          type="button"
                          onClick={() => onUpdateOrderStatus(order.id, 'Ready for Pickup')}
                          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-slate-950 bg-amber-400 hover:bg-amber-300 rounded-xl"
                        >
                          <BellRing className="w-3.5 h-3.5" aria-hidden="true" />
                          Mark Ready for Pickup
                        </button>
                      )}

                      {order.status === 'Ready for Pickup' && (
                        <button
                          type="button"
                          onClick={() => onUpdateOrderStatus(order.id, 'Completed')}
                          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl"
                        >
                          <Handshake className="w-3.5 h-3.5" aria-hidden="true" />
                          Mark Handed Over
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
          storeOrders={storeOrders}
          prepCheckedIds={prepCheckedIds}
          onTogglePrepItem={onTogglePrepItem}
          onNotify={onNotify}
        />
      )}

      {/* TAB 3: DROP CATALOG */}
      {activeTab === 'products' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-extrabold text-slate-900">
                Drop Catalog &amp; Live Stock Control
              </h2>
              <p className="text-xs text-slate-500">
                Adjust stock mid-drop or add items in 1 click using Campus Drop Presets.
              </p>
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
              Add New Campus Drop
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {storeProducts.map((product) => (
              <div
                key={product.id}
                className="bg-white border border-slate-200 rounded-3xl overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <div className="h-44 bg-slate-100 relative">
                    <ProductImage
                      src={product.image_url}
                      alt={product.name}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute top-2.5 left-2.5 flex flex-wrap gap-1">
                      {product.tags.map((tag) => (
                        <span
                          key={tag}
                          className="px-2 py-0.5 rounded-full bg-white/95 text-[10px] font-bold text-slate-900"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="p-4 space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-display text-sm font-extrabold text-slate-900">
                        {product.name}
                      </h3>
                      <span className="font-mono text-sm font-bold text-emerald-700 shrink-0">
                        {formatRM(product.price)}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 line-clamp-2">{product.description}</p>
                  </div>
                </div>

                <div className="p-4 border-t border-slate-100 bg-slate-50/70 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-600">Batch Stock</span>
                    <div className="inline-flex items-center gap-1.5 bg-white border border-slate-200 rounded-xl p-1">
                      <button
                        type="button"
                        onClick={() => onChangeProductStock(product.id, -1, 'delta')}
                        className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-slate-100"
                        aria-label={`Decrease stock for ${product.name}`}
                      >
                        <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                      <span className="w-8 text-center font-mono text-xs font-extrabold tabular-nums">
                        {product.stock}
                      </span>
                      <button
                        type="button"
                        onClick={() => onChangeProductStock(product.id, 1, 'delta')}
                        className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-slate-100"
                        aria-label={`Increase stock for ${product.name}`}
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
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 rounded-xl"
                    >
                      <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteProduct(product.id)}
                      className="inline-flex items-center justify-center p-2 text-rose-600 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-xl"
                      aria-label={`Delete ${product.name}`}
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
          className="bg-white border border-slate-200 rounded-3xl p-6 space-y-5 max-w-3xl"
        >
          <div>
            <h2 className="font-display text-lg font-extrabold text-slate-900">
              Creator Shop &amp; DuitNow Settings
            </h2>
            <p className="text-xs text-slate-500">
              Update drop batches, pickup points, free delivery threshold, or bank details.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="set-name" className="block text-xs font-semibold text-slate-700 mb-1">
                Shop Name
              </label>
              <input
                id="set-name"
                type="text"
                value={settingsName}
                onChange={(e) => setSettingsName(e.target.value)}
                className="w-full px-3.5 py-2 text-sm bg-white border border-slate-200 rounded-xl"
              />
            </div>

            <div>
              <label htmlFor="set-category" className="block text-xs font-semibold text-slate-700 mb-1">
                Category
              </label>
              <select
                id="set-category"
                value={settingsCategory}
                onChange={(e) => setSettingsCategory(e.target.value as StoreCategory)}
                className="w-full px-3.5 py-2 text-sm bg-white border border-slate-200 rounded-xl"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="set-tagline" className="block text-xs font-semibold text-slate-700 mb-1">
                Tagline
              </label>
              <input
                id="set-tagline"
                type="text"
                value={settingsTagline}
                onChange={(e) => setSettingsTagline(e.target.value)}
                className="w-full px-3.5 py-2 text-sm bg-white border border-slate-200 rounded-xl"
              />
            </div>

            <div>
              <label htmlFor="set-ig" className="block text-xs font-semibold text-slate-700 mb-1">
                Instagram Handle
              </label>
              <input
                id="set-ig"
                type="text"
                value={settingsIg}
                onChange={(e) => setSettingsIg(e.target.value)}
                className="w-full px-3.5 py-2 text-sm bg-white border border-slate-200 rounded-xl"
              />
            </div>
          </div>

          <div>
            <label htmlFor="set-announcement" className="block text-xs font-semibold text-slate-700 mb-1">
              Drop Announcement Banner
            </label>
            <input
              id="set-announcement"
              type="text"
              value={settingsAnnouncement}
              onChange={(e) => setSettingsAnnouncement(e.target.value)}
              className="w-full px-3.5 py-2 text-sm bg-white border border-slate-200 rounded-xl"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="set-pickups" className="block text-xs font-semibold text-slate-700 mb-1">
                Self-Pickup Locations (comma-separated)
              </label>
              <input
                id="set-pickups"
                type="text"
                value={settingsPickups}
                onChange={(e) => setSettingsPickups(e.target.value)}
                className="w-full px-3.5 py-2 text-xs bg-white border border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <label htmlFor="set-batches" className="block text-xs font-semibold text-slate-700 mb-1">
                Drop Batches (comma-separated)
              </label>
              <input
                id="set-batches"
                type="text"
                value={settingsBatches}
                onChange={(e) => setSettingsBatches(e.target.value)}
                className="w-full px-3.5 py-2 text-xs bg-white border border-slate-200 rounded-xl"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="set-fee" className="block text-xs font-semibold text-slate-700 mb-1">
                Dorm Delivery Fee (RM)
              </label>
              <input
                id="set-fee"
                type="number"
                step="0.50"
                min="0"
                value={settingsFee}
                onChange={(e) => setSettingsFee(e.target.value)}
                className="w-full px-3.5 py-2 text-sm font-mono bg-white border border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <label htmlFor="set-threshold" className="block text-xs font-semibold text-slate-700 mb-1">
                Free Delivery Above (RM)
              </label>
              <input
                id="set-threshold"
                type="number"
                step="1"
                min="0"
                value={settingsThreshold}
                onChange={(e) => setSettingsThreshold(e.target.value)}
                className="w-full px-3.5 py-2 text-sm font-mono bg-white border border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <label htmlFor="set-bank" className="block text-xs font-semibold text-slate-700 mb-1">
                Bank Details
              </label>
              <input
                id="set-bank"
                type="text"
                value={settingsBank}
                onChange={(e) => setSettingsBank(e.target.value)}
                className="w-full px-3.5 py-2 text-xs bg-white border border-slate-200 rounded-xl"
              />
            </div>
          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold rounded-xl"
            >
              Save Shop Settings
            </button>
          </div>
        </form>
      )}

      {/* Product Add/Edit Modal */}
      <ProductEditorModal
        isOpen={isProductModalOpen}
        editingProduct={editingProduct}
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
    </div>
  );
}
