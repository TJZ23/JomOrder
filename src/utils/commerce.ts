import type {
  AIReceiptScanResult,
  CartMap,
  CartNotesMap,
  FulfillmentType,
  Order,
  OrderItem,
  OrderStatus,
  Product,
  Store,
  StoreCategory,
} from '../types/jomorder';

export function formatRM(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return `RM ${safe.toFixed(2)}`;
}

export function isMalaysianStudentEmail(email: string): boolean {
  const normalized = email.trim().toLowerCase();
  return normalized.length > 7 && normalized.endsWith('.edu.my');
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
  return `Hey ${order.buyer_name}! This is ${order.store_name} on JomOrder Pro. Order #${order.id} (PIN #${order.pickup_pin} · ${itemSummary} · ${formatRM(order.total_price)}) is now "${order.status}".`;
}

export function buildBuyerOrderWhatsAppMessage(order: Order): string {
  const itemSummary = order.items.map((item) => `${item.qty}x ${item.name}`).join(', ');
  return `Hi ${order.store_name}! Following up on my JomOrder #${order.id} (PIN #${order.pickup_pin} · ${itemSummary} · ${formatRM(order.total_price)}). Thank you!`;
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
  delivery_fee: number;
  total_price: number;
  total_items: number;
  free_delivery_unlocked: boolean;
  amount_to_free_delivery: number;
  free_delivery_progress_pct: number;
}

export function computeCartSummary(
  storeProducts: Product[],
  cart: CartMap,
  fulfillmentType: FulfillmentType,
  storeDeliveryFee: number,
  cartNotes: CartNotesMap = {},
  freeDeliveryThreshold = 0
): CartSummary {
  const items: OrderItem[] = [];
  let subtotal = 0;
  let total_items = 0;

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
    }
  }

  const roundedSubtotal = Math.round(subtotal * 100) / 100;
  const hasThreshold = freeDeliveryThreshold > 0;
  const free_delivery_unlocked = hasThreshold && roundedSubtotal >= freeDeliveryThreshold;
  const amount_to_free_delivery = hasThreshold
    ? Math.max(0, Math.round((freeDeliveryThreshold - roundedSubtotal) * 100) / 100)
    : 0;
  const free_delivery_progress_pct = hasThreshold
    ? Math.min(100, Math.round((roundedSubtotal / freeDeliveryThreshold) * 100))
    : 0;

  const delivery_fee =
    fulfillmentType === 'Dorm Delivery' && !free_delivery_unlocked
      ? Math.round(storeDeliveryFee * 100) / 100
      : 0;
  const total_price = Math.round((roundedSubtotal + delivery_fee) * 100) / 100;

  return {
    items,
    subtotal: roundedSubtotal,
    delivery_fee,
    total_price,
    total_items,
    free_delivery_unlocked,
    amount_to_free_delivery,
    free_delivery_progress_pct,
  };
}

export interface PlaceOrderInput {
  store: Store;
  buyerId: string;
  buyerName: string;
  buyerPhone: string;
  fulfillmentType: FulfillmentType;
  fulfillmentDetail: string;
  batchSlot: string;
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
    fulfillmentType,
    fulfillmentDetail,
    batchSlot,
    items,
    paymentProofUrl,
    orders,
    products,
    nowIso,
    pickupPinOverride,
  } = input;

  if (items.length === 0) {
    throw new Error('Cannot place an order with an empty bag.');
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

  const subtotal = Math.round(items.reduce((sum, i) => sum + i.price * i.qty, 0) * 100) / 100;
  const freeUnlocked =
    store.free_delivery_threshold > 0 && subtotal >= store.free_delivery_threshold;
  const delivery_fee =
    fulfillmentType === 'Dorm Delivery' && !freeUnlocked
      ? Math.round(store.delivery_fee * 100) / 100
      : 0;
  const total_price = Math.round((subtotal + delivery_fee) * 100) / 100;

  const nextId = orders.reduce((maxId, o) => Math.max(maxId, o.id), 1043) + 1;
  const pickup_pin = pickupPinOverride ?? generatePickupPin(orders);

  const newOrder: Order = {
    id: nextId,
    pickup_pin,
    store_id: store.id,
    store_name: store.store_name,
    buyer_id: buyerId,
    buyer_name: buyerName.trim(),
    buyer_phone: normalizeMalaysianPhone(buyerPhone),
    fulfillment_type: fulfillmentType,
    fulfillment_detail: fulfillmentDetail.trim(),
    batch_slot: batchSlot.trim() || store.drop_batches[0] || 'Flexible Meetup',
    items: items.map((i) => ({ ...i })),
    subtotal,
    delivery_fee,
    total_price,
    payment_proof_url: paymentProofUrl,
    status: 'Pending Verification',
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
  orders: Order[];
  products: Product[];
}): { orders: Order[]; products: Product[]; updatedOrder: Order | null } {
  const { orderId, nextStatus, orders, products } = params;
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

  const updatedOrder: Order = { ...targetOrder, status: nextStatus };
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
      mode === 'set' ? Math.max(0, Math.floor(value)) : Math.max(0, product.stock + Math.floor(value));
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
  category: StoreCategory | 'All'
): Store[] {
  const trimmed = query.trim().toLowerCase();

  return stores.filter((store) => {
    if (category !== 'All' && store.category !== category) {
      return false;
    }

    if (!trimmed) {
      return true;
    }

    const storeMatches =
      store.store_name.toLowerCase().includes(trimmed) ||
      store.seller_name.toLowerCase().includes(trimmed) ||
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
        o.status === 'Preparing Order' ||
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
  const batchHeader = activeOrders[0]?.batch_slot || store.drop_batches[0] || 'Today Drop';

  if (activeOrders.length === 0) {
    return `🔥 *${store.store_name} - Drop List (${batchHeader})* 🔥\nNo active orders yet.\n---\n⚡ Grab yours before sold out: https://jomorder.my/s/${store.slug}`;
  }

  const lines = activeOrders.map((order, idx) => {
    const itemsText = order.items
      .map((i) => `${i.qty}x ${i.name.split('(')[0].trim()}`)
      .join(', ');
    const statusBadge =
      order.status === 'Pending Verification'
        ? '[⏳ VERIFYING]'
        : order.status === 'Ready for Pickup'
          ? '[🎉 READY]'
          : order.status === 'Completed'
            ? '[🤝 COLLECTED]'
            : '[✅ PAID]';
    const loc =
      order.fulfillment_type === 'Dorm Delivery'
        ? `Dorm Delivery (${order.fulfillment_detail})`
        : order.fulfillment_detail;
    return `${idx + 1}. ${order.buyer_name} (#${order.pickup_pin}) - ${itemsText} ${statusBadge} - ${loc}`;
  });

  return [
    `🔥 *${store.store_name} - Drop List (${batchHeader})* 🔥`,
    ...lines,
    '---',
    `⚡ Order on JomOrder Pro: https://jomorder.my/s/${store.slug}`,
  ].join('\n');
}

export function generateAiReceiptReport(order: Order): AIReceiptScanResult {
  const randomDigits = String(Math.floor(10000000 + Math.random() * 89999999));
  return {
    detected_amount: order.total_price,
    is_amount_match: true,
    reference_no: `DN-${randomDigits}`,
    payment_channel: 'DuitNow QR / MAE / TNG',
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
    'Date',
    'Buyer Name',
    'Buyer Phone',
    'Fulfillment',
    'Batch Slot',
    'Location / Address',
    'Items',
    'Subtotal (RM)',
    'Delivery Fee (RM)',
    'Total (RM)',
    'Status',
  ];

  const rows = orders.map((order) => {
    const itemsSummary = order.items
      .map((i) => `${i.qty}x ${i.name}${i.custom_note ? ` (${i.custom_note})` : ''}`)
      .join('; ');
    return [
      order.id,
      `#${order.pickup_pin}`,
      order.created_at,
      order.buyer_name,
      order.buyer_phone,
      order.fulfillment_type,
      order.batch_slot,
      order.fulfillment_detail,
      itemsSummary,
      order.subtotal.toFixed(2),
      order.delivery_fee.toFixed(2),
      order.total_price.toFixed(2),
      order.status,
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
  tags: string[];
} {
  const lower = productName.toLowerCase();

  if (lower.includes('matcha') || lower.includes('latte') || lower.includes('teh') || lower.includes('iced')) {
    return {
      description:
        'Uji ceremonial grade matcha whisked to order with creamy oat or fresh milk over crystal ice.',
      price: '7.50',
      tags: ['Best Seller 🔥', 'Iced Cold'],
    };
  }
  if (lower.includes('brownie') || lower.includes('chocolate') || lower.includes('cookie')) {
    return {
      description:
        'Fudgy 70% dark chocolate bake topped with flaky sea salt crystals. Small campus batch.',
      price: '6.00',
      tags: ['Fresh Batch', 'Halal'],
    };
  }
  if (lower.includes('pastry') || lower.includes('cheesecake') || lower.includes('croissant') || lower.includes('box')) {
    return {
      description:
        'Flaky artisan campus pastry box baked golden every morning with pandan & cream butter.',
      price: '12.00',
      tags: ['Limited Drop ⚡', 'Halal'],
    };
  }
  if (lower.includes('tee') || lower.includes('shirt') || lower.includes('jacket') || lower.includes('vintage')) {
    return {
      description:
        'Curated 90s heavyweight cotton piece in crisp thrift condition. Freshly washed and steamed.',
      price: '22.00',
      tags: ['One-of-a-kind 👕'],
    };
  }
  if (lower.includes('notes') || lower.includes('calculus') || lower.includes('book') || lower.includes('exam')) {
    return {
      description:
        'Clean semester pass-down bundle with worked past-year exam tutorials and neat sticky tabs.',
      price: '15.00',
      tags: ['Exam Ready 📚'],
    };
  }
  if (lower.includes('mouse') || lower.includes('lamp') || lower.includes('tech') || lower.includes('usb')) {
    return {
      description:
        'Tested dorm study accessory in like-new working condition. Ready for instant campus meetup.',
      price: '28.00',
      tags: ['Like-New 🔋'],
    };
  }

  return {
    description:
      'Curated campus drop available for self-pickup or dorm delivery via DuitNow QR checkout.',
    price: '10.00',
    tags: ['Trending 🔥', 'Fresh Drop'],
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
