import test from 'node:test';
import assert from 'node:assert/strict';
import { TRANSLATIONS } from '../data/i18n';
import {
  adjustProductStock,
  aggregateWeeklySales,
  buildTelegramChannelText,
  buildWhatsAppBroadcastText,
  buildWhatsAppUrl,
  computeCartSummary,
  computeDynamicQueueEta,
  computePrepSheet,
  computeSellerMetrics,
  extractBankAccountNumber,
  filterSellerOrders,
  filterStores,
  findExpressPinOrder,
  formatRM,
  generateAiReceiptReport,
  generateOrdersCsv,
  generatePickupPin,
  isMalaysianStudentEmail,
  lookupOrdersByPinOrPhone,
  placeOrderTransition,
  slugifyStoreName,
  suggestProductDetails,
  updateOrderStatusTransition,
} from './commerce';
import type { Order, Product, Store } from '../types/jomorder';

const sampleStore: Store = {
  id: 1,
  owner_id: 'user-chloe',
  slug: 'chloe-fresh-matcha-bakes',
  store_name: "Chloe's Fresh Matcha & Bakes",
  seller_name: 'Chloe Tan',
  seller_phone: '60123456789',
  campus: 'Universiti Malaya (UM)',
  vendor_type: 'Student Merchant',
  category: 'Campus Bites & Bakes',
  tagline: 'Whisked Uji matcha & brownies',
  announcement: 'Pickup at 7th College Block B Foyer',
  pickup_locations: ['7th College Block B Foyer', 'UM Central Library Steps'],
  base_prep_time_minutes: 8,
  duitnow_qr_url: 'data:image/svg+xml;utf8,qr',
  bank_details: 'Maybank 164289001122 - Chloe Tan',
  is_open: true,
  is_pro_member: true,
  weekly_sales: [
    { day: 'Mon', amount_rm: 140 },
    { day: 'Tue', amount_rm: 210 },
    { day: 'Wed', amount_rm: 340 },
    { day: 'Thu', amount_rm: 290 },
    { day: 'Fri', amount_rm: 420 },
    { day: 'Sat', amount_rm: 180 },
    { day: 'Sun', amount_rm: 95 },
  ],
  social_links: { instagram: '@chloebakes.um' },
};

const sampleProducts: Product[] = [
  {
    id: 101,
    store_id: 1,
    name: 'Iced Ceremonial Matcha Latte',
    description: 'Uji matcha over crystal ice',
    price: 7.5,
    stock: 10,
    prep_time_minutes: 4,
    image_url: '/img1.jpg',
    tags: ['Best Seller'],
    is_available: true,
  },
  {
    id: 102,
    store_id: 1,
    name: 'Sea Salt Brownie Slab',
    description: 'Dark chocolate sea salt brownie',
    price: 6.0,
    stock: 5,
    prep_time_minutes: 3,
    image_url: '/img2.jpg',
    tags: ['Fresh Batch', 'Halal'],
    is_available: true,
  },
];

test('tri-lingual i18n dictionary maintains 100% key parity across EN, BM, and ZH', () => {
  const enKeys = Object.keys(TRANSLATIONS.en).sort();
  const bmKeys = Object.keys(TRANSLATIONS.bm).sort();
  const zhKeys = Object.keys(TRANSLATIONS.zh).sort();

  assert.deepEqual(bmKeys, enKeys);
  assert.deepEqual(zhKeys, enKeys);
  for (const key of enKeys) {
    assert.ok(TRANSLATIONS.en[key as keyof typeof TRANSLATIONS.en].length > 0);
    assert.ok(TRANSLATIONS.bm[key as keyof typeof TRANSLATIONS.bm].length > 0);
    assert.ok(TRANSLATIONS.zh[key as keyof typeof TRANSLATIONS.zh].length > 0);
  }
});

test('formatRM, student email check, and slugify work cleanly', () => {
  assert.equal(formatRM(7.5), 'RM 7.50');
  assert.equal(isMalaysianStudentEmail('chloe@student.um.edu.my'), true);
  assert.equal(isMalaysianStudentEmail('hafiz@1utar.my'), true);
  assert.equal(isMalaysianStudentEmail('salmah@gmail.com'), false);
  assert.equal(slugifyStoreName("Chloe's Fresh Matcha"), 'chloe-s-fresh-matcha');
});

test('computeCartSummary calculates strict self-pickup subtotal without delivery fees', () => {
  const summary = computeCartSummary(
    sampleProducts,
    { 101: 2, 102: 1 },
    { 101: 'Less sweet' },
    8
  );
  assert.equal(summary.subtotal, 21.0);
  assert.equal(summary.total_price, 21.0);
  assert.equal(summary.total_items, 3);
  assert.equal(summary.order_prep_minutes, 11);
  assert.equal(summary.items[0].custom_note, 'Less sweet');
});

test('computeDynamicQueueEta adds remaining active queue prep time and new order prep time', () => {
  const existingOrders: Order[] = [
    {
      id: 101,
      pickup_pin: '4821',
      store_id: 1,
      store_name: sampleStore.store_name,
      buyer_id: 'user-ali',
      buyer_name: 'Ali Ahmad',
      buyer_phone: '60112233445',
      pickup_spot: '7th College Block B Foyer',
      queue_number: 1,
      estimated_pickup_time: 'In 6 mins',
      items: [{ product_id: 101, name: 'Iced Ceremonial Matcha Latte', qty: 1, price: 7.5 }],
      total_price: 7.5,
      payment_proof_url: 'proof',
      status: 'Preparing',
      completed_by: null,
      created_at: '2026-12-01T08:00:00Z',
    },
    {
      id: 102,
      pickup_pin: '8823',
      store_id: 1,
      store_name: sampleStore.store_name,
      buyer_id: 'guest',
      buyer_name: 'Marcus Tan',
      buyer_phone: '60138889900',
      pickup_spot: 'UM Central Library Steps',
      queue_number: 2,
      estimated_pickup_time: 'In 14 mins',
      items: [{ product_id: 101, name: 'Iced Ceremonial Matcha Latte', qty: 1, price: 7.5 }],
      total_price: 7.5,
      payment_proof_url: 'proof',
      status: 'Pending Verification',
      completed_by: null,
      created_at: '2026-12-01T08:02:00Z',
    },
  ];

  const eta = computeDynamicQueueEta({
    store: sampleStore,
    orders: existingOrders,
    products: sampleProducts,
    cartItems: [{ product_id: 101, name: 'Iced Ceremonial Matcha Latte', qty: 2, price: 7.5 }],
    nowDate: new Date('2026-12-01T08:30:00.000Z'),
  });

  // Preparing (ceil(8*0.6)=5) + Pending (8) + New Order (max(8, 2*4)=8) = 21 mins
  assert.equal(eta.queueNumber, 3);
  assert.equal(eta.activeQueueCount, 2);
  assert.equal(eta.remainingQueueMinutes, 13);
  assert.equal(eta.thisOrderPrepMinutes, 8);
  assert.equal(eta.totalWaitMinutes, 21);
  assert.match(eta.estimatedPickupString, /\(in 21 mins\)$/);
});

test('placeOrderTransition sets queue_number, ETA, completed_by: null, and deducts stock', () => {
  const result = placeOrderTransition({
    store: sampleStore,
    buyerId: 'guest',
    buyerName: 'Ali Ahmad',
    buyerPhone: '011-2233-445',
    pickupSpot: '7th College Block B Foyer',
    items: [
      {
        product_id: 101,
        name: 'Iced Ceremonial Matcha Latte',
        qty: 2,
        price: 7.5,
        custom_note: 'Less ice',
      },
    ],
    paymentProofUrl: 'data:image/png;base64,abc',
    orders: [],
    products: sampleProducts,
    nowIso: '2026-12-01T08:00:00.000Z',
  });

  assert.equal(result.newOrder.id, 104);
  assert.equal(result.newOrder.queue_number, 1);
  assert.equal(result.newOrder.completed_by, null);
  assert.equal(result.newOrder.pickup_spot, '7th College Block B Foyer');
  assert.equal(result.newOrder.total_price, 15.0);
  assert.equal(result.products.find((p) => p.id === 101)!.stock, 8);
});

test('updateOrderStatusTransition records completed_by buyer vs seller and restores stock on reject', () => {
  const placed = placeOrderTransition({
    store: sampleStore,
    buyerId: 'user-ali',
    buyerName: 'Ali Ahmad',
    buyerPhone: '60112233445',
    pickupSpot: '7th College Block B Foyer',
    items: [{ product_id: 102, name: 'Sea Salt Brownie Slab', qty: 3, price: 6.0 }],
    paymentProofUrl: 'proof',
    orders: [],
    products: sampleProducts,
  });

  const buyerDone = updateOrderStatusTransition({
    orderId: placed.newOrder.id,
    nextStatus: 'Completed',
    completedBy: 'buyer',
    orders: placed.orders,
    products: placed.products,
  });
  assert.equal(buyerDone.updatedOrder?.completed_by, 'buyer');

  const sellerDone = updateOrderStatusTransition({
    orderId: placed.newOrder.id,
    nextStatus: 'Completed',
    completedBy: 'seller',
    orders: placed.orders,
    products: placed.products,
  });
  assert.equal(sellerDone.updatedOrder?.completed_by, 'seller');

  const rejected = updateOrderStatusTransition({
    orderId: placed.newOrder.id,
    nextStatus: 'Rejected',
    orders: placed.orders,
    products: placed.products,
  });
  assert.equal(rejected.updatedOrder?.status, 'Rejected');
  assert.equal(rejected.products.find((p) => p.id === 102)!.stock, 5);
});

test('filterStores filters across campus, vendor_type, category, and search query', () => {
  const stores: Store[] = [
    sampleStore,
    {
      ...sampleStore,
      id: 2,
      store_name: 'Mak Cik Salmah Curry Puffs',
      campus: 'Universiti Teknologi MARA (UiTM)',
      vendor_type: 'Campus Partner / Cottage Business',
      category: 'Campus Bites & Bakes',
    },
  ];

  assert.equal(filterStores(stores, sampleProducts, '', 'All', 'Universiti Teknologi MARA (UiTM)', 'All').length, 1);
  assert.equal(filterStores(stores, sampleProducts, '', 'All', 'All', 'Campus Partner / Cottage Business')[0].id, 2);
  assert.equal(filterStores(stores, sampleProducts, 'matcha', 'All', 'Universiti Malaya (UM)', 'Student Merchant').length, 1);
});

test('aggregateWeeklySales, prep sheet, broadcast channels, AI report, and CSV work cleanly', () => {
  const weekly = aggregateWeeklySales([sampleStore], 'Universiti Malaya (UM)');
  assert.equal(weekly.length, 7);
  assert.equal(weekly.find((d) => d.day === 'Fri')?.amount_rm, 420);

  const orders: Order[] = [
    {
      id: 101,
      pickup_pin: '4821',
      store_id: 1,
      store_name: sampleStore.store_name,
      buyer_id: 'user-ali',
      buyer_name: 'Ali Ahmad',
      buyer_phone: '60112233445',
      pickup_spot: '7th College Block B Foyer',
      queue_number: 1,
      estimated_pickup_time: 'In 6 mins',
      items: [{ product_id: 101, name: 'Iced Ceremonial Matcha Latte', qty: 2, price: 7.5 }],
      total_price: 15.0,
      payment_proof_url: 'proof',
      status: 'Preparing',
      completed_by: null,
      created_at: '2026-12-01T08:00:00Z',
    },
  ];

  const prep = computePrepSheet(orders, 1);
  assert.equal(prep[0].total_qty, 2);

  const wa = buildWhatsAppBroadcastText(sampleStore, orders);
  assert.ok(wa.includes('Ali Ahmad (#4821)'));
  const tg = buildTelegramChannelText(sampleStore, sampleProducts);
  assert.ok(tg.includes('[Universiti Malaya (UM)]'));

  const ai = generateAiReceiptReport(orders[0]);
  assert.equal(ai.detected_amount, 15.0);
  assert.equal(ai.payment_channel, 'DuitNow QR');
  assert.match(ai.reference_no, /^DN-\d{6}$/);

  const csv = generateOrdersCsv(orders);
  assert.ok(csv.includes('Queue #'));
  assert.ok(csv.includes('#4821'));

  assert.equal(findExpressPinOrder(orders, '4821')?.id, 101);
  assert.equal(lookupOrdersByPinOrPhone(orders, '60112233445').length, 1);
  assert.equal(filterSellerOrders(orders, 'Preparing', '4821').length, 1);
  assert.equal(computeSellerMetrics(1, orders, sampleProducts).totalRevenue, 15.0);
  assert.equal(extractBankAccountNumber(sampleStore.bank_details), '164289001122');
  assert.equal(buildWhatsAppUrl('0123456789', 'Hi'), 'https://wa.me/60123456789?text=Hi');
  assert.match(generatePickupPin(orders), /^\d{4}$/);
  assert.equal(suggestProductDetails('Karipap Pusing').price, '6.00');
  assert.equal(adjustProductStock(sampleProducts, 102, -5, 'delta')[1].is_available, false);
});

test('campus pickup spots always default to the seller university and prevent cross-campus defaults', async () => {
  const { getCampusDefaultPickupSpots, resolveStorePickupLocations } = await import('./commerce');
  const utarSpots = getCampusDefaultPickupSpots('Universiti Tunku Abdul Rahman (UTAR)');
  assert.equal(utarSpots[0], 'UTAR KB Block Lobby');

  // Empty locations fall back to seller campus defaults
  assert.deepEqual(
    resolveStorePickupLocations({
      campus: 'Universiti Sains Malaysia (USM)',
      pickup_locations: [],
    }),
    getCampusDefaultPickupSpots('Universiti Sains Malaysia (USM)')
  );

  // If a UTAR store accidentally had UM default spots, resolve to UTAR spots
  assert.deepEqual(
    resolveStorePickupLocations({
      campus: 'Universiti Tunku Abdul Rahman (UTAR)',
      pickup_locations: ['7th College Block B Foyer', 'UM Central Library Steps'],
    }),
    getCampusDefaultPickupSpots('Universiti Tunku Abdul Rahman (UTAR)')
  );

  // Custom seller-entered spot for their campus is preserved
  assert.deepEqual(
    resolveStorePickupLocations({
      campus: 'Universiti Malaya (UM)',
      pickup_locations: ['KK12 Cafe Entrance'],
    }),
    ['KK12 Cafe Entrance']
  );
});
