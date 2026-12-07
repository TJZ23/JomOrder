import test from 'node:test';
import assert from 'node:assert/strict';
import {
  TRANSLATIONS,
  translateOrderStatus,
  translateVendorType,
  translateWeekday,
} from '../data/i18n';
import {
  DAYS_SUN_TO_SAT,
  GOOGLE_PAY_URL,
  MALAYSIAN_EWALLETS,
  MALAYSIAN_FPX_BANKS,
  addMinutesToTime24,
  adjustProductStock,
  aggregateWeeklySales,
  buildGoogleMapsSearchUrl,
  buildGoogleSearchUrl,
  buildTelegramChannelText,
  buildWhatsAppBroadcastText,
  buildWhatsAppUrl,
  computeCampusLeaderboard,
  computeCartSummary,
  computeDynamicQueueEta,
  computePrepSheet,
  computeSellerMetrics,
  computeStoreDailyBreakdown,
  createDefaultWeeklySchedule,
  detectCardBrand,
  evaluateBuyerBadges,
  evaluateSellerBadges,
  extractBankAccountNumber,
  filterSellerOrders,
  filterStores,
  formatBreakReturnLabel,
  formatRM,
  formatWeeklyScheduleSummary,
  generateAiReceiptReport,
  generateOrdersCsv,
  getAllCampuses,
  getCampusShortName,
  getPreviousOrderStatus,
  getStoreWeeklyChartPoints,
  getTodayOperatingHoursLabel,
  getUniversitySector,
  isMalaysianStudentEmail,
  lookupOrdersByOrderOrPhone,
  placeOrderTransition,
  resolveStoreDisplayedBadge,
  resolveUserDisplayedBadge,
  slugifyStoreName,
  suggestProductDetails,
  updateOrderStatusTransition,
  validateCardExpiry,
  validateCardNumberLuhn,
} from './commerce';
import {
  deriveUniversityShortName,
  detectMalaysianUniversityAndSector,
  matchExistingCampusName,
  recommendMalaysianUniversities,
} from './universityLookup';
import type { Order, Product, Store, UserProfile } from '../types/jomorder';

const sampleStore: Store = {
  id: 1,
  owner_id: 'user-chloe',
  slug: 'chloe-fresh-matcha-bakes',
  store_name: "Chloe's Fresh Matcha & Bakes",
  seller_name: 'Chloe Tan',
  seller_phone: '60123456789',
  campus: 'Universiti Malaya (UM)',
  vendor_type: 'Student Merchant',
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

  assert.equal(translateOrderStatus('zh', 'Preparing'), '正在制作中');
  assert.equal(translateOrderStatus('bm', 'Ready for Pickup'), 'Sedia Diambil');
  assert.equal(translateVendorType('bm', 'Student Merchant'), 'Usahawan Pelajar');
  assert.equal(translateWeekday('zh', 'Fri', true), '五');
  assert.equal(translateWeekday('bm', 'Mon', false), 'Isn');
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

test('filterStores filters across campus, vendor_type, and search query', () => {
  const stores: Store[] = [
    sampleStore,
    {
      ...sampleStore,
      id: 2,
      store_name: 'Mak Cik Salmah Curry Puffs',
      campus: 'Universiti Teknologi MARA (UiTM)',
      vendor_type: 'Campus Partner / Cottage Business',
    },
  ];

  assert.equal(filterStores(stores, sampleProducts, '', 'Universiti Teknologi MARA (UiTM)', 'All').length, 1);
  assert.equal(filterStores(stores, sampleProducts, '', 'All', 'Campus Partner / Cottage Business')[0].id, 2);
  assert.equal(filterStores(stores, sampleProducts, 'matcha', 'Universiti Malaya (UM)', 'Student Merchant').length, 1);
});

test('aggregateWeeklySales, prep sheet, broadcast channels, AI report, and CSV work cleanly', () => {
  const weekly = aggregateWeeklySales([sampleStore], 'Universiti Malaya (UM)');
  assert.equal(weekly.length, 7);
  assert.equal(weekly.find((d) => d.day === 'Fri')?.amount_rm, 420);

  const orders: Order[] = [
    {
      id: 101,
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
  assert.ok(wa.includes('Ali Ahmad (Order #101)'));
  const tg = buildTelegramChannelText(sampleStore, sampleProducts);
  assert.ok(tg.includes('[Universiti Malaya (UM)]'));

  const ai = generateAiReceiptReport(orders[0]);
  assert.equal(ai.detected_amount, 15.0);
  assert.equal(ai.payment_channel, 'DuitNow QR');
  assert.match(ai.reference_no, /^DN-\d{6}$/);

  const csv = generateOrdersCsv(orders);
  assert.ok(csv.includes('Order ID'));
  assert.ok(csv.includes('Queue #'));
  assert.ok(csv.includes('#101'));

  assert.equal(lookupOrdersByOrderOrPhone(orders, '#101')[0]?.id, 101);
  assert.equal(lookupOrdersByOrderOrPhone(orders, '101')[0]?.id, 101);
  assert.equal(lookupOrdersByOrderOrPhone(orders, '60112233445').length, 1);
  assert.equal(filterSellerOrders(orders, 'Preparing', '101').length, 1);
  assert.equal(filterSellerOrders(orders, 'Preparing', '#101').length, 1);
  assert.equal(computeSellerMetrics(1, orders, sampleProducts).totalRevenue, 15.0);
  assert.equal(extractBankAccountNumber(sampleStore.bank_details), '164289001122');
  assert.equal(buildWhatsAppUrl('0123456789', 'Hi'), 'https://wa.me/60123456789?text=Hi');
  assert.equal(suggestProductDetails('Karipap Pusing').price, '6.00');
  assert.equal(adjustProductStock(sampleProducts, 102, -5, 'delta')[1].is_available, false);
});

test('campus pickup spots always default to the seller university and prevent cross-campus defaults', async () => {
  const { getCampusDefaultPickupSpots, resolveStorePickupLocations } = await import('./commerce');
  const utarSpots = getCampusDefaultPickupSpots('Universiti Tunku Abdul Rahman (UTAR)');
  assert.equal(utarSpots[0], 'UTAR KB Block Lobby');

  assert.deepEqual(
    resolveStorePickupLocations({
      campus: 'Universiti Sains Malaysia (USM)',
      pickup_locations: [],
    }),
    getCampusDefaultPickupSpots('Universiti Sains Malaysia (USM)')
  );

  assert.deepEqual(
    resolveStorePickupLocations({
      campus: 'Universiti Tunku Abdul Rahman (UTAR)',
      pickup_locations: ['7th College Block B Foyer', 'UM Central Library Steps'],
    }),
    getCampusDefaultPickupSpots('Universiti Tunku Abdul Rahman (UTAR)')
  );

  assert.deepEqual(
    resolveStorePickupLocations({
      campus: 'Universiti Malaya (UM)',
      pickup_locations: ['KK12 Cafe Entrance'],
    }),
    ['KK12 Cafe Entrance']
  );
});

test('computeCampusLeaderboard ranks universities by weekly GMV, active vendors, and queue orders', () => {
  const uitmStore: Store = {
    ...sampleStore,
    id: 2,
    owner_id: 'user-salmah',
    store_name: 'Mak Cik Salmah',
    campus: 'Universiti Teknologi MARA (UiTM)',
    weekly_sales: [
      { day: 'Mon', amount_rm: 300 },
      { day: 'Fri', amount_rm: 1800 },
    ],
  };

  const orders: Order[] = [
    {
      id: 101,
      store_id: 1,
      store_name: sampleStore.store_name,
      buyer_id: 'user-ali',
      buyer_name: 'Ali Ahmad',
      buyer_phone: '60112233445',
      pickup_spot: '7th College Block B Foyer',
      queue_number: 1,
      estimated_pickup_time: 'In 6 mins',
      items: [{ product_id: 101, name: 'Matcha', qty: 1, price: 7.5 }],
      total_price: 7.5,
      payment_proof_url: 'proof',
      status: 'Preparing',
      completed_by: null,
      created_at: '2026-12-01T08:00:00Z',
    },
  ];

  const leaderboard = computeCampusLeaderboard(
    [sampleStore, uitmStore],
    orders,
    ['Universiti Malaya (UM)', 'Universiti Teknologi MARA (UiTM)', 'Universiti Sains Malaysia (USM)']
  );

  assert.equal(leaderboard[0].short_name, 'UiTM');
  assert.equal(leaderboard[0].weekly_gmv_rm, 2100);
  assert.equal(leaderboard[1].short_name, 'UM');
  assert.equal(leaderboard[1].active_queue_orders, 1);
  assert.equal(leaderboard[2].short_name, 'USM');
  assert.equal(leaderboard[2].active_vendors, 0);
});

test('achievement title badges unlock based on order/RM milestones and respect show_badge toggle', () => {
  const buyerOrders: Order[] = [
    {
      id: 101,
      store_id: 1,
      store_name: sampleStore.store_name,
      buyer_id: 'user-ali',
      buyer_name: 'Ali Ahmad',
      buyer_phone: '60112233445',
      pickup_spot: '7th College Block B Foyer',
      queue_number: 1,
      estimated_pickup_time: 'In 6 mins',
      items: [{ product_id: 101, name: 'Matcha', qty: 3, price: 15 }],
      total_price: 45,
      payment_proof_url: 'proof',
      status: 'Completed',
      completed_by: 'buyer',
      created_at: '2026-12-01T08:00:00Z',
    },
  ];

  const buyerBadges = evaluateBuyerBadges('user-ali', buyerOrders);
  assert.equal(buyerBadges.find((b) => b.id === 'first_pickup')?.unlocked, true);
  assert.equal(buyerBadges.find((b) => b.id === 'regular_foodie')?.unlocked, true); // RM 45 >= 35
  assert.equal(buyerBadges.find((b) => b.id === 'campus_vip')?.unlocked, false);

  const sellerBadges = evaluateSellerBadges(sampleStore, buyerOrders);
  // sampleStore weekly_sales sum = 1675 -> unlocks rising_booth, crowd_favorite, top_campus_earner
  assert.equal(sellerBadges.find((b) => b.id === 'top_campus_earner')?.unlocked, true);
  assert.equal(sellerBadges.find((b) => b.id === 'cottage_champion')?.unlocked, false);

  // Storefront badge toggle & equipped badge selection
  assert.equal(resolveStoreDisplayedBadge(sampleStore, buyerOrders)?.id, 'top_campus_earner');
  assert.equal(
    resolveStoreDisplayedBadge({ ...sampleStore, equipped_badge_id: 'crowd_favorite' }, buyerOrders)?.id,
    'crowd_favorite'
  );
  assert.equal(resolveStoreDisplayedBadge({ ...sampleStore, show_badge: false }, buyerOrders), null);

  // User badge toggle & equipped badge selection
  const aliUser: UserProfile = {
    id: 'user-ali',
    email: 'ali@student.um.edu.my',
    full_name: 'Ali Ahmad',
    phone: '60112233445',
    role: 'buyer',
    campus: 'Universiti Malaya (UM)',
    is_verified: true,
    is_student: true,
    equipped_badge_id: 'first_pickup',
    show_badge: true,
    created_at: '2026-11-20T14:15:00.000Z',
  };
  assert.equal(resolveUserDisplayedBadge(aliUser, [sampleStore], buyerOrders)?.id, 'first_pickup');
  assert.equal(
    resolveUserDisplayedBadge({ ...aliUser, show_badge: false }, [sampleStore], buyerOrders),
    null
  );
});

test('computeStoreDailyBreakdown and getStoreWeeklyChartPoints reconcile live orders and daily order entries', () => {
  // 2026-12-01 is Tuesday ('Tue')
  const liveTueOrder: Order = {
    id: 101,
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
    created_at: '2026-12-01T08:10:00.000Z',
  };

  const tueBreakdown = computeStoreDailyBreakdown(sampleStore, [liveTueOrder], sampleProducts, 'Tue');
  assert.equal(tueBreakdown.day, 'Tue');
  assert.equal(tueBreakdown.total_rm, 210);
  assert.ok(tueBreakdown.orders.some((o) => o.is_live_order && o.id === 101));
  assert.ok(tueBreakdown.orders_count >= 2);
  assert.ok(tueBreakdown.units_sold >= 2);

  const chartPoints = getStoreWeeklyChartPoints(sampleStore, [liveTueOrder], sampleProducts);
  assert.equal(chartPoints.length, 7);
  assert.equal(chartPoints.find((p) => p.day === 'Fri')?.amount_rm, 420);
  assert.ok((chartPoints.find((p) => p.day === 'Fri')?.orders_count ?? 0) > 0);
});

test('getAllCampuses and getCampusShortName support newly added custom schools across leaderboard', () => {
  const tarumtStore: Store = {
    ...sampleStore,
    id: 99,
    store_name: 'TAR UMT Soy Pudding',
    campus: 'TAR UMT',
    weekly_sales: [{ day: 'Mon', amount_rm: 250 }],
  };

  const campuses = getAllCampuses([sampleStore, tarumtStore], ['Universiti Malaya (UM)']);
  assert.deepEqual(campuses, ['Universiti Malaya (UM)', 'TAR UMT']);
  assert.equal(getCampusShortName('TAR UMT'), 'TAR UMT');

  const leaderboard = computeCampusLeaderboard([sampleStore, tarumtStore], [], campuses);
  const tarEntry = leaderboard.find((entry) => entry.campus === 'TAR UMT');
  assert.ok(tarEntry);
  assert.equal(tarEntry.short_name, 'TAR UMT');
  assert.equal(tarEntry.weekly_gmv_rm, 250);
  assert.equal(tarEntry.active_vendors, 1);
});

test('all order statuses can return back to their previous status with proper stock and ETA restoration', () => {
  const placed = placeOrderTransition({
    store: sampleStore,
    buyerId: 'user-ali',
    buyerName: 'Ali Ahmad',
    buyerPhone: '60112233445',
    pickupSpot: '7th College Block B Foyer',
    items: [{ product_id: 102, name: 'Sea Salt Brownie Slab', qty: 2, price: 6.0 }],
    paymentProofUrl: 'proof',
    orders: [],
    products: sampleProducts,
    nowIso: '2026-12-01T08:00:00.000Z',
  });
  const orderId = placed.newOrder.id;
  const originalEta = placed.newOrder.estimated_pickup_time;
  assert.equal(placed.products.find((p) => p.id === 102)!.stock, 3);
  assert.equal(getPreviousOrderStatus(placed.newOrder), null);

  // Pending -> Preparing -> Ready for Pickup -> Completed
  const stepPrep = updateOrderStatusTransition({
    orderId,
    nextStatus: 'Preparing',
    orders: placed.orders,
    products: placed.products,
  });
  assert.equal(getPreviousOrderStatus(stepPrep.updatedOrder!), 'Pending Verification');

  const stepReady = updateOrderStatusTransition({
    orderId,
    nextStatus: 'Ready for Pickup',
    orders: stepPrep.orders,
    products: stepPrep.products,
  });
  assert.equal(stepReady.updatedOrder?.estimated_pickup_time, 'Ready Now');
  assert.equal(getPreviousOrderStatus(stepReady.updatedOrder!), 'Preparing');

  const stepDone = updateOrderStatusTransition({
    orderId,
    nextStatus: 'Completed',
    completedBy: 'seller',
    orders: stepReady.orders,
    products: stepReady.products,
  });
  assert.equal(stepDone.updatedOrder?.estimated_pickup_time, 'Collected');
  assert.equal(stepDone.updatedOrder?.completed_by, 'seller');
  assert.equal(getPreviousOrderStatus(stepDone.updatedOrder!), 'Ready for Pickup');

  // Completed -> Ready for Pickup
  const revertToReady = updateOrderStatusTransition({
    orderId,
    nextStatus: 'Ready for Pickup',
    orders: stepDone.orders,
    products: stepDone.products,
  });
  assert.equal(revertToReady.updatedOrder?.status, 'Ready for Pickup');
  assert.equal(revertToReady.updatedOrder?.completed_by, null);
  assert.equal(revertToReady.updatedOrder?.estimated_pickup_time, 'Ready Now');

  // Ready for Pickup -> Preparing
  const revertToPrep = updateOrderStatusTransition({
    orderId,
    nextStatus: 'Preparing',
    orders: revertToReady.orders,
    products: revertToReady.products,
  });
  assert.equal(revertToPrep.updatedOrder?.status, 'Preparing');
  assert.equal(revertToPrep.updatedOrder?.estimated_pickup_time, originalEta);

  // Preparing -> Pending Verification
  const revertToPending = updateOrderStatusTransition({
    orderId,
    nextStatus: 'Pending Verification',
    orders: revertToPrep.orders,
    products: revertToPrep.products,
  });
  assert.equal(revertToPending.updatedOrder?.status, 'Pending Verification');

  // Pending Verification -> Rejected (restores stock) -> Pending Verification (re-deducts stock)
  const rejected = updateOrderStatusTransition({
    orderId,
    nextStatus: 'Rejected',
    orders: revertToPending.orders,
    products: revertToPending.products,
  });
  assert.equal(rejected.products.find((p) => p.id === 102)!.stock, 5);
  assert.equal(getPreviousOrderStatus(rejected.updatedOrder!), 'Pending Verification');

  const restoredFromReject = updateOrderStatusTransition({
    orderId,
    nextStatus: getPreviousOrderStatus(rejected.updatedOrder!)!,
    orders: rejected.orders,
    products: rejected.products,
  });
  assert.equal(restoredFromReject.updatedOrder?.status, 'Pending Verification');
  assert.equal(restoredFromReject.products.find((p) => p.id === 102)!.stock, 3);
});

test('university verification helpers distinguish Malaysian public/private universities and match aliases', () => {
  assert.equal(getUniversitySector('Universiti Malaya (UM)'), 'public');
  assert.equal(getUniversitySector("Taylor's University"), 'private');
  assert.equal(
    getUniversitySector('Asia Pacific University of Technology & Innovation (APU)', [
      {
        name: 'Asia Pacific University of Technology & Innovation (APU)',
        short_name: 'APU',
        sector: 'private',
        logo_url: 'data:image/png;base64,abc',
        pickup_spots: ['APU Atrium'],
        added_at: '2026-12-03T10:00:00Z',
      },
    ]),
    'private'
  );

  assert.equal(
    matchExistingCampusName('ukm', ['Universiti Malaya (UM)', 'Universiti Kebangsaan Malaysia (UKM)']),
    'Universiti Kebangsaan Malaysia (UKM)'
  );
  assert.equal(deriveUniversityShortName('Universiti Malaysia Sarawak (UNIMAS)'), 'UNIMAS');

  const unimas = detectMalaysianUniversityAndSector(
    'Universiti Malaysia Sarawak',
    'Universiti Malaysia Sarawak (UNIMAS) is a public university in Kota Samarahan, Sarawak, Malaysia.'
  );
  assert.equal(unimas.isMalaysianUni, true);
  assert.equal(unimas.sector, 'public');

  const harvard = detectMalaysianUniversityAndSector(
    'Harvard University',
    'Harvard University is a private Ivy League research university in Cambridge, Massachusetts, United States.'
  );
  assert.equal(harvard.isMalaysianUni, false);

  // Fuzzy & multilingual university recommendations
  const uniklRecs = recommendMalaysianUniversities('unikl', []);
  assert.equal(uniklRecs[0]?.shortName, 'UniKL');

  const uniklTypoRecs = recommendMalaysianUniversities('unilk', []);
  assert.ok(uniklTypoRecs.some((r) => r.shortName === 'UniKL'));

  const southernRecs = recommendMalaysianUniversities('南方', []);
  assert.equal(southernRecs[0]?.officialName, 'Southern University College (SUC)');
  assert.equal(southernRecs[0]?.sector, 'private');

  // Already-existing universities are excluded from recommendations & sample matching
  const excludedRecs = recommendMalaysianUniversities('unikl', ['Universiti Kuala Lumpur (UniKL)']);
  assert.equal(excludedRecs.some((r) => r.shortName === 'UniKL'), false);
  assert.equal(
    matchExistingCampusName('INTI', ['INTI International University']),
    'INTI International University'
  );
  assert.equal(
    recommendMalaysianUniversities('INTI', ['INTI International University']).some(
      (r) => r.shortName === 'INTI'
    ),
    false
  );
});

test('weekly operating schedule (Sun-Sat) and break return time helpers format cleanly', () => {
  assert.deepEqual(DAYS_SUN_TO_SAT, ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']);

  const schedule = createDefaultWeeklySchedule({
    Sun: { is_open: true, open_time: '11:00', close_time: '15:00' },
    Fri: { is_open: false, open_time: '09:00', close_time: '18:00' },
  });
  const summaryEn = formatWeeklyScheduleSummary(schedule, 'en');
  assert.ok(summaryEn.includes('Sun 11:00 AM – 3:00 PM'));
  assert.ok(summaryEn.includes('Mon–Thu 9:00 AM – 6:00 PM'));
  assert.ok(!summaryEn.includes('Fri '));

  const fridaySample = new Date('2026-12-04T10:00:00');
  assert.equal(
    getTodayOperatingHoursLabel({ weekly_schedule: schedule }, 'en', fridaySample),
    'Today (Fri): Closed'
  );
  assert.equal(
    getTodayOperatingHoursLabel({ weekly_schedule: schedule }, 'zh', new Date('2026-12-06T10:00:00')),
    '今日（周日）：上午 11:00 – 下午 3:00'
  );

  assert.equal(addMinutesToTime24(30, new Date('2026-12-04T14:45:00')), '15:15');
  assert.equal(addMinutesToTime24(60, new Date('2026-12-04T23:30:00')), '00:30');

  assert.equal(formatBreakReturnLabel({ break_until: '15:00' }, 'en'), 'Back at 3:00 PM');
  assert.equal(formatBreakReturnLabel({ break_until: '15:00' }, 'bm'), 'Kembali pada 3:00 PTG');
  assert.equal(formatBreakReturnLabel({ break_until: '15:00' }, 'zh'), '下午 3:00 恢复营业');
  assert.equal(formatBreakReturnLabel({}, 'en'), '');
});

test('Google Maps pickup spot links and card Luhn/expiry validators work reliably', () => {
  const mapUrl = buildGoogleMapsSearchUrl('7th College Block B Foyer', 'Universiti Malaya (UM)');
  assert.equal(
    mapUrl,
    'https://www.google.com/maps/search/?api=1&query=7th%20College%20Block%20B%20Foyer%2C%20Universiti%20Malaya%20(UM)'
  );

  assert.equal(detectCardBrand('4532 0151 1283 0366'), 'Visa');
  assert.equal(detectCardBrand('5425 2334 3010 9903'), 'Mastercard');
  assert.equal(validateCardNumberLuhn('4532 0151 1283 0366'), true);
  assert.equal(validateCardNumberLuhn('4532 0151 1283 0367'), false);
  assert.equal(validateCardExpiry('12/28', new Date('2026-12-07T10:00:00')), true);
  assert.equal(validateCardExpiry('11/26', new Date('2026-12-07T10:00:00')), false);
  assert.equal(validateCardExpiry('13/28', new Date('2026-12-07T10:00:00')), false);

  assert.equal(GOOGLE_PAY_URL, 'https://pay.google.com/');
  assert.equal(
    buildGoogleSearchUrl('Maybank2u online banking'),
    'https://www.google.com/search?q=Maybank2u%20online%20banking'
  );
  assert.ok(MALAYSIAN_EWALLETS.every((w) => w.portalUrl.startsWith('https://')));
  assert.ok(MALAYSIAN_FPX_BANKS.every((b) => b.portalUrl.startsWith('https://')));
});
