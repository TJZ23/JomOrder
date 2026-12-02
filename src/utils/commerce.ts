import type {
  AIReceiptScanResult,
  CartMap,
  CartNotesMap,
  CompletedBy,
  DailySalePoint,
  Order,
  OrderItem,
  OrderStatus,
  Product,
  Store,
  StoreCategory,
  VendorType,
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
    normalized.endsWith('.um.edu.my')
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
  return `Hi ${order.buyer_name}! This is ${order.store_name} on JomOrder Pro. Order #${order.id} (PIN #${order.pickup_pin} · ${itemSummary} · ${formatRM(order.total_price)}) at ${order.pickup_spot} is now "${order.status}".`;
}

export function buildBuyerOrderWhatsAppMessage(order: Order): string {
  const itemSummary = order.items.map((item) => `${item.qty}x ${item.name}`).join(', ');
  return `Hi ${order.store_name}! Following up on my self-pickup Order #${order.id} (PIN #${order.pickup_pin} · ${itemSummary} · ${formatRM(order.total_price)}) at ${order.pickup_spot}. Thank you!`;
}

export function extractBankAccountNumber(bankDetails: string): string {
  const match = bankDetails.match(/\d[\d-]{6,}\d/);
  return match ? match[0].replace(/-/g, '') : bankDetails;
}

export function generatePickupPin(existingOrders: Order[]): string {
  const usedPins = new Set(existingOrders.map((o) => o.pickup_pin));
  for (let attempt = 0; attempt < 50; attempt++) {
    const pin = String(Math.floor(1000 + Math.random() * 9000));
    if (!usedPins.has(pin)) return pin;
  }
  return String(1000 + ((existingOrders.length * 173 + 4821) % 9000));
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
  orders: Order[];
  products: Product[];
  nowIso?: string;
  pickupPinOverride?: string;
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
    orders,
    products,
    nowIso,
    pickupPinOverride,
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
  const pickup_pin = pickupPinOverride ?? generatePickupPin(orders);

  const eta = computeDynamicQueueEta({
    store,
    orders,
    products,
    cartItems: items,
    nowDate: nowIso ? new Date(nowIso) : new Date(),
  });

  const newOrder: Order = {
    id: nextId,
    pickup_pin,
    store_id: store.id,
    store_name: store.store_name,
    buyer_id: buyerId,
    buyer_name: buyerName.trim(),
    buyer_phone: normalizeMalaysianPhone(buyerPhone),
    pickup_spot: pickupSpot.trim() || store.pickup_locations[0] || 'Campus Pickup Booth',
    queue_number: eta.queueNumber,
    estimated_pickup_time: eta.estimatedPickupString,
    items: items.map((i) => ({ ...i })),
    total_price,
    payment_proof_url: paymentProofUrl,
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

  let updatedProducts = products;
  if (shouldRestoreStock) {
    const restoreMap = new Map<number, number>();
    for (const item of targetOrder.items) {
      restoreMap.set(item.product_id, (restoreMap.get(item.product_id) ?? 0) + item.qty);
    }

    updatedProducts = products.map((product) => {
      const qtyToRestore = restoreMap.get(product.id);
      if (!qtyToRestore) return product;
      const nextStock = product.stock + qtyToRestore;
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

  const updatedOrder: Order = {
    ...targetOrder,
    status: nextStatus,
    completed_by: nextCompletedBy,
    estimated_pickup_time:
      nextStatus === 'Ready for Pickup'
        ? 'Ready Now'
        : nextStatus === 'Completed'
          ? 'Collected'
          : targetOrder.estimated_pickup_time,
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
  category: StoreCategory | 'All',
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
    if (category !== 'All' && store.category !== category) {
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
      store.announcement.toLowerCase().includes(trimmed) ||
      store.category.toLowerCase().includes(trimmed);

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
      order.pickup_pin.toLowerCase().includes(query) ||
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
          existing.notes.push(`#${order.pickup_pin}: ${item.custom_note}`);
        }
      } else {
        map.set(item.product_id, {
          product_id: item.product_id,
          name: item.name,
          total_qty: item.qty,
          orderIds: new Set([order.id]),
          notes: item.custom_note ? [`#${order.pickup_pin}: ${item.custom_note}`] : [],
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
    return `${idx + 1}. ${order.buyer_name} (#${order.pickup_pin}) - ${itemsText} ${statusBadge} - ${order.pickup_spot}`;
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
    `👉 Order & get 4-digit PIN: ${shareUrl}`,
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
    'Pickup PIN',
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
      order.id,
      `#${order.pickup_pin}`,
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

export function findExpressPinOrder(storeOrders: Order[], pinQuery: string): Order | null {
  const cleanPin = pinQuery.trim().replace(/^#/, '');
  if (cleanPin.length !== 4) return null;
  return storeOrders.find((o) => o.pickup_pin === cleanPin) ?? null;
}

export function lookupOrdersByPinOrPhone(allOrders: Order[], query: string): Order[] {
  const cleaned = query.trim().toLowerCase().replace(/^#/, '');
  if (!cleaned) return [];
  const digitsOnly = cleaned.replace(/\D/g, '');
  return allOrders.filter((order) => {
    if (order.pickup_pin.toLowerCase() === cleaned) return true;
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
  'Sunway University / Monash': [
    'Sunway University Foyer',
    'Monash Campus Walk Canopy',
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
};

export function getCampusDefaultPickupSpots(campus: string): string[] {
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
