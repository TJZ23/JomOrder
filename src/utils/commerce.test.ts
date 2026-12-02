import test from 'node:test';
import assert from 'node:assert/strict';
import {
  adjustProductStock,
  buildWhatsAppBroadcastText,
  buildWhatsAppUrl,
  computeCartSummary,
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
  slug: 'chloe-matcha-bakes',
  store_name: "Chloe's Matcha & Artisan Bakes",
  seller_name: 'Chloe Tan',
  seller_phone: '60123456789',
  category: 'Campus Bites & Bakes',
  tagline: 'Small batch matcha treats & brownies',
  announcement: 'Today 4:30 PM drop live',
  pickup_locations: ['7th College Block B Foyer'],
  drop_batches: ['Today 4:30 PM (Dorm Drop)', 'Tomorrow 9:00 AM (Library Meetup)'],
  delivery_fee: 1.5,
  free_delivery_threshold: 18,
  duitnow_qr_url: 'data:image/svg+xml;utf8,qr',
  bank_details: 'Maybank 164289001122 - Chloe Studio',
  is_open: true,
  instagram_handle: '@chloebakes.kl',
};

const sampleProducts: Product[] = [
  {
    id: 101,
    store_id: 1,
    name: 'Iced Ceremonial Matcha Latte',
    description: 'Uji matcha over crystal ice',
    price: 7.5,
    stock: 10,
    image_url: '/img1.jpg',
    tags: ['Best Seller 🔥'],
    is_available: true,
  },
  {
    id: 102,
    store_id: 1,
    name: 'Valrhona Sea Salt Brownie Bar',
    description: 'Dark chocolate sea salt brownie',
    price: 6.0,
    stock: 5,
    image_url: '/img2.jpg',
    tags: ['Fresh Batch', 'Halal'],
    is_available: true,
  },
];

test('formatRM formats numbers consistently with 2 decimal places', () => {
  assert.equal(formatRM(7.5), 'RM 7.50');
  assert.equal(formatRM(18), 'RM 18.00');
  assert.equal(formatRM(0), 'RM 0.00');
});

test('isMalaysianStudentEmail detects .edu.my domains accurately', () => {
  assert.equal(isMalaysianStudentEmail('chloe@student.um.edu.my'), true);
  assert.equal(isMalaysianStudentEmail('HAFIZ@UPM.EDU.MY '), true);
  assert.equal(isMalaysianStudentEmail('user@gmail.com'), false);
});

test('slugifyStoreName produces clean URL slugs', () => {
  assert.equal(
    slugifyStoreName("Chloe's Matcha & Artisan Bakes"),
    'chloe-s-matcha-artisan-bakes'
  );
});

test('computeCartSummary caps quantities, attaches custom_note, and unlocks free delivery at threshold', () => {
  const underThreshold = computeCartSummary(
    sampleProducts,
    { 101: 1 },
    'Dorm Delivery',
    1.5,
    { 101: 'Less sweet' },
    18
  );
  assert.equal(underThreshold.subtotal, 7.5);
  assert.equal(underThreshold.delivery_fee, 1.5);
  assert.equal(underThreshold.total_price, 9.0);
  assert.equal(underThreshold.free_delivery_unlocked, false);
  assert.equal(underThreshold.amount_to_free_delivery, 10.5);
  assert.equal(underThreshold.items[0].custom_note, 'Less sweet');

  const unlocked = computeCartSummary(sampleProducts, { 101: 2, 102: 1 }, 'Dorm Delivery', 1.5, {}, 18);
  assert.equal(unlocked.subtotal, 21.0);
  assert.equal(unlocked.delivery_fee, 0);
  assert.equal(unlocked.total_price, 21.0);
  assert.equal(unlocked.free_delivery_unlocked, true);
  assert.equal(unlocked.amount_to_free_delivery, 0);
});

test('placeOrderTransition deducts stock, generates 4-digit PIN, and stores batch slot', () => {
  const result = placeOrderTransition({
    store: sampleStore,
    buyerId: 'guest',
    buyerName: 'Ali Ahmad',
    buyerPhone: '011-2233-445',
    fulfillmentType: 'Dorm Delivery',
    fulfillmentDetail: '7th College Block C Room 204',
    batchSlot: 'Today 4:30 PM (Dorm Drop)',
    items: [
      {
        product_id: 101,
        name: 'Iced Ceremonial Matcha Latte',
        qty: 2,
        price: 7.5,
        custom_note: 'Less ice',
      },
      { product_id: 102, name: 'Valrhona Sea Salt Brownie Bar', qty: 1, price: 6.0 },
    ],
    paymentProofUrl: 'data:image/png;base64,abc',
    orders: [],
    products: sampleProducts,
    nowIso: '2026-12-01T08:00:00.000Z',
  });

  assert.equal(result.newOrder.id, 1044);
  assert.match(result.newOrder.pickup_pin, /^\d{4}$/);
  assert.equal(result.newOrder.batch_slot, 'Today 4:30 PM (Dorm Drop)');
  assert.equal(result.newOrder.items[0].custom_note, 'Less ice');
  assert.equal(result.newOrder.subtotal, 21.0);
  assert.equal(result.newOrder.delivery_fee, 0);
  assert.equal(result.newOrder.total_price, 21.0);
  assert.equal(result.newOrder.status, 'Pending Verification');

  const p1 = result.products.find((p) => p.id === 101)!;
  assert.equal(p1.stock, 8);
});

test('updateOrderStatusTransition restores stock once when order is rejected', () => {
  const placed = placeOrderTransition({
    store: sampleStore,
    buyerId: 'user-ali',
    buyerName: 'Ali Ahmad',
    buyerPhone: '60112233445',
    fulfillmentType: 'Self-Pickup',
    fulfillmentDetail: '7th College Block B Foyer',
    batchSlot: 'Today 4:30 PM (Dorm Drop)',
    items: [{ product_id: 102, name: 'Valrhona Sea Salt Brownie Bar', qty: 3, price: 6.0 }],
    paymentProofUrl: 'proof',
    orders: [],
    products: sampleProducts,
  });

  const rejected = updateOrderStatusTransition({
    orderId: placed.newOrder.id,
    nextStatus: 'Rejected',
    orders: placed.orders,
    products: placed.products,
  });

  assert.equal(rejected.updatedOrder?.status, 'Rejected');
  assert.equal(rejected.products.find((p) => p.id === 102)!.stock, 5);

  const rejectedAgain = updateOrderStatusTransition({
    orderId: placed.newOrder.id,
    nextStatus: 'Rejected',
    orders: rejected.orders,
    products: rejected.products,
  });
  assert.equal(rejectedAgain.products.find((p) => p.id === 102)!.stock, 5);
});

test('adjustProductStock clamps at zero and toggles is_available', () => {
  let next = adjustProductStock(sampleProducts, 102, -10, 'delta');
  assert.equal(next.find((p) => p.id === 102)!.stock, 0);
  assert.equal(next.find((p) => p.id === 102)!.is_available, false);

  next = adjustProductStock(next, 102, 10, 'delta');
  assert.equal(next.find((p) => p.id === 102)!.stock, 10);
  assert.equal(next.find((p) => p.id === 102)!.is_available, true);
});

test('buildWhatsAppUrl and extractBankAccountNumber behave accurately', () => {
  const url = buildWhatsAppUrl('+60 12-345 6789', 'Hi Chloe!');
  assert.equal(url, 'https://wa.me/60123456789?text=Hi%20Chloe!');
  assert.equal(extractBankAccountNumber('Maybank 164289001122 - Chloe Studio'), '164289001122');
});

test('filterStores searches across store names, taglines, and product names', () => {
  const stores: Store[] = [
    sampleStore,
    {
      ...sampleStore,
      id: 2,
      store_name: "Hafiz's Thrift Lab",
      seller_name: 'Hafiz Rahman',
      category: 'Thrift & Vintage',
      tagline: '90s vintage tees & gadgets',
      announcement: 'Textbooks & gadgets',
    },
  ];
  const products: Product[] = [
    ...sampleProducts,
    {
      id: 201,
      store_id: 2,
      name: 'Vintage Oversized Graphic Tee',
      description: 'Heavyweight cotton',
      price: 22,
      stock: 1,
      image_url: '/tee.jpg',
      tags: ['One-of-a-kind 👕'],
      is_available: true,
    },
  ];

  assert.equal(filterStores(stores, products, 'matcha', 'All').length, 1);
  assert.equal(filterStores(stores, products, 'vintage', 'All')[0].id, 2);
  assert.equal(filterStores(stores, products, '', 'Campus Bites & Bakes').length, 1);
});

test('computeSellerMetrics excludes Rejected orders from revenue', () => {
  const orders: Order[] = [
    {
      id: 1042,
      pickup_pin: '4821',
      store_id: 1,
      store_name: 'S1',
      buyer_id: 'b1',
      buyer_name: 'Ali',
      buyer_phone: '60112233445',
      fulfillment_type: 'Self-Pickup',
      fulfillment_detail: 'Block B',
      batch_slot: 'Today 4:30 PM',
      items: [],
      subtotal: 13.5,
      delivery_fee: 0,
      total_price: 13.5,
      payment_proof_url: '',
      status: 'Pending Verification',
      created_at: '2026-12-01T00:00:00Z',
    },
    {
      id: 1043,
      pickup_pin: '9012',
      store_id: 1,
      store_name: 'S1',
      buyer_id: 'b1',
      buyer_name: 'Ali',
      buyer_phone: '60112233445',
      fulfillment_type: 'Self-Pickup',
      fulfillment_detail: 'Block B',
      batch_slot: 'Today 4:30 PM',
      items: [],
      subtotal: 20,
      delivery_fee: 0,
      total_price: 20,
      payment_proof_url: '',
      status: 'Rejected',
      created_at: '2026-12-01T00:00:00Z',
    },
  ];
  const metrics = computeSellerMetrics(1, orders, sampleProducts);
  assert.equal(metrics.totalRevenue, 13.5);
  assert.equal(metrics.pendingCount, 1);
  assert.equal(metrics.totalProducts, 2);
});

test('computePrepSheet aggregates active orders and excludes Completed/Rejected', () => {
  const orders: Order[] = [
    {
      id: 1,
      pickup_pin: '4821',
      store_id: 1,
      store_name: 'S1',
      buyer_id: 'b1',
      buyer_name: 'Ali',
      buyer_phone: '60112233445',
      fulfillment_type: 'Self-Pickup',
      fulfillment_detail: 'Block B',
      batch_slot: 'Today 4:30 PM',
      items: [
        {
          product_id: 101,
          name: 'Iced Ceremonial Matcha Latte',
          qty: 2,
          price: 7.5,
          custom_note: 'Less sweet',
        },
      ],
      subtotal: 15,
      delivery_fee: 0,
      total_price: 15,
      payment_proof_url: '',
      status: 'Pending Verification',
      created_at: '2026-12-01T00:00:00Z',
    },
    {
      id: 2,
      pickup_pin: '7392',
      store_id: 1,
      store_name: 'S1',
      buyer_id: 'b2',
      buyer_name: 'Nurul',
      buyer_phone: '60112233446',
      fulfillment_type: 'Dorm Delivery',
      fulfillment_detail: 'Block C',
      batch_slot: 'Today 4:30 PM',
      items: [{ product_id: 101, name: 'Iced Ceremonial Matcha Latte', qty: 3, price: 7.5 }],
      subtotal: 22.5,
      delivery_fee: 0,
      total_price: 22.5,
      payment_proof_url: '',
      status: 'Preparing Order',
      created_at: '2026-12-01T00:00:00Z',
    },
    {
      id: 3,
      pickup_pin: '9184',
      store_id: 1,
      store_name: 'S1',
      buyer_id: 'b3',
      buyer_name: 'Marcus',
      buyer_phone: '60112233447',
      fulfillment_type: 'Self-Pickup',
      fulfillment_detail: 'Block B',
      batch_slot: 'Today 4:30 PM',
      items: [{ product_id: 101, name: 'Iced Ceremonial Matcha Latte', qty: 4, price: 7.5 }],
      subtotal: 30,
      delivery_fee: 0,
      total_price: 30,
      payment_proof_url: '',
      status: 'Completed',
      created_at: '2026-12-01T00:00:00Z',
    },
  ];

  const prep = computePrepSheet(orders, 1);
  assert.equal(prep.length, 1);
  assert.equal(prep[0].total_qty, 5);
  assert.equal(prep[0].order_count, 2);
  assert.deepEqual(prep[0].notes, ['#4821: Less sweet']);
});

test('filterSellerOrders, findExpressPinOrder, lookupOrdersByPinOrPhone, broadcast, AI scan, and CSV work cleanly', () => {
  const orders: Order[] = [
    {
      id: 1042,
      pickup_pin: '4821',
      store_id: 1,
      store_name: "Chloe's Matcha & Artisan Bakes",
      buyer_id: 'user-ali',
      buyer_name: 'Ali Ahmad',
      buyer_phone: '60112233445',
      fulfillment_type: 'Self-Pickup',
      fulfillment_detail: '7th College Block B Foyer',
      batch_slot: 'Today 4:30 PM (Dorm Drop)',
      items: [{ product_id: 101, name: 'Iced Ceremonial Matcha Latte', qty: 1, price: 7.5 }],
      subtotal: 7.5,
      delivery_fee: 0,
      total_price: 7.5,
      payment_proof_url: '',
      status: 'Pending Verification',
      created_at: '2026-12-01T00:00:00Z',
    },
  ];

  assert.equal(filterSellerOrders(orders, 'All', '#4821').length, 1);
  assert.equal(findExpressPinOrder(orders, '4821')?.id, 1042);
  assert.equal(lookupOrdersByPinOrPhone(orders, '60112233445').length, 1);

  const broadcast = buildWhatsAppBroadcastText(sampleStore, orders);
  assert.ok(broadcast.includes('Ali Ahmad (#4821)'));
  assert.ok(broadcast.includes('https://jomorder.my/s/chloe-matcha-bakes'));

  const ai = generateAiReceiptReport(orders[0]);
  assert.equal(ai.detected_amount, 7.5);
  assert.equal(ai.is_amount_match, true);
  assert.equal(ai.confidence_score, 99.2);
  assert.match(ai.reference_no, /^DN-\d{8}$/);

  const pin = generatePickupPin(orders);
  assert.match(pin, /^\d{4}$/);
  assert.notEqual(pin, '4821');

  const csv = generateOrdersCsv(orders);
  assert.ok(csv.includes('#4821'));

  const suggested = suggestProductDetails('Matcha Latte');
  assert.equal(suggested.price, '7.50');
});
