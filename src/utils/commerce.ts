import type {
  CartMap,
  Order,
  OrderItem,
  OrderStatus,
  PickupMethod,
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
      .replace(/^-+|-+$/g, '') || 'jomorder-shop'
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
  return `Hi ${order.buyer_name}, this is ${order.store_name} via JomOrder! Regarding your Order #${order.id} (${itemSummary} · ${formatRM(order.total_price)}): Your order status is currently "${order.status}".`;
}

export function buildBuyerOrderWhatsAppMessage(order: Order): string {
  const itemSummary = order.items.map((item) => `${item.qty}x ${item.name}`).join(', ');
  return `Hi ${order.store_name}! Checking on my JomOrder #${order.id} (${itemSummary} · ${formatRM(order.total_price)}). Thank you!`;
}

export interface CartSummary {
  items: OrderItem[];
  subtotal: number;
  delivery_fee: number;
  total_price: number;
  total_items: number;
}

export function computeCartSummary(
  storeProducts: Product[],
  cart: CartMap,
  pickupMethod: PickupMethod,
  storeDeliveryFee: number
): CartSummary {
  const items: OrderItem[] = [];
  let subtotal = 0;
  let total_items = 0;

  for (const product of storeProducts) {
    const rawQty = cart[product.id] ?? 0;
    const qty = Math.max(0, Math.min(rawQty, product.stock));
    if (qty > 0) {
      items.push({
        product_id: product.id,
        name: product.name,
        qty,
        price: product.price,
      });
      subtotal += product.price * qty;
      total_items += qty;
    }
  }

  const roundedSubtotal = Math.round(subtotal * 100) / 100;
  const delivery_fee = pickupMethod === 'Delivery' ? Math.round(storeDeliveryFee * 100) / 100 : 0;
  const total_price = Math.round((roundedSubtotal + delivery_fee) * 100) / 100;

  return {
    items,
    subtotal: roundedSubtotal,
    delivery_fee,
    total_price,
    total_items,
  };
}

export interface PlaceOrderInput {
  store: Store;
  buyerId: string;
  buyerName: string;
  buyerPhone: string;
  pickupMethod: PickupMethod;
  pickupDetail: string;
  items: OrderItem[];
  paymentProofUrl: string;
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
    pickupMethod,
    pickupDetail,
    items,
    paymentProofUrl,
    orders,
    products,
    nowIso,
  } = input;

  if (items.length === 0) {
    throw new Error('Cannot place an order with an empty cart.');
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
  const delivery_fee = pickupMethod === 'Delivery' ? Math.round(store.delivery_fee * 100) / 100 : 0;
  const total_price = Math.round((subtotal + delivery_fee) * 100) / 100;

  const nextId = orders.reduce((maxId, o) => Math.max(maxId, o.id), 1000) + 1;

  const newOrder: Order = {
    id: nextId,
    store_id: store.id,
    store_name: store.store_name,
    buyer_id: buyerId,
    buyer_name: buyerName.trim(),
    buyer_phone: normalizeMalaysianPhone(buyerPhone),
    pickup_method: pickupMethod,
    pickup_detail: pickupDetail.trim(),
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
