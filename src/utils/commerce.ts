import { getTranslation, translateWeekday } from '../data/i18n';
import type {
  AchievementBadge,
  AIReceiptScanResult,
  CampusLeaderboardEntry,
  CartMap,
  CartNotesMap,
  CompletedBy,
  CustomUniversity,
  DailyBreakdownOrderEntry,
  DailyOperatingHours,
  DailySalePoint,
  DailySalesBreakdown,
  DayOfWeek,
  Language,
  Order,
  OrderItem,
  OrderStatus,
  PaymentMethod,
  Product,
  Store,
  UniversitySector,
  UserProfile,
  VendorType,
  WeeklySchedule,
} from '../types/jomorder';

export function formatRM(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return `RM ${safe.toFixed(2)}`;
}

export function isMalaysianStudentEmail(email: string): boolean {
  const normalized = email.trim().toLowerCase();
  return (
    normalized.endsWith('.edu.my') ||
    normalized.endsWith('@1utar.my') ||
    normalized.endsWith('.um.edu.my') ||
    normalized.endsWith('.utm.my') ||
    normalized.endsWith('@utm.my')
  );
}

export function slugifyStoreName(name: string): string {
  return (
    name
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'jomorder-drop'
  );
}

export function normalizeMalaysianPhone(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('0')) {
    return `6${digits}`;
  }
  return digits;
}

export function buildWhatsAppUrl(phone: string, message: string): string {
  const cleanPhone = normalizeMalaysianPhone(phone);
  return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`;
}

export function buildSellerOrderWhatsAppMessage(order: Order): string {
  const itemSummary = order.items.map((item) => `${item.qty}x ${item.name}`).join(', ');
  return `Hi ${order.buyer_name}! This is ${order.store_name} on JomOrder Pro. Order #${order.id} (Queue #${order.queue_number} · ${itemSummary} · ${formatRM(order.total_price)}) at ${order.pickup_spot} is now "${order.status}".`;
}

export function buildBuyerOrderWhatsAppMessage(order: Order): string {
  const itemSummary = order.items.map((item) => `${item.qty}x ${item.name}`).join(', ');
  return `Hi ${order.store_name}! Following up on my self-pickup Order #${order.id} (Queue #${order.queue_number} · ${itemSummary} · ${formatRM(order.total_price)}) at ${order.pickup_spot}. Thank you!`;
}

export function extractBankAccountNumber(bankDetails: string): string {
  const match = bankDetails.match(/\d[\d-]{6,}\d/);
  return match ? match[0].replace(/-/g, '') : bankDetails;
}

export interface CartSummary {
  items: OrderItem[];
  subtotal: number;
  total_price: number;
  total_items: number;
  order_prep_minutes: number;
}

export function computeCartSummary(
  storeProducts: Product[],
  cart: CartMap,
  cartNotes: CartNotesMap = {},
  basePrepTimeMinutes = 8
): CartSummary {
  const items: OrderItem[] = [];
  let subtotal = 0;
  let total_items = 0;
  let itemPrepSum = 0;

  for (const product of storeProducts) {
    const rawQty = cart[product.id] ?? 0;
    const qty = Math.max(0, Math.min(rawQty, product.stock));
    if (qty > 0) {
      const custom_note = cartNotes[product.id]?.trim();
      items.push({
        product_id: product.id,
        name: product.name,
        qty,
        price: product.price,
        ...(custom_note ? { custom_note } : {}),
      });
      subtotal += product.price * qty;
      total_items += qty;
      itemPrepSum += (product.prep_time_minutes || 2) * qty;
    }
  }

  const roundedSubtotal = Math.round(subtotal * 100) / 100;
  const order_prep_minutes =
    items.length > 0 ? Math.max(basePrepTimeMinutes, itemPrepSum) : basePrepTimeMinutes;

  return {
    items,
    subtotal: roundedSubtotal,
    total_price: roundedSubtotal,
    total_items,
    order_prep_minutes,
  };
}

export interface QueueEtaResult {
  queueNumber: number;
  activeQueueCount: number;
  remainingQueueMinutes: number;
  thisOrderPrepMinutes: number;
  totalWaitMinutes: number;
  readyAtFormatted: string;
  estimatedPickupString: string;
}

export function computeDynamicQueueEta(params: {
  store: Store;
  orders: Order[];
  products: Product[];
  cartItems: OrderItem[];
  nowDate?: Date;
}): QueueEtaResult {
  const { store, orders, products, cartItems, nowDate = new Date() } = params;
  const productMap = new Map(products.map((p) => [p.id, p]));

  const activeQueueOrders = orders.filter(
    (o) =>
      o.store_id === store.id &&
      (o.status === 'Pending Verification' || o.status === 'Preparing')
  );

  // Sum remaining prep minutes for unfinished orders currently in queue
  const remainingQueueMinutes = activeQueueOrders.reduce((sum, order) => {
    const orderPrep = order.items.reduce((itemSum, item) => {
      const prod = productMap.get(item.product_id);
      return itemSum + (prod?.prep_time_minutes ?? 3) * item.qty;
    }, 0);
    const effective = Math.max(store.base_prep_time_minutes, orderPrep);
    // Preparing orders are roughly halfway done; pending verification has full base prep
    return sum + (order.status === 'Preparing' ? Math.ceil(effective * 0.6) : effective);
  }, 0);

  const thisOrderPrepRaw = cartItems.reduce((sum, item) => {
    const prod = productMap.get(item.product_id);
    return sum + (prod?.prep_time_minutes ?? 3) * item.qty;
  }, 0);

  const thisOrderPrepMinutes =
    cartItems.length > 0
      ? Math.max(store.base_prep_time_minutes, thisOrderPrepRaw)
      : store.base_prep_time_minutes;

  const totalWaitMinutes = remainingQueueMinutes + thisOrderPrepMinutes;
  const readyDate = new Date(nowDate.getTime() + totalWaitMinutes * 60_000);
  const readyAtFormatted = readyDate.toLocaleTimeString('en-MY', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });

  const queueNumber = activeQueueOrders.length + 1;

  return {
    queueNumber,
    activeQueueCount: activeQueueOrders.length,
    remainingQueueMinutes,
    thisOrderPrepMinutes,
    totalWaitMinutes,
    readyAtFormatted,
    estimatedPickupString: `${readyAtFormatted} (in ${totalWaitMinutes} mins)`,
  };
}

export interface PlaceOrderInput {
  store: Store;
  buyerId: string;
  buyerName: string;
  buyerPhone: string;
  pickupSpot: string;
  items: OrderItem[];
  paymentProofUrl: string;
  paymentMethod?: PaymentMethod;
  paymentRef?: string;
  paymentSummary?: string;
  orders: Order[];
  products: Product[];
  nowIso?: string;
}

export interface PlaceOrderResult {
  newOrder: Order;
  orders: Order[];
  products: Product[];
}

export function placeOrderTransition(input: PlaceOrderInput): PlaceOrderResult {
  const {
    store,
    buyerId,
    buyerName,
    buyerPhone,
    pickupSpot,
    items,
    paymentProofUrl,
    paymentMethod,
    paymentRef,
    paymentSummary,
    orders,
    products,
    nowIso,
  } = input;

  if (items.length === 0) {
    throw new Error('Cannot place an order with an empty pickup bag.');
  }

  const productMap = new Map<number, Product>(products.map((p) => [p.id, p]));

  for (const item of items) {
    const product = productMap.get(item.product_id);
    if (!product) {
      throw new Error(`Product "${item.name}" is no longer available.`);
    }
    if (item.qty <= 0 || item.qty > product.stock) {
      throw new Error(`Insufficient stock for "${product.name}". Only ${product.stock} left.`);
    }
  }

  const total_price = Math.round(items.reduce((sum, i) => sum + i.price * i.qty, 0) * 100) / 100;
  const nextId = orders.reduce((maxId, o) => Math.max(maxId, o.id), 103) + 1;

  const eta = computeDynamicQueueEta({
    store,
    orders,
    products,
    cartItems: items,
    nowDate: nowIso ? new Date(nowIso) : new Date(),
  });

  const newOrder: Order = {
    id: nextId,
    store_id: store.id,
    store_name: store.store_name,
    buyer_id: buyerId,
    buyer_name: buyerName.trim(),
    buyer_phone: normalizeMalaysianPhone(buyerPhone),
    pickup_spot: pickupSpot.trim() || store.pickup_locations[0] || 'Campus Pickup Booth',
    queue_number: eta.queueNumber,
    estimated_pickup_time: eta.estimatedPickupString,
    initial_estimated_pickup_time: eta.estimatedPickupString,
    items: items.map((i) => ({ ...i })),
    total_price,
    payment_proof_url: paymentProofUrl,
    ...(paymentMethod ? { payment_method: paymentMethod } : {}),
    ...(paymentRef ? { payment_ref: paymentRef } : {}),
    ...(paymentSummary ? { payment_summary: paymentSummary } : {}),
    status: 'Pending Verification',
    completed_by: null,
    created_at: nowIso ?? new Date().toISOString(),
  };

  const qtyByProductId = new Map<number, number>(items.map((i) => [i.product_id, i.qty]));

  const updatedProducts = products.map((product) => {
    const orderedQty = qtyByProductId.get(product.id);
    if (!orderedQty) return product;
    const nextStock = Math.max(0, product.stock - orderedQty);
    return {
      ...product,
      stock: nextStock,
      is_available: nextStock > 0,
    };
  });

  return {
    newOrder,
    orders: [newOrder, ...orders],
    products: updatedProducts,
  };
}

export function getPreviousOrderStatus(
  order: Pick<Order, 'status' | 'previous_status'>
): OrderStatus | null {
  switch (order.status) {
    case 'Pending Verification':
      return null;
    case 'Preparing':
      return 'Pending Verification';
    case 'Ready for Pickup':
      return 'Preparing';
    case 'Completed':
      return 'Ready for Pickup';
    case 'Rejected':
      return order.previous_status ?? 'Pending Verification';
  }
}

export function updateOrderStatusTransition(params: {
  orderId: number;
  nextStatus: OrderStatus;
  completedBy?: CompletedBy;
  orders: Order[];
  products: Product[];
}): { orders: Order[]; products: Product[]; updatedOrder: Order | null } {
  const { orderId, nextStatus, completedBy, orders, products } = params;
  const targetOrder = orders.find((o) => o.id === orderId);
  if (!targetOrder) {
    return { orders, products, updatedOrder: null };
  }

  const shouldRestoreStock =
    nextStatus === 'Rejected' && targetOrder.status !== 'Rejected';
  const shouldDeductStock =
    targetOrder.status === 'Rejected' && nextStatus !== 'Rejected';

  let updatedProducts = products;
  if (shouldRestoreStock || shouldDeductStock) {
    const qtyMap = new Map<number, number>();
    for (const item of targetOrder.items) {
      qtyMap.set(item.product_id, (qtyMap.get(item.product_id) ?? 0) + item.qty);
    }

    updatedProducts = products.map((product) => {
      const qtyDelta = qtyMap.get(product.id);
      if (!qtyDelta) return product;
      const nextStock = shouldRestoreStock
        ? product.stock + qtyDelta
        : Math.max(0, product.stock - qtyDelta);
      return {
        ...product,
        stock: nextStock,
        is_available: nextStock > 0,
      };
    });
  }

  const nextCompletedBy: CompletedBy =
    nextStatus === 'Completed'
      ? completedBy ?? targetOrder.completed_by ?? 'seller'
      : null;

  const knownInitialEta =
    targetOrder.initial_estimated_pickup_time ??
    (targetOrder.estimated_pickup_time !== 'Ready Now' &&
    targetOrder.estimated_pickup_time !== 'Collected'
      ? targetOrder.estimated_pickup_time
      : undefined);

  const nextEstimatedPickupTime =
    nextStatus === 'Ready for Pickup'
      ? 'Ready Now'
      : nextStatus === 'Completed'
        ? 'Collected'
        : knownInitialEta ?? 'In 8 mins';

  const updatedOrder: Order = {
    ...targetOrder,
    status: nextStatus,
    previous_status:
      nextStatus === 'Rejected' && targetOrder.status !== 'Rejected'
        ? targetOrder.status
        : undefined,
    initial_estimated_pickup_time: knownInitialEta,
    completed_by: nextCompletedBy,
    estimated_pickup_time: nextEstimatedPickupTime,
  };
  const updatedOrders = orders.map((o) => (o.id === orderId ? updatedOrder : o));

  return {
    orders: updatedOrders,
    products: updatedProducts,
    updatedOrder,
  };
}

export function adjustProductStock(
  products: Product[],
  productId: number,
  value: number,
  mode: 'delta' | 'set'
): Product[] {
  return products.map((product) => {
    if (product.id !== productId) return product;
    const nextStock =
      mode === 'set'
        ? Math.max(0, Math.floor(value))
        : Math.max(0, product.stock + Math.floor(value));
    return {
      ...product,
      stock: nextStock,
      is_available: nextStock > 0,
    };
  });
}

export function filterStores(
  stores: Store[],
  products: Product[],
  query: string,
  campus: string | 'All' = 'All',
  vendorType: VendorType | 'All' = 'All'
): Store[] {
  const trimmed = query.trim().toLowerCase();

  return stores.filter((store) => {
    if (campus !== 'All' && store.campus !== campus) {
      return false;
    }
    if (vendorType !== 'All' && store.vendor_type !== vendorType) {
      return false;
    }

    if (!trimmed) {
      return true;
    }

    const storeMatches =
      store.store_name.toLowerCase().includes(trimmed) ||
      store.seller_name.toLowerCase().includes(trimmed) ||
      store.campus.toLowerCase().includes(trimmed) ||
      store.tagline.toLowerCase().includes(trimmed) ||
      store.announcement.toLowerCase().includes(trimmed);

    if (storeMatches) return true;

    const storeProducts = products.filter((p) => p.store_id === store.id);
    return storeProducts.some(
      (p) =>
        p.name.toLowerCase().includes(trimmed) ||
        p.description.toLowerCase().includes(trimmed)
    );
  });
}

export function filterSellerOrders(
  storeOrders: Order[],
  statusFilter: OrderStatus | 'All',
  searchQuery: string
): Order[] {
  const query = searchQuery.trim().toLowerCase().replace(/^#/, '');

  return storeOrders.filter((order) => {
    if (statusFilter !== 'All' && order.status !== statusFilter) {
      return false;
    }
    if (!query) return true;

    return (
      String(order.id).includes(query) ||
      order.buyer_name.toLowerCase().includes(query) ||
      order.buyer_phone.toLowerCase().includes(query)
    );
  });
}

export function computeSellerMetrics(storeId: number, orders: Order[], products: Product[]) {
  const storeOrders = orders.filter((o) => o.store_id === storeId);
  const storeProducts = products.filter((p) => p.store_id === storeId);

  const revenue = storeOrders
    .filter((o) => o.status !== 'Rejected')
    .reduce((sum, o) => sum + o.total_price, 0);

  const pendingCount = storeOrders.filter((o) => o.status === 'Pending Verification').length;

  return {
    totalRevenue: Math.round(revenue * 100) / 100,
    pendingCount,
    totalProducts: storeProducts.length,
    totalOrders: storeOrders.length,
  };
}

export function aggregateWeeklySales(stores: Store[], campusFilter: string | 'All' = 'All'): DailySalePoint[] {
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const totals = new Map<string, number>(days.map((d) => [d, 0]));

  const relevantStores =
    campusFilter === 'All' ? stores : stores.filter((s) => s.campus === campusFilter);

  for (const store of relevantStores) {
    for (const point of store.weekly_sales ?? []) {
      totals.set(point.day, (totals.get(point.day) ?? 0) + point.amount_rm);
    }
  }

  return days.map((day) => ({
    day,
    amount_rm: totals.get(day) ?? 0,
  }));
}

export interface PrepItemAggregation {
  product_id: number;
  name: string;
  total_qty: number;
  order_count: number;
  notes: string[];
}

export function computePrepSheet(orders: Order[], storeId: number): PrepItemAggregation[] {
  const activeOrders = orders.filter(
    (o) =>
      o.store_id === storeId &&
      (o.status === 'Pending Verification' ||
        o.status === 'Preparing' ||
        o.status === 'Ready for Pickup')
  );

  const map = new Map<
    number,
    { product_id: number; name: string; total_qty: number; orderIds: Set<number>; notes: string[] }
  >();

  for (const order of activeOrders) {
    for (const item of order.items) {
      const existing = map.get(item.product_id);
      if (existing) {
        existing.total_qty += item.qty;
        existing.orderIds.add(order.id);
        if (item.custom_note) {
          existing.notes.push(`#${order.id}: ${item.custom_note}`);
        }
      } else {
        map.set(item.product_id, {
          product_id: item.product_id,
          name: item.name,
          total_qty: item.qty,
          orderIds: new Set([order.id]),
          notes: item.custom_note ? [`#${order.id}: ${item.custom_note}`] : [],
        });
      }
    }
  }

  return Array.from(map.values())
    .map((entry) => ({
      product_id: entry.product_id,
      name: entry.name,
      total_qty: entry.total_qty,
      order_count: entry.orderIds.size,
      notes: entry.notes,
    }))
    .sort((a, b) => b.total_qty - a.total_qty);
}

export function buildWhatsAppBroadcastText(store: Store, storeOrders: Order[]): string {
  const activeOrders = storeOrders.filter((o) => o.status !== 'Rejected');
  const shareUrl = `https://jomorder.pro/s/${store.slug}`;

  if (activeOrders.length === 0) {
    return `🔥 *${store.store_name} (${store.campus})* 🔥\nSelf-Pickup Open Now! Zero delivery markup.\n📍 Pickup Spots: ${store.pickup_locations.join(', ')}\n⚡ Order here: ${shareUrl}`;
  }

  const lines = activeOrders.map((order, idx) => {
    const itemsText = order.items
      .map((i) => `${i.qty}x ${i.name.split('(')[0].trim()}`)
      .join(', ');
    const statusBadge =
      order.status === 'Pending Verification'
        ? '[VERIFYING]'
        : order.status === 'Ready for Pickup'
          ? '[READY AT PICKUP]'
          : order.status === 'Completed'
            ? '[COLLECTED]'
            : `[QUEUE #${order.queue_number}]`;
    return `${idx + 1}. ${order.buyer_name} (Order #${order.id}) - ${itemsText} ${statusBadge} - ${order.pickup_spot}`;
  });

  return [
    `🔥 *${store.store_name} — Live Self-Pickup Queue* 🔥`,
    ...lines,
    '---',
    `⚡ Skip WhatsApp DMs & order via DuitNow QR: ${shareUrl}`,
  ].join('\n');
}

export function buildTelegramChannelText(store: Store, storeProducts: Product[]): string {
  const shareUrl = `https://jomorder.pro/s/${store.slug}`;
  const productLines = storeProducts
    .filter((p) => p.stock > 0)
    .slice(0, 4)
    .map((p) => `• ${p.name} — ${formatRM(p.price)} (${p.stock} left)`);

  return [
    `📢 [${store.campus}] ${store.store_name}`,
    `${store.tagline}`,
    ``,
    ...productLines,
    ``,
    `📍 Self-Pickup: ${store.pickup_locations.join(' / ')}`,
    `⏱ Est. Prep: ~${store.base_prep_time_minutes} mins`,
    `👉 Order & get your Order # pass: ${shareUrl}`,
  ].join('\n');
}

export function generateAiReceiptReport(order: Order): AIReceiptScanResult {
  const randomDigits = String(Math.floor(100000 + Math.random() * 899999));
  return {
    detected_amount: order.total_price,
    is_amount_match: true,
    reference_no: `DN-${randomDigits}`,
    payment_channel: 'DuitNow QR',
    confidence_score: 99.2,
  };
}

function escapeCsvCell(value: string | number): string {
  const str = String(value);
  if (/[",\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function generateOrdersCsv(orders: Order[]): string {
  const headers = [
    'Order ID',
    'Queue #',
    'Estimated Pickup',
    'Buyer Name',
    'Buyer Phone',
    'Pickup Spot',
    'Items',
    'Total (RM)',
    'Status',
    'Completed By',
    'Created At',
  ];

  const rows = orders.map((order) => {
    const itemsSummary = order.items
      .map((i) => `${i.qty}x ${i.name}${i.custom_note ? ` (${i.custom_note})` : ''}`)
      .join('; ');
    return [
      `#${order.id}`,
      order.queue_number,
      order.estimated_pickup_time,
      order.buyer_name,
      order.buyer_phone,
      order.pickup_spot,
      itemsSummary,
      order.total_price.toFixed(2),
      order.status,
      order.completed_by ?? '-',
      order.created_at,
    ]
      .map(escapeCsvCell)
      .join(',');
  });

  return [headers.map(escapeCsvCell).join(','), ...rows].join('\n');
}

export function lookupOrdersByOrderOrPhone(allOrders: Order[], query: string): Order[] {
  const cleaned = query.trim().toLowerCase().replace(/^#/, '');
  if (!cleaned) return [];
  const digitsOnly = cleaned.replace(/\D/g, '');
  return allOrders.filter((order) => {
    if (String(order.id) === cleaned) return true;
    if (digitsOnly.length >= 2 && String(order.id).includes(digitsOnly)) return true;
    if (digitsOnly.length >= 4 && order.buyer_phone.includes(digitsOnly)) return true;
    if (order.buyer_name.toLowerCase().includes(cleaned)) return true;
    return false;
  });
}

export function suggestProductDetails(productName: string): {
  description: string;
  price: string;
  prepTime: string;
  tags: string[];
} {
  const lower = productName.toLowerCase();

  if (lower.includes('matcha') || lower.includes('latte') || lower.includes('iced')) {
    return {
      description:
        'First-harvest Uji matcha whisked to order with creamy oat or fresh milk over crystal ice.',
      price: '7.50',
      prepTime: '4',
      tags: ['Best Seller', 'Iced'],
    };
  }
  if (lower.includes('karipap') || lower.includes('puff') || lower.includes('curry')) {
    return {
      description:
        'Crispy golden spiral karipap pusing stuffed with spiced potato & tender chicken.',
      price: '6.00',
      prepTime: '4',
      tags: ['Hot Batch', 'Halal'],
    };
  }
  if (lower.includes('brownie') || lower.includes('chocolate') || lower.includes('cookie')) {
    return {
      description:
        'Fudgy 70% dark chocolate bake topped with Maldon sea salt crystals.',
      price: '6.00',
      prepTime: '3',
      tags: ['Fresh Batch', 'Halal'],
    };
  }
  if (lower.includes('tee') || lower.includes('shirt') || lower.includes('vintage')) {
    return {
      description:
        'Curated 90s heavyweight cotton piece in crisp thrift condition. Freshly laundered & steamed.',
      price: '22.00',
      prepTime: '2',
      tags: ['1-of-1 Thrift'],
    };
  }
  if (lower.includes('notes') || lower.includes('calculus') || lower.includes('exam')) {
    return {
      description:
        'Clean semester pass-down bundle with worked past-year exam tutorials and sticky tabs.',
      price: '15.00',
      prepTime: '2',
      tags: ['Exam Ready'],
    };
  }

  return {
    description:
      'Freshly prepared for direct campus self-pickup with instant DuitNow QR checkout.',
    price: '8.00',
    prepTime: '5',
    tags: ['Fresh Drop'],
  };
}

export function formatOrderTimestamp(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString('en-MY', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

const CAMPUS_PICKUP_SPOTS: Record<string, string[]> = {
  'Universiti Malaya (UM)': [
    '7th College Block B Foyer',
    'UM Central Library Steps',
    'KK5 Main Gate',
  ],
  'Universiti Teknologi MARA (UiTM)': [
    'UiTM Main Gate Pop-Up Booth',
    'Kolej Mawar Gazebo',
    'Perpustakaan Tun Abdul Razak',
  ],
  'Universiti Tunku Abdul Rahman (UTAR)': [
    'UTAR KB Block Lobby',
    'KA Block Bus Stop Bench',
    'Sungai Long Main Guardhouse',
  ],
  'Sunway University': [
    'Sunway University Foyer',
    'Sunway Geo Walkway',
    'BRT SunU-Monash Station',
  ],
  'Monash University Malaysia': [
    'Monash Campus Walk Canopy',
    'Monash Building 2 Foyer',
    'BRT SunU-Monash Walkway',
  ],
  "Taylor's University": [
    "Taylor's Lakeside Commercial Block",
    'Syopz Mall Atrium Booth',
    'Lakeside Main Gate',
  ],
  'Universiti Sains Malaysia (USM)': [
    'USM Dewan Tuanku Syed Putra Foyer',
    'Desasiswa Aman Damai Gate',
    'USM Padang Kawad Booth',
  ],
  'Universiti Kebangsaan Malaysia (UKM)': [
    'UKM Pusanika Atrium',
    'Perpustakaan Tun Seri Lanang Steps',
    'Kolej Pendeta Zaaba Foyer',
  ],
  'Universiti Putra Malaysia (UPM)': [
    'UPM Dewan Putra 2 Walkway',
    'Perpustakaan Sultan Abdul Samad',
    'Kolej Canselor Gazebo',
  ],
  'Universiti Teknologi Malaysia (UTM)': [
    'UTM Arked Meranti',
    'Perpustakaan Sultanah Zanariah',
    'Kolej Tun Dr Ismail Gate',
  ],
  'Universiti Utara Malaysia (UUM)': [
    'UUM Varsity Mall Foyer',
    'Perpustakaan Sultanah Bahiyah',
    'Inasis Petronas Drop-off',
  ],
  'International Islamic University Malaysia (IIUM)': [
    'IIUM Cultural Centre Foyer',
    'Dar al-Hikmah Library Steps',
    'Mahallah Ali Gate',
  ],
  'Universiti Malaysia Sabah (UMS)': [
    'UMS Dewan Canselor Foyer',
    'Anjung Siswa Student Hub',
    'Kolej Kediaman E Gate',
  ],
  'Universiti Pendidikan Sultan Idris (UPSI)': [
    'UPSI Panggung Percubaan Foyer',
    'Perpustakaan Tuanku Bainun',
    'Kampus Sultan Azlan Shah Gate',
  ],
  'Multimedia University (MMU)': [
    'MMU Cyberjaya Learning Point',
    'FCM Atrium Booth',
    'Starbee Student Hub',
  ],
  'Tunku Abdul Rahman University (TAR UMT)': [
    'TAR UMT Red Bricks Cafeteria',
    'Dewan Tunku Abdul Rahman Foyer',
    'Block K Walkway Booth',
  ],
  'UCSI University': [
    'UCSI Block G Concourse',
    'UCSI Block A Student Lounge',
    'South Wing Drop-Off Booth',
  ],
  'Universiti Teknologi PETRONAS (UTP)': [
    'UTP Chancellor Hall Foyer',
    'UTP Information Resource Centre',
    'Village 5 Cafe Entrance',
  ],
  'Xiamen University Malaysia (XMUM)': [
    'XMUM B1 Student Activity Centre',
    'Main Library Plaza',
    'D6 Dormitory Walkway',
  ],
};

export function getCampusDefaultPickupSpots(
  campus: string,
  customUniversities: CustomUniversity[] = []
): string[] {
  const custom = customUniversities.find((u) => u.name === campus);
  if (custom && custom.pickup_spots.length > 0) return [...custom.pickup_spots];
  const matched = CAMPUS_PICKUP_SPOTS[campus];
  if (matched && matched.length > 0) return [...matched];
  return [`${campus} Main Foyer`, `${campus} Student Hub`];
}

export function isCampusDefaultSpotList(locations: string[]): string | null {
  const normalized = locations.map((s) => s.trim()).filter(Boolean);
  if (normalized.length === 0) return null;
  for (const [campusName, spots] of Object.entries(CAMPUS_PICKUP_SPOTS)) {
    const allBelongToCampus = normalized.every((loc) => spots.includes(loc));
    if (allBelongToCampus) {
      return campusName;
    }
  }
  return null;
}

export function resolveStorePickupLocations(store: Pick<Store, 'campus' | 'pickup_locations'>): string[] {
  const cleaned = (store.pickup_locations ?? []).map((s) => s.trim()).filter(Boolean);
  if (cleaned.length === 0) {
    return getCampusDefaultPickupSpots(store.campus);
  }
  const matchedOtherCampus = isCampusDefaultSpotList(cleaned);
  if (matchedOtherCampus && matchedOtherCampus !== store.campus) {
    return getCampusDefaultPickupSpots(store.campus);
  }
  return cleaned;
}

const CAMPUS_SHORT_NAME_MAP: Record<string, string> = {
  'Universiti Malaya (UM)': 'UM',
  'Universiti Teknologi MARA (UiTM)': 'UiTM',
  'Universiti Tunku Abdul Rahman (UTAR)': 'UTAR',
  'Sunway University': 'Sunway',
  'Monash University Malaysia': 'Monash MY',
  "Taylor's University": "Taylor's",
  'Universiti Sains Malaysia (USM)': 'USM',
  'Universiti Kebangsaan Malaysia (UKM)': 'UKM',
  'Universiti Putra Malaysia (UPM)': 'UPM',
  'Universiti Teknologi Malaysia (UTM)': 'UTM',
  'Universiti Utara Malaysia (UUM)': 'UUM',
  'International Islamic University Malaysia (IIUM)': 'IIUM',
  'Universiti Malaysia Sabah (UMS)': 'UMS',
  'Universiti Pendidikan Sultan Idris (UPSI)': 'UPSI',
  'Multimedia University (MMU)': 'MMU',
  'Tunku Abdul Rahman University (TAR UMT)': 'TAR UMT',
  'UCSI University': 'UCSI',
  'Universiti Teknologi PETRONAS (UTP)': 'UTP',
  'Xiamen University Malaysia (XMUM)': 'XMUM',
};

const PUBLIC_UNIVERSITIES_SET = new Set<string>([
  'Universiti Malaya (UM)',
  'Universiti Teknologi MARA (UiTM)',
  'Universiti Sains Malaysia (USM)',
  'Universiti Kebangsaan Malaysia (UKM)',
  'Universiti Putra Malaysia (UPM)',
  'Universiti Teknologi Malaysia (UTM)',
  'Universiti Utara Malaysia (UUM)',
  'International Islamic University Malaysia (IIUM)',
  'Universiti Malaysia Sabah (UMS)',
  'Universiti Pendidikan Sultan Idris (UPSI)',
]);

const PRIVATE_UNIVERSITIES_SET = new Set<string>([
  'Universiti Tunku Abdul Rahman (UTAR)',
  'Sunway University',
  'Monash University Malaysia',
  "Taylor's University",
  'Multimedia University (MMU)',
  'Tunku Abdul Rahman University (TAR UMT)',
  'UCSI University',
  'Universiti Teknologi PETRONAS (UTP)',
  'Xiamen University Malaysia (XMUM)',
]);

export function getUniversitySector(
  campus: string,
  customUniversities: CustomUniversity[] = []
): UniversitySector | null {
  const clean = campus.trim();
  if (PUBLIC_UNIVERSITIES_SET.has(clean)) return 'public';
  if (PRIVATE_UNIVERSITIES_SET.has(clean)) return 'private';
  const custom = customUniversities.find((u) => u.name === clean);
  return custom ? custom.sector : null;
}

export function getCampusShortName(
  campus: string,
  customUniversities: CustomUniversity[] = []
): string {
  const trimmed = campus.trim();
  if (!trimmed) return 'Campus';
  const custom = customUniversities.find((u) => u.name === trimmed);
  if (custom?.short_name) return custom.short_name;
  if (CAMPUS_SHORT_NAME_MAP[trimmed]) return CAMPUS_SHORT_NAME_MAP[trimmed];
  const parenMatch = trimmed.match(/\(([^)]+)\)/);
  if (parenMatch) return parenMatch[1];
  if (trimmed.length <= 16) return trimmed;
  return trimmed.split(/\s+/).slice(0, 2).join(' ');
}

export function getAllCampuses(
  stores: Store[],
  baseCampuses: readonly string[],
  users: UserProfile[] = []
): string[] {
  const campusSet = new Set<string>(baseCampuses);
  for (const store of stores) {
    const clean = store.campus.trim();
    if (clean) campusSet.add(clean);
  }
  for (const user of users) {
    const clean = user.campus?.trim();
    if (clean) campusSet.add(clean);
  }
  return Array.from(campusSet);
}

export function computeCampusLeaderboard(
  stores: Store[],
  orders: Order[],
  campuses: readonly string[]
): CampusLeaderboardEntry[] {
  const allCampusSet = new Set<string>([
    ...campuses.map((c) => c.trim()).filter(Boolean),
    ...stores.map((s) => s.campus.trim()).filter(Boolean),
  ]);
  const entries: CampusLeaderboardEntry[] = [];

  for (const campus of allCampusSet) {
    const campusStores = stores.filter((s) => s.campus === campus);
    const storeIds = new Set(campusStores.map((s) => s.id));
    const campusOrders = orders.filter((o) => storeIds.has(o.store_id));

    const activeVendors = campusStores.filter((s) => s.is_open).length;
    const activeQueueOrders = campusOrders.filter(
      (o) =>
        o.status === 'Pending Verification' ||
        o.status === 'Preparing' ||
        o.status === 'Ready for Pickup'
    ).length;
    const completedOrders = campusOrders.filter((o) => o.status === 'Completed').length;

    const storeWeeklyTotals = campusStores.map((store) => ({
      name: store.store_name,
      total: (store.weekly_sales ?? []).reduce((sum, pt) => sum + pt.amount_rm, 0),
    }));
    const weeklyGmv = storeWeeklyTotals.reduce((sum, s) => sum + s.total, 0);
    storeWeeklyTotals.sort((a, b) => b.total - a.total);

    entries.push({
      campus,
      short_name: getCampusShortName(campus),
      active_vendors: activeVendors,
      total_vendors: campusStores.length,
      active_queue_orders: activeQueueOrders,
      completed_orders: completedOrders,
      weekly_gmv_rm: Math.round(weeklyGmv * 100) / 100,
      top_store_name: storeWeeklyTotals[0]?.name ?? null,
    });
  }

  return entries.sort((a, b) => {
    if (b.weekly_gmv_rm !== a.weekly_gmv_rm) return b.weekly_gmv_rm - a.weekly_gmv_rm;
    if (b.active_vendors !== a.active_vendors) return b.active_vendors - a.active_vendors;
    if (b.active_queue_orders !== a.active_queue_orders) {
      return b.active_queue_orders - a.active_queue_orders;
    }
    return a.short_name.localeCompare(b.short_name);
  });
}

export const BUYER_BADGE_SPECS = [
  { id: 'first_pickup', tier: 'bronze' as const, min_orders: 1, min_amount_rm: 10 },
  { id: 'regular_foodie', tier: 'silver' as const, min_orders: 3, min_amount_rm: 35 },
  { id: 'campus_vip', tier: 'gold' as const, min_orders: 5, min_amount_rm: 80 },
  { id: 'legend_patron', tier: 'legend' as const, min_orders: 10, min_amount_rm: 180 },
];

export const SELLER_BADGE_SPECS = [
  { id: 'rising_booth', tier: 'bronze' as const, min_orders: 1, min_amount_rm: 50 },
  { id: 'crowd_favorite', tier: 'silver' as const, min_orders: 10, min_amount_rm: 500 },
  { id: 'top_campus_earner', tier: 'gold' as const, min_orders: 25, min_amount_rm: 1500 },
  { id: 'cottage_champion', tier: 'legend' as const, min_orders: 55, min_amount_rm: 2000 },
];

function computeBadgeProgress(
  currentOrders: number,
  currentAmountRm: number,
  minOrders: number,
  minAmountRm: number
): { unlocked: boolean; progress_pct: number } {
  const unlocked = currentOrders >= minOrders || currentAmountRm >= minAmountRm;
  if (unlocked) {
    return { unlocked: true, progress_pct: 100 };
  }
  const orderRatio = minOrders > 0 ? currentOrders / minOrders : 0;
  const amountRatio = minAmountRm > 0 ? currentAmountRm / minAmountRm : 0;
  return {
    unlocked: false,
    progress_pct: Math.min(99, Math.round(Math.max(orderRatio, amountRatio) * 100)),
  };
}

export function evaluateBuyerBadges(userId: string | null, orders: Order[]): AchievementBadge[] {
  const buyerOrders = userId
    ? orders.filter((o) => o.buyer_id === userId && o.status !== 'Rejected')
    : [];
  const currentOrders = buyerOrders.length;
  const currentAmountRm =
    Math.round(buyerOrders.reduce((sum, o) => sum + o.total_price, 0) * 100) / 100;

  return BUYER_BADGE_SPECS.map((spec) => {
    const { unlocked, progress_pct } = computeBadgeProgress(
      currentOrders,
      currentAmountRm,
      spec.min_orders,
      spec.min_amount_rm
    );
    return {
      id: spec.id,
      scope: 'buyer',
      tier: spec.tier,
      min_orders: spec.min_orders,
      min_amount_rm: spec.min_amount_rm,
      unlocked,
      current_orders: currentOrders,
      current_amount_rm: currentAmountRm,
      progress_pct,
    };
  });
}

export function evaluateSellerBadges(store: Store | null, orders: Order[]): AchievementBadge[] {
  if (!store) {
    return SELLER_BADGE_SPECS.map((spec) => ({
      id: spec.id,
      scope: 'seller',
      tier: spec.tier,
      min_orders: spec.min_orders,
      min_amount_rm: spec.min_amount_rm,
      unlocked: false,
      current_orders: 0,
      current_amount_rm: 0,
      progress_pct: 0,
    }));
  }

  const validStoreOrders = orders.filter((o) => o.store_id === store.id && o.status !== 'Rejected');
  const liveAmount = validStoreOrders.reduce((sum, o) => sum + o.total_price, 0);
  const weeklyAmount = (store.weekly_sales ?? []).reduce((sum, pt) => sum + pt.amount_rm, 0);

  const currentAmountRm = Math.round(Math.max(liveAmount, weeklyAmount) * 100) / 100;
  const historicalOrderEstimate = weeklyAmount > 0 ? Math.max(1, Math.round(weeklyAmount / 35)) : 0;
  const currentOrders = Math.max(validStoreOrders.length, historicalOrderEstimate);

  return SELLER_BADGE_SPECS.map((spec) => {
    const { unlocked, progress_pct } = computeBadgeProgress(
      currentOrders,
      currentAmountRm,
      spec.min_orders,
      spec.min_amount_rm
    );
    return {
      id: spec.id,
      scope: 'seller',
      tier: spec.tier,
      min_orders: spec.min_orders,
      min_amount_rm: spec.min_amount_rm,
      unlocked,
      current_orders: currentOrders,
      current_amount_rm: currentAmountRm,
      progress_pct,
    };
  });
}

export function resolveStoreDisplayedBadge(
  store: Store | null,
  orders: Order[]
): AchievementBadge | null {
  if (!store || store.show_badge === false) return null;
  const badges = evaluateSellerBadges(store, orders);
  const unlocked = badges.filter((b) => b.unlocked);
  if (unlocked.length === 0) return null;
  if (store.equipped_badge_id) {
    const preferred = unlocked.find((b) => b.id === store.equipped_badge_id);
    if (preferred) return preferred;
  }
  return unlocked[unlocked.length - 1];
}

export function resolveUserDisplayedBadge(
  user: UserProfile | null,
  stores: Store[],
  orders: Order[]
): AchievementBadge | null {
  if (!user || user.show_badge === false) return null;
  const userStore = stores.find((s) => s.owner_id === user.id) ?? null;
  const buyerBadges = evaluateBuyerBadges(user.id, orders);
  const sellerBadges = userStore ? evaluateSellerBadges(userStore, orders) : [];

  const unlockedPool =
    user.role === 'seller' && sellerBadges.some((b) => b.unlocked)
      ? [...sellerBadges.filter((b) => b.unlocked), ...buyerBadges.filter((b) => b.unlocked)]
      : [...buyerBadges.filter((b) => b.unlocked), ...sellerBadges.filter((b) => b.unlocked)];

  if (unlockedPool.length === 0) return null;
  if (user.equipped_badge_id) {
    const preferred = unlockedPool.find((b) => b.id === user.equipped_badge_id);
    if (preferred) return preferred;
  }
  return unlockedPool[unlockedPool.length - 1];
}

const WEEKDAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;
const ORDERED_WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;

export function getWeekdayKeyFromIso(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Mon';
  return WEEKDAY_NAMES[date.getDay()] ?? 'Mon';
}

const SAMPLE_CAMPUS_BUYERS = [
  { name: 'Aina Sofea', phone: '60124457788' },
  { name: 'Wei Jie Lim', phone: '60178891122' },
  { name: 'Farah Nadia', phone: '60193345566' },
  { name: 'Kavitha Nair', phone: '60167723344' },
  { name: 'Daniel Chong', phone: '60115567788' },
  { name: 'Syafiqah Azman', phone: '60182239900' },
];

export function computeStoreDailyBreakdown(
  store: Store,
  orders: Order[],
  products: Product[],
  day: string
): DailySalesBreakdown {
  const dayPoint = (store.weekly_sales ?? []).find((d) => d.day === day);
  const baselineAmount = dayPoint?.amount_rm ?? 0;

  const liveDayOrders = orders.filter(
    (o) =>
      o.store_id === store.id &&
      o.status !== 'Rejected' &&
      getWeekdayKeyFromIso(o.created_at) === day
  );

  const entries: DailyBreakdownOrderEntry[] = liveDayOrders.map((order) => ({
    id: order.id,
    buyer_name: order.buyer_name,
    buyer_phone: order.buyer_phone,
    pickup_spot: order.pickup_spot,
    items_summary: order.items.map((i) => `${i.qty}x ${i.name}`).join(', '),
    units_count: order.items.reduce((sum, i) => sum + i.qty, 0),
    total_price: order.total_price,
    status: order.status,
    created_at: order.created_at,
    is_live_order: true,
    live_order: order,
  }));

  const liveTotal = liveDayOrders.reduce((sum, o) => sum + o.total_price, 0);
  const remainingAmount = Math.max(0, Math.round((baselineAmount - liveTotal) * 100) / 100);

  if (remainingAmount > 0) {
    const storeProducts = products.filter((p) => p.store_id === store.id);
    const pickupSpots = resolveStorePickupLocations(store);
    const dayIndex = Math.max(0, ORDERED_WEEKDAYS.indexOf(day as (typeof ORDERED_WEEKDAYS)[number]));
    const targetSyntheticCount = Math.max(
      1,
      Math.min(6, Math.round(remainingAmount / 35))
    );

    let allocated = 0;
    for (let i = 0; i < targetSyntheticCount; i++) {
      const isLast = i === targetSyntheticCount - 1;
      const portion = isLast
        ? Math.round((remainingAmount - allocated) * 100) / 100
        : Math.round((remainingAmount / targetSyntheticCount) * 100) / 100;
      allocated += portion;

      const buyer = SAMPLE_CAMPUS_BUYERS[(dayIndex + i + store.id) % SAMPLE_CAMPUS_BUYERS.length];
      const primaryProduct =
        storeProducts.length > 0
          ? storeProducts[(i + dayIndex) % storeProducts.length]
          : null;
      const unitPrice = primaryProduct?.price ?? 7.5;
      const unitsCount = Math.max(1, Math.round(portion / unitPrice));
      const spot = pickupSpots[(i + dayIndex) % pickupSpots.length] ?? 'Campus Pickup Booth';
      const syntheticHour = 11 + ((i * 2 + dayIndex) % 7);
      const syntheticMinute = (i * 15 + 10) % 60;
      const dayNumber = 23 + dayIndex;
      const isoDate = `2026-11-${String(dayNumber).padStart(2, '0')}T${String(syntheticHour).padStart(2, '0')}:${String(syntheticMinute).padStart(2, '0')}:00.000Z`;

      entries.push({
        id: store.id * 1000 + dayIndex * 20 + i + 1,
        buyer_name: buyer.name,
        buyer_phone: buyer.phone,
        pickup_spot: spot,
        items_summary: primaryProduct
          ? `${unitsCount}x ${primaryProduct.name}`
          : `${unitsCount}x Campus Pickup Bundle`,
        units_count: unitsCount,
        total_price: portion,
        status: 'Completed',
        created_at: isoDate,
        is_live_order: false,
      });
    }
  }

  const totalRm = Math.round(entries.reduce((sum, e) => sum + e.total_price, 0) * 100) / 100;
  const ordersCount = entries.length;
  const unitsSold = entries.reduce((sum, e) => sum + e.units_count, 0);
  const avgOrderRm = ordersCount > 0 ? Math.round((totalRm / ordersCount) * 100) / 100 : 0;

  const spotCounts = new Map<string, number>();
  for (const entry of entries) {
    spotCounts.set(entry.pickup_spot, (spotCounts.get(entry.pickup_spot) ?? 0) + 1);
  }
  let topSpot = resolveStorePickupLocations(store)[0] ?? '-';
  let bestCount = -1;
  for (const [spot, count] of spotCounts.entries()) {
    if (count > bestCount) {
      bestCount = count;
      topSpot = spot;
    }
  }

  return {
    day,
    total_rm: totalRm,
    orders_count: ordersCount,
    units_sold: unitsSold,
    avg_order_rm: avgOrderRm,
    top_pickup_spot: topSpot,
    orders: entries,
  };
}

export interface StoreWeeklyChartPoint {
  day: string;
  amount_rm: number;
  orders_count: number;
  units_sold: number;
}

export function getStoreWeeklyChartPoints(
  store: Store,
  orders: Order[],
  products: Product[]
): StoreWeeklyChartPoint[] {
  return ORDERED_WEEKDAYS.map((day) => {
    const breakdown = computeStoreDailyBreakdown(store, orders, products, day);
    return {
      day,
      amount_rm: breakdown.total_rm,
      orders_count: breakdown.orders_count,
      units_sold: breakdown.units_sold,
    };
  });
}

/* ---------- Pro Product Ad Slot rules ---------- */
export interface AdSlotBooking {
  store_id: number;
  product_id: number;
  posted_at: string;
}

export const PRO_AD_MAX_PER_STORE = 2;
export const PRO_AD_SLOT_DAYS = 7;
export const PRO_AD_COOLDOWN_DAYS = 1;
export const PRO_AD_MAX_PER_MONTH = 4;

export function canBookProAdSlot(
  bookings: AdSlotBooking[],
  storeId: number,
  productId: number,
  now = new Date()
): { ok: boolean; reason: 'active_limit' | 'monthly_limit' | 'cooldown' | null } {
  const storeBookings = bookings.filter((b) => b.store_id === storeId);
  if (storeBookings.length >= PRO_AD_MAX_PER_STORE) {
    return { ok: false, reason: 'active_limit' };
  }
  // Monthly cap: at most N ads posted within the trailing 30 days (4-week window)
  const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  const recentCount = storeBookings.filter((b) => new Date(b.posted_at) >= monthAgo).length;
  if (recentCount >= PRO_AD_MAX_PER_MONTH) {
    return { ok: false, reason: 'monthly_limit' };
  }
  // Cooldown: after an ad's 7-day run expires, the store must wait 1 day before
  // booking a new slot. A second concurrent ad is allowed while the first is
  // still running (up to the 2-active cap), but once a slot's run + cooldown
  // window is still open for that product, renewals of it are the only option.
  const last = storeBookings
    .map((b) => new Date(b.posted_at))
    .sort((a, b) => b.getTime() - a.getTime())[0];
  if (last) {
    const runEnd = new Date(last.getTime() + PRO_AD_SLOT_DAYS * 24 * 60 * 60 * 1000);
    const cooldownEnd = new Date(runEnd.getTime() + PRO_AD_COOLDOWN_DAYS * 24 * 60 * 60 * 1000);
    if (now < runEnd) {
      // previous slot still running → a second concurrent ad is fine (cap 2)
    } else if (now < cooldownEnd && !storeBookings.some((b) => b.product_id === productId)) {
      return { ok: false, reason: 'cooldown' };
    }
  }
  return { ok: true, reason: null };
}

/* ---------- Weekly Operating Schedule (Sun – Sat) & Short Break Time Helpers ---------- */

export const DAYS_SUN_TO_SAT: DayOfWeek[] = [
  'Sun',
  'Mon',
  'Tue',
  'Wed',
  'Thu',
  'Fri',
  'Sat',
];

export function createDefaultWeeklySchedule(
  overrides?: Partial<Record<DayOfWeek, Partial<DailyOperatingHours>>>
): WeeklySchedule {
  const base: WeeklySchedule = {
    Sun: { is_open: false, open_time: '10:00', close_time: '14:00' },
    Mon: { is_open: true, open_time: '09:00', close_time: '18:00' },
    Tue: { is_open: true, open_time: '09:00', close_time: '18:00' },
    Wed: { is_open: true, open_time: '09:00', close_time: '18:00' },
    Thu: { is_open: true, open_time: '09:00', close_time: '18:00' },
    Fri: { is_open: true, open_time: '09:00', close_time: '18:00' },
    Sat: { is_open: true, open_time: '10:00', close_time: '14:00' },
  };
  if (!overrides) return base;
  for (const day of DAYS_SUN_TO_SAT) {
    if (overrides[day]) {
      base[day] = { ...base[day], ...overrides[day] };
    }
  }
  return base;
}

export function resolveStoreWeeklySchedule(
  store?: Pick<Store, 'weekly_schedule'> | null
): WeeklySchedule {
  const defaults = createDefaultWeeklySchedule();
  const existing = store?.weekly_schedule;
  if (!existing) return defaults;
  for (const day of DAYS_SUN_TO_SAT) {
    if (existing[day]) {
      defaults[day] = {
        is_open: Boolean(existing[day].is_open),
        open_time: existing[day].open_time || defaults[day].open_time,
        close_time: existing[day].close_time || defaults[day].close_time,
      };
    }
  }
  return defaults;
}

export function formatTimeLabel(time24: string, language: Language = 'en'): string {
  const match = time24.trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return time24.trim();
  const h = Number.parseInt(match[1], 10);
  const m = Number.parseInt(match[2], 10);
  if (h < 0 || h > 23 || m < 0 || m > 59) return time24.trim();

  const mins = String(m).padStart(2, '0');
  const h12 = h % 12 === 0 ? 12 : h % 12;

  if (language === 'bm') {
    const suffix = h < 12 ? 'PG' : h < 19 ? 'PTG' : 'MLM';
    return `${h12}:${mins} ${suffix}`;
  }
  if (language === 'zh') {
    const prefix = h < 12 ? '上午 ' : h < 18 ? '下午 ' : '晚上 ';
    return `${prefix}${h12}:${mins}`;
  }
  const suffix = h < 12 ? 'AM' : 'PM';
  return `${h12}:${mins} ${suffix}`;
}

export function formatDayHoursLabel(
  entry: DailyOperatingHours,
  language: Language = 'en'
): string {
  if (!entry.is_open) {
    return language === 'bm' ? 'Tutup' : language === 'zh' ? '休息' : 'Closed';
  }
  return `${formatTimeLabel(entry.open_time, language)} – ${formatTimeLabel(entry.close_time, language)}`;
}

export function formatWeeklyScheduleSummary(
  schedule: WeeklySchedule,
  language: Language = 'en'
): string {
  const openGroups: Array<{ days: DayOfWeek[]; key: string; rangeText: string }> = [];

  for (const day of DAYS_SUN_TO_SAT) {
    const entry = schedule[day];
    if (!entry?.is_open) continue;
    const key = `${entry.open_time}-${entry.close_time}`;
    const last = openGroups[openGroups.length - 1];
    if (last && last.key === key) {
      last.days.push(day);
    } else {
      openGroups.push({
        days: [day],
        key,
        rangeText: formatDayHoursLabel(entry, language),
      });
    }
  }

  if (openGroups.length === 0) {
    return language === 'bm'
      ? 'Tutup sepanjang minggu'
      : language === 'zh'
        ? '全周休息'
        : 'Closed all week';
  }

  return openGroups
    .map((group) => {
      const firstLabel = translateWeekday(language, group.days[0]);
      if (group.days.length === 1) {
        return `${firstLabel} ${group.rangeText}`;
      }
      const lastLabel = translateWeekday(language, group.days[group.days.length - 1]);
      return `${firstLabel}–${lastLabel} ${group.rangeText}`;
    })
    .join(' · ');
}

export function getTodayOperatingHoursLabel(
  store: Pick<Store, 'weekly_schedule' | 'operating_hours'>,
  language: Language = 'en',
  now = new Date()
): string {
  if (store.weekly_schedule) {
    const todayKey = DAYS_SUN_TO_SAT[now.getDay()];
    const todayEntry = store.weekly_schedule[todayKey];
    const dayLabel = translateWeekday(language, todayKey);
    if (todayEntry) {
      const hoursText = formatDayHoursLabel(todayEntry, language);
      if (language === 'bm') return `Hari ini (${dayLabel}): ${hoursText}`;
      if (language === 'zh') return `今日（${dayLabel}）：${hoursText}`;
      return `Today (${dayLabel}): ${hoursText}`;
    }
  }
  return store.operating_hours ?? '';
}

export function addMinutesToTime24(minutesToAdd: number, now = new Date()): string {
  const currentMinutes = now.getHours() * 60 + now.getMinutes();
  const wrapped = (((currentMinutes + Math.round(minutesToAdd)) % 1440) + 1440) % 1440;
  const hh = String(Math.floor(wrapped / 60)).padStart(2, '0');
  const mm = String(wrapped % 60).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function buildGroupedUniversityOptions(
  campuses: readonly string[],
  customUniversities: CustomUniversity[] = [],
  language: Language = 'en'
): Array<{ value: string; label: string; group: string }> {
  const publicLabel = getTranslation(language, 'uniSectorPublic');
  const privateLabel = getTranslation(language, 'uniSectorPrivate');
  const publicOpts: Array<{ value: string; label: string; group: string }> = [];
  const privateOpts: Array<{ value: string; label: string; group: string }> = [];

  for (const uni of campuses) {
    const clean = uni.trim();
    if (!clean) continue;
    if (getUniversitySector(clean, customUniversities) === 'public') {
      publicOpts.push({ value: clean, label: clean, group: publicLabel });
    } else {
      privateOpts.push({ value: clean, label: clean, group: privateLabel });
    }
  }
  return [...publicOpts, ...privateOpts];
}

export function formatBreakReturnLabel(
  store: Pick<Store, 'break_until' | 'break_note'>,
  language: Language = 'en'
): string {
  const breakUntil = store.break_until?.trim();
  if (breakUntil) {
    const formatted = formatTimeLabel(breakUntil, language);
    if (language === 'bm') return `Kembali pada ${formatted}`;
    if (language === 'zh') return `${formatted} 恢复营业`;
    return `Back at ${formatted}`;
  }
  return store.break_note?.trim() ?? '';
}

export function buildGoogleMapsSearchUrl(spot: string, campus?: string): string {
  const query = [spot.trim(), campus?.trim()].filter(Boolean).join(', ');
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query || 'Malaysia')}`;
}

export const GOOGLE_PAY_URL = 'https://pay.google.com/';

export function buildGoogleSearchUrl(query: string): string {
  return `https://www.google.com/search?q=${encodeURIComponent(query.trim() || 'online payment')}`;
}

export const MALAYSIAN_EWALLETS = [
  {
    id: 'touchngo',
    label: "Touch 'n Go eWallet",
    portalUrl: 'https://www.touchngo.com.my/',
  },
  {
    id: 'grabpay',
    label: 'GrabPay',
    portalUrl: 'https://www.grab.com/my/pay/',
  },
  {
    id: 'boost',
    label: 'Boost',
    portalUrl: 'https://www.myboost.co/',
  },
  {
    id: 'shopeepay',
    label: 'ShopeePay',
    portalUrl: 'https://shopee.com.my/m/shopeepay',
  },
  {
    id: 'mae',
    label: 'MAE / Maybank2u',
    portalUrl: 'https://www.maybank2u.com.my/',
  },
] as const;

export const MALAYSIAN_FPX_BANKS = [
  { id: 'maybank2u', label: 'Maybank2u (MBB)', portalUrl: 'https://www.maybank2u.com.my/' },
  { id: 'cimb', label: 'CIMB Clicks', portalUrl: 'https://www.cimbclicks.com.my/' },
  { id: 'pbe', label: 'Public Bank (PBe)', portalUrl: 'https://www.pbebank.com/' },
  { id: 'rhb', label: 'RHB Now', portalUrl: 'https://onlinebanking.rhbgroup.com/' },
  { id: 'hlb', label: 'Hong Leong Connect', portalUrl: 'https://s.hongleongconnect.my/' },
  { id: 'ambank', label: 'AmOnline', portalUrl: 'https://ambank.amonline.com.my/' },
  { id: 'bankislam', label: 'Bank Islam GO', portalUrl: 'https://www.bankislam.biz/' },
  { id: 'bsn', label: 'BSN MyBSN', portalUrl: 'https://www.mybsn.com.my/' },
  { id: 'ocbc', label: 'OCBC Malaysia', portalUrl: 'https://internet.ocbc.com.my/' },
  { id: 'uob', label: 'UOB Personal', portalUrl: 'https://pib.uob.com.my/' },
] as const;

export function detectCardBrand(rawCardNumber: string): 'Visa' | 'Mastercard' | 'Amex' | 'Card' {
  const digits = rawCardNumber.replace(/\D/g, '');
  if (!digits) return 'Card';
  if (digits.startsWith('4')) return 'Visa';
  if (/^3[47]/.test(digits)) return 'Amex';
  const two = Number.parseInt(digits.slice(0, 2), 10);
  const four = Number.parseInt(digits.slice(0, 4), 10);
  if ((two >= 51 && two <= 55) || (digits.length >= 4 && four >= 2221 && four <= 2720)) {
    return 'Mastercard';
  }
  return 'Card';
}

export function validateCardNumberLuhn(rawCardNumber: string): boolean {
  const digits = rawCardNumber.replace(/\D/g, '');
  if (digits.length < 13 || digits.length > 19) return false;
  let sum = 0;
  let shouldDouble = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let n = Number.parseInt(digits[i], 10);
    if (shouldDouble) {
      n *= 2;
      if (n > 9) n -= 9;
    }
    sum += n;
    shouldDouble = !shouldDouble;
  }
  return sum % 10 === 0;
}

export function validateCardExpiry(expiry: string, now = new Date()): boolean {
  const match = expiry.trim().match(/^(\d{2})\/(\d{2})$/);
  if (!match) return false;
  const month = Number.parseInt(match[1], 10);
  const year = 2000 + Number.parseInt(match[2], 10);
  if (month < 1 || month > 12) return false;
  const curYear = now.getFullYear();
  const curMonth = now.getMonth() + 1;
  return year > curYear || (year === curYear && month >= curMonth);
}

export function formatCardNumberInput(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 16);
  return digits.replace(/(\d{4})(?=\d)/g, '$1 ');
}

export function formatCardExpiryInput(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 4);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}/${digits.slice(2)}`;
}
