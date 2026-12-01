import {
  CheckCircle2,
  ClipboardList,
  Edit3,
  Eye,
  MessageCircle,
  Package,
  PackageCheck,
  Plus,
  PlusCircle,
  QrCode,
  Settings,
  Trash2,
  Upload,
  XCircle,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import type { Order, OrderStatus, Product, Store, StoreCategory } from '../types/jomorder';
import {
  buildSellerOrderWhatsAppMessage,
  buildWhatsAppUrl,
  computeSellerMetrics,
  formatOrderTimestamp,
  formatRM,
} from '../utils/commerce';
import { ProductEditorModal } from './ProductEditorModal';
import { ProductImage } from './ProductImage';
import { ReceiptLightboxModal } from './ReceiptLightboxModal';

interface SellerDashboardViewProps {
  ownedStores: Store[];
  activeStore: Store | null;
  products: Product[];
  orders: Order[];
  onSelectStore: (storeId: number) => void;
  onOpenCreateStore: () => void;
  onToggleStoreOpen: (storeId: number) => void;
  onUpdateOrderStatus: (orderId: number, nextStatus: OrderStatus) => void;
  onAddProduct: (input: {
    store_id: number;
    name: string;
    description: string;
    price: number;
    stock: number;
    image_url: string;
  }) => void;
  onUpdateProduct: (productId: number, patch: Partial<Product>) => void;
  onChangeStock: (productId: number, value: number, mode: 'delta' | 'set') => void;
  onDeleteProduct: (productId: number) => void;
  onUpdateStoreSettings: (storeId: number, patch: Partial<Store>) => void;
}

const ORDER_FILTERS: Array<OrderStatus | 'All'> = [
  'All',
  'Pending Verification',
  'Confirmed & Preparing',
  'Ready / Completed',
  'Rejected',
];

const CATEGORIES: StoreCategory[] = [
  'Food & Homemade',
  'Preloved & Thrift',
  'Crafts & Merch',
  'Events & Services',
];

export function SellerDashboardView({
  ownedStores,
  activeStore,
  products,
  orders,
  onSelectStore,
  onOpenCreateStore,
  onToggleStoreOpen,
  onUpdateOrderStatus,
  onAddProduct,
  onUpdateProduct,
  onChangeStock,
  onDeleteProduct,
  onUpdateStoreSettings,
}: SellerDashboardViewProps) {
  const [activeTab, setActiveTab] = useState<'orders' | 'inventory' | 'settings'>('orders');
  const [orderStatusFilter, setOrderStatusFilter] = useState<OrderStatus | 'All'>('All');
  const [lightboxOrder, setLightboxOrder] = useState<Order | null>(null);
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  // Store Settings Form State
  const [settingsName, setSettingsName] = useState('');
  const [settingsCategory, setSettingsCategory] = useState<StoreCategory>('Food & Homemade');
  const [settingsAnnouncement, setSettingsAnnouncement] = useState('');
  const [settingsDeliveryFee, setSettingsDeliveryFee] = useState('0');
  const [settingsLocations, setSettingsLocations] = useState('');
  const [settingsQrUrl, setSettingsQrUrl] = useState('');

  useEffect(() => {
    if (!activeStore) return;
    setSettingsName(activeStore.store_name);
    setSettingsCategory(activeStore.category);
    setSettingsAnnouncement(activeStore.announcement);
    setSettingsDeliveryFee(activeStore.delivery_fee.toFixed(2));
    setSettingsLocations(activeStore.pickup_locations.join(', '));
    setSettingsQrUrl(activeStore.duitnow_qr_url);
  }, [activeStore]);

  const storeProducts = useMemo(
    () => (activeStore ? products.filter((p) => p.store_id === activeStore.id) : []),
    [products, activeStore]
  );

  const storeOrders = useMemo(
    () => (activeStore ? orders.filter((o) => o.store_id === activeStore.id) : []),
    [orders, activeStore]
  );

  const filteredOrders = useMemo(() => {
    if (orderStatusFilter === 'All') return storeOrders;
    return storeOrders.filter((o) => o.status === orderStatusFilter);
  }, [storeOrders, orderStatusFilter]);

  if (!activeStore) {
    return (
      <section className="max-w-4xl mx-auto px-4 sm:px-6 py-14 text-center">
        <div className="bg-white border border-slate-200 rounded-2xl p-10">
          <h1 className="font-display text-2xl font-bold text-slate-900">
            Launch Your JomOrder Shop
          </h1>
          <p className="text-sm text-slate-600 mt-2 max-w-md mx-auto">
            You do not have an active storefront yet. Set up your DuitNow QR and catalog in less than a minute.
          </p>
          <button
            type="button"
            onClick={onOpenCreateStore}
            className="mt-5 inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl transition-colors"
          >
            <PlusCircle className="w-4 h-4" aria-hidden="true" />
            Create Your Store
          </button>
        </div>
      </section>
    );
  }

  const metrics = computeSellerMetrics(activeStore.id, orders, products);

  const handleQrUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setSettingsQrUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSettingsSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const locations = settingsLocations
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    onUpdateStoreSettings(activeStore.id, {
      store_name: settingsName.trim() || activeStore.store_name,
      category: settingsCategory,
      announcement: settingsAnnouncement.trim(),
      delivery_fee: Math.max(0, Number.parseFloat(settingsDeliveryFee) || 0),
      pickup_locations: locations.length > 0 ? locations : activeStore.pickup_locations,
      duitnow_qr_url: settingsQrUrl || activeStore.duitnow_qr_url,
    });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 pb-16 space-y-6">
      {/* Seller Store Header & Multi-Store Switcher */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-slate-100">
          <div>
            <p className="text-xs font-semibold text-emerald-700">Seller Command Center</p>
            <div className="flex flex-wrap items-center gap-3 mt-1">
              <h1 className="font-display text-2xl font-extrabold text-slate-900">
                {activeStore.store_name}
              </h1>
              {ownedStores.length > 1 && (
                <div className="flex items-center gap-2">
                  <label htmlFor="seller-store-select" className="text-xs font-medium text-slate-500">
                    Switch Shop:
                  </label>
                  <select
                    id="seller-store-select"
                    aria-label="Switch active seller store"
                    value={activeStore.id}
                    onChange={(e) => onSelectStore(Number(e.target.value))}
                    className="px-3 py-1.5 text-xs font-semibold bg-slate-100 border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  >
                    {ownedStores.map((st) => (
                      <option key={st.id} value={st.id}>
                        {st.store_name}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Live Open/Closed Switch */}
            <button
              type="button"
              role="switch"
              aria-checked={activeStore.is_open}
              onClick={() => onToggleStoreOpen(activeStore.id)}
              className={`inline-flex items-center gap-2.5 px-4 py-2 rounded-xl border text-xs font-semibold transition-colors ${
                activeStore.is_open
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-slate-100 border-slate-200 text-slate-700'
              }`}
            >
              <span
                className={`w-8 h-4.5 rounded-full relative transition-colors ${
                  activeStore.is_open ? 'bg-emerald-600' : 'bg-slate-400'
                }`}
              >
                <span
                  className={`absolute top-0.5 w-3.5 h-3.5 rounded-full bg-white transition-transform ${
                    activeStore.is_open ? 'left-4' : 'left-0.5'
                  }`}
                />
              </span>
              {activeStore.is_open ? 'Store Open' : 'Store Closed'}
            </button>

            <button
              type="button"
              onClick={onOpenCreateStore}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl transition-colors"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              New Shop
            </button>
          </div>
        </div>

        {/* 3 KPIs + Store Status */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 pt-5">
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-100">
            <div className="text-xs font-medium text-slate-500">Total Revenue (RM)</div>
            <div className="text-2xl font-bold font-mono text-slate-900 tabular-nums mt-1">
              {formatRM(metrics.totalRevenue)}
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border border-slate-100">
            <div className="text-xs font-medium text-slate-500">Pending Verification</div>
            <div
              className={`text-2xl font-bold font-mono tabular-nums mt-1 ${
                metrics.pendingCount > 0 ? 'text-rose-600' : 'text-slate-900'
              }`}
            >
              {metrics.pendingCount}
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border border-slate-100">
            <div className="text-xs font-medium text-slate-500">Total Products</div>
            <div className="text-2xl font-bold font-mono text-slate-900 tabular-nums mt-1">
              {metrics.totalProducts}
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border border-slate-100">
            <div className="text-xs font-medium text-slate-500">Delivery Fee</div>
            <div className="text-2xl font-bold font-mono text-slate-900 tabular-nums mt-1">
              {formatRM(activeStore.delivery_fee)}
            </div>
          </div>
        </div>
      </div>

      {/* 3 Sub-Tabs */}
      <div
        className="flex items-center gap-2 overflow-x-auto p-1.5 bg-white border border-slate-200 rounded-xl"
        role="tablist"
        aria-label="Seller Dashboard Sections"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'orders'}
          onClick={() => setActiveTab('orders')}
          className={`flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
            activeTab === 'orders'
              ? 'bg-emerald-600 text-white'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <ClipboardList className="w-4 h-4" aria-hidden="true" />
          Orders & Receipt Verification
          {metrics.pendingCount > 0 && (
            <span
              className={`px-1.5 py-0.5 text-[11px] font-mono rounded-md tabular-nums ${
                activeTab === 'orders'
                  ? 'bg-white text-emerald-800'
                  : 'bg-rose-600 text-white'
              }`}
            >
              {metrics.pendingCount}
            </span>
          )}
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'inventory'}
          onClick={() => setActiveTab('inventory')}
          className={`flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
            activeTab === 'inventory'
              ? 'bg-emerald-600 text-white'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <Package className="w-4 h-4" aria-hidden="true" />
          Inventory & Products Manager
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'settings'}
          onClick={() => setActiveTab('settings')}
          className={`flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
            activeTab === 'settings'
              ? 'bg-emerald-600 text-white'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <Settings className="w-4 h-4" aria-hidden="true" />
          Store Settings & DuitNow QR
        </button>
      </div>

      {/* TAB A: Orders & Receipt Verification */}
      {activeTab === 'orders' && (
        <div className="space-y-5">
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {ORDER_FILTERS.map((status) => {
              const count =
                status === 'All'
                  ? storeOrders.length
                  : storeOrders.filter((o) => o.status === status).length;
              const isSelected = orderStatusFilter === status;

              return (
                <button
                  key={status}
                  type="button"
                  onClick={() => setOrderStatusFilter(status)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                    isSelected
                      ? 'bg-slate-900 text-white'
                      : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <span>{status}</span>
                  <span
                    className={`px-1.5 py-0.5 text-[11px] font-mono rounded-md tabular-nums ${
                      status === 'Pending Verification' && count > 0
                        ? 'bg-rose-600 text-white'
                        : isSelected
                          ? 'bg-slate-700 text-white'
                          : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          {filteredOrders.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center">
              <p className="text-sm font-medium text-slate-700">
                No orders matching "{orderStatusFilter}".
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredOrders.map((order) => {
                const whatsappHref = buildWhatsAppUrl(
                  order.buyer_phone,
                  buildSellerOrderWhatsAppMessage(order)
                );

                const statusBadgeTone =
                  order.status === 'Pending Verification'
                    ? 'bg-amber-50 text-amber-800 border-amber-200'
                    : order.status === 'Confirmed & Preparing'
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                      : order.status === 'Ready / Completed'
                        ? 'bg-slate-100 text-slate-800 border-slate-200'
                        : 'bg-rose-50 text-rose-800 border-rose-200';

                return (
                  <article
                    key={order.id}
                    className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-slate-100">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="font-mono font-bold text-slate-900">
                            Order #{order.id}
                          </span>
                          <span className="text-slate-300" aria-hidden="true">
                            ·
                          </span>
                          <span className="text-slate-500">
                            {formatOrderTimestamp(order.created_at)}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-md border text-[11px] font-semibold ${statusBadgeTone}`}
                          >
                            {order.status}
                          </span>
                        </div>
                        <div className="text-base font-bold text-slate-900">
                          {order.buyer_name}{' '}
                          <span className="text-xs font-mono font-normal text-slate-500">
                            ({order.buyer_phone})
                          </span>
                        </div>
                        <div className="text-xs text-slate-600">
                          <span className="font-semibold text-slate-800">
                            {order.pickup_method}:
                          </span>{' '}
                          {order.pickup_detail}
                        </div>
                      </div>

                      <div className="text-right">
                        <div className="text-xs text-slate-500">Total Paid</div>
                        <div className="text-xl font-bold font-mono text-emerald-700 tabular-nums">
                          {formatRM(order.total_price)}
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                      {/* Itemized List */}
                      <div className="lg:col-span-6 space-y-1.5 text-xs">
                        <div className="font-semibold text-slate-700 mb-1.5">Order Items</div>
                        {order.items.map((item) => (
                          <div
                            key={item.product_id}
                            className="flex items-center justify-between py-1 border-b border-slate-50"
                          >
                            <span className="text-slate-700">
                              <span className="font-mono font-bold text-slate-900">
                                {item.qty}x
                              </span>{' '}
                              {item.name}
                            </span>
                            <span className="font-mono text-slate-900 tabular-nums">
                              {formatRM(item.price * item.qty)}
                            </span>
                          </div>
                        ))}
                        {order.delivery_fee > 0 && (
                          <div className="flex items-center justify-between py-1 text-slate-500">
                            <span>Delivery Fee</span>
                            <span className="font-mono tabular-nums">
                              {formatRM(order.delivery_fee)}
                            </span>
                          </div>
                        )}
                      </div>

                      {/* Receipt Preview Inspector */}
                      <div className="lg:col-span-6 flex flex-col sm:flex-row items-start sm:items-center gap-4 bg-slate-50 border border-slate-200 rounded-xl p-3.5">
                        <button
                          type="button"
                          onClick={() => setLightboxOrder(order)}
                          className="relative group shrink-0 rounded-lg overflow-hidden border border-slate-200 bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
                          aria-label={`Inspect payment receipt for Order #${order.id}`}
                        >
                          <img
                            src={order.payment_proof_url}
                            alt={`DuitNow receipt for Order #${order.id}`}
                            className="w-20 h-24 object-contain"
                          />
                          <span className="absolute inset-0 bg-slate-950/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white">
                            <Eye className="w-5 h-5" />
                          </span>
                        </button>

                        <div className="space-y-2 flex-1">
                          <div className="text-xs font-semibold text-slate-900">
                            DuitNow Payment Proof
                          </div>
                          <p className="text-[11px] text-slate-500">
                            Click the receipt thumbnail to open full-screen verification view.
                          </p>
                          <button
                            type="button"
                            onClick={() => setLightboxOrder(order)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-rose-700 bg-white border border-rose-200 hover:bg-rose-50 rounded-lg transition-colors"
                          >
                            <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                            Inspect Receipt
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* 1-Click Seller Actions */}
                    <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center gap-2.5">
                      {order.status === 'Pending Verification' && (
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateOrderStatus(order.id, 'Confirmed & Preparing')
                          }
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                          Verify Receipt & Confirm Order
                        </button>
                      )}

                      {(order.status === 'Pending Verification' ||
                        order.status === 'Confirmed & Preparing') && (
                        <button
                          type="button"
                          onClick={() => onUpdateOrderStatus(order.id, 'Ready / Completed')}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 rounded-lg transition-colors"
                        >
                          <PackageCheck className="w-3.5 h-3.5" aria-hidden="true" />
                          Mark as Ready / Completed
                        </button>
                      )}

                      {order.status !== 'Rejected' && order.status !== 'Ready / Completed' && (
                        <button
                          type="button"
                          onClick={() => onUpdateOrderStatus(order.id, 'Rejected')}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 hover:bg-rose-100 rounded-lg transition-colors"
                        >
                          <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                          Reject Order & Restore Stock
                        </button>
                      )}

                      <a
                        href={whatsappHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors ml-auto"
                      >
                        <MessageCircle className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                        WhatsApp Buyer
                      </a>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB B: Inventory & Products Manager */}
      {activeTab === 'inventory' && (
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Product Inventory ({storeProducts.length})
              </h2>
              <p className="text-xs text-slate-500">
                Adjust stock in real time or add new items to {activeStore.store_name}.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setEditingProduct(null);
                setProductModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl transition-colors"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              + Add New Product
            </button>
          </div>

          {storeProducts.length === 0 ? (
            <div className="p-10 text-center">
              <p className="text-sm text-slate-600">No products in this shop yet.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                    <th className="py-3 px-5">Product</th>
                    <th className="py-3 px-4">Price</th>
                    <th className="py-3 px-4">Current Stock</th>
                    <th className="py-3 px-4">Quick-Action Stock</th>
                    <th className="py-3 px-5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {storeProducts.map((product) => (
                    <tr key={product.id} className="hover:bg-slate-50/70">
                      <td className="py-3.5 px-5">
                        <div className="flex items-center gap-3">
                          <div className="w-12 h-12 rounded-lg overflow-hidden bg-slate-100 border border-slate-200 shrink-0">
                            <ProductImage
                              src={product.image_url}
                              alt={product.name}
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <div>
                            <div className="font-semibold text-slate-900 text-sm">
                              {product.name}
                            </div>
                            <div className="text-xs text-slate-500 line-clamp-1 max-w-xs">
                              {product.description}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-4 font-mono font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                        {formatRM(product.price)}
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span
                          className={`font-mono font-bold text-sm tabular-nums ${
                            product.stock === 0
                              ? 'text-rose-700'
                              : product.stock <= 3
                                ? 'text-amber-700'
                                : 'text-emerald-700'
                          }`}
                        >
                          {product.stock === 0 ? 'Sold Out (0)' : `${product.stock} left`}
                        </span>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onChangeStock(product.id, -1, 'delta')}
                            disabled={product.stock <= 0}
                            className="px-2.5 py-1 text-xs font-mono font-semibold bg-slate-100 hover:bg-slate-200 disabled:opacity-40 rounded-md text-slate-800"
                            aria-label={`Decrease stock of ${product.name} by 1`}
                          >
                            -1
                          </button>
                          <button
                            type="button"
                            onClick={() => onChangeStock(product.id, 1, 'delta')}
                            className="px-2.5 py-1 text-xs font-mono font-semibold bg-slate-100 hover:bg-slate-200 rounded-md text-slate-800"
                            aria-label={`Increase stock of ${product.name} by 1`}
                          >
                            +1
                          </button>
                          <button
                            type="button"
                            onClick={() => onChangeStock(product.id, 10, 'delta')}
                            className="px-2.5 py-1 text-xs font-semibold bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 rounded-md whitespace-nowrap"
                          >
                            +10 Restock
                          </button>
                          <button
                            type="button"
                            onClick={() => onChangeStock(product.id, 0, 'set')}
                            className="px-2.5 py-1 text-xs font-semibold bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-md whitespace-nowrap"
                          >
                            Set Sold Out (0)
                          </button>
                        </div>
                      </td>

                      <td className="py-3.5 px-5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingProduct(product);
                              setProductModalOpen(true);
                            }}
                            className="p-2 text-slate-600 hover:text-emerald-700 hover:bg-emerald-50 rounded-lg transition-colors"
                            aria-label={`Edit ${product.name}`}
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteProduct(product.id)}
                            className="p-2 text-slate-500 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition-colors"
                            aria-label={`Delete ${product.name}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB C: Store Settings & DuitNow QR */}
      {activeTab === 'settings' && (
        <form
          onSubmit={handleSettingsSubmit}
          className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5 max-w-3xl"
        >
          <div>
            <h2 className="text-base font-bold text-slate-900">Store Settings & DuitNow QR</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Changes appear immediately on your live buyer storefront.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="settings-store-name" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Store Name
              </label>
              <input
                id="settings-store-name"
                type="text"
                value={settingsName}
                onChange={(e) => setSettingsName(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>

            <div>
              <label htmlFor="settings-category" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Category
              </label>
              <select
                id="settings-category"
                value={settingsCategory}
                onChange={(e) => setSettingsCategory(e.target.value as StoreCategory)}
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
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
              <label htmlFor="settings-fee" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Delivery Fee (RM)
              </label>
              <input
                id="settings-fee"
                type="number"
                min="0"
                step="0.50"
                value={settingsDeliveryFee}
                onChange={(e) => setSettingsDeliveryFee(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm font-mono bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>

            <div>
              <label htmlFor="settings-locations" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Pickup Locations (comma-separated)
              </label>
              <input
                id="settings-locations"
                type="text"
                value={settingsLocations}
                onChange={(e) => setSettingsLocations(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>
          </div>

          <div>
            <label htmlFor="settings-announcement" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Store Announcement
            </label>
            <textarea
              id="settings-announcement"
              rows={3}
              value={settingsAnnouncement}
              onChange={(e) => setSettingsAnnouncement(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>

          <div className="p-4 rounded-xl border border-rose-200 bg-rose-50/50 flex flex-col sm:flex-row items-center gap-5">
            <img
              src={settingsQrUrl}
              alt={`DuitNow QR for ${activeStore.store_name}`}
              className="w-32 h-36 object-contain rounded-lg bg-white border border-rose-200 p-1 shrink-0"
            />
            <div className="space-y-2 text-center sm:text-left">
              <div className="flex items-center justify-center sm:justify-start gap-2 text-sm font-bold text-rose-800">
                <QrCode className="w-4 h-4" aria-hidden="true" />
                Store DuitNow QR Code
              </div>
              <p className="text-xs text-slate-600">
                Buyers will see this QR code at Step 2 of checkout. Upload a new PNG/JPG screenshot to replace it.
              </p>
              <label className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-rose-700 bg-white border border-rose-300 hover:bg-rose-50 rounded-lg cursor-pointer transition-colors">
                <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                Upload New DuitNow QR
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleQrUpload}
                  className="sr-only"
                />
              </label>
            </div>
          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              className="px-5 py-2.5 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl transition-colors"
            >
              Save Store Settings
            </button>
          </div>
        </form>
      )}

      {/* Modals */}
      <ReceiptLightboxModal
        isOpen={lightboxOrder !== null}
        onClose={() => setLightboxOrder(null)}
        imageUrl={lightboxOrder?.payment_proof_url ?? ''}
        orderId={lightboxOrder?.id}
        buyerName={lightboxOrder?.buyer_name}
        totalPrice={lightboxOrder?.total_price}
      />

      <ProductEditorModal
        isOpen={productModalOpen}
        editingProduct={editingProduct}
        storeId={activeStore.id}
        onClose={() => setProductModalOpen(false)}
        onSaveNew={onAddProduct}
        onSaveEdit={onUpdateProduct}
      />
    </div>
  );
}
