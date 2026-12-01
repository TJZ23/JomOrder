import test from 'node:test';
import assert from 'node:assert/strict';
import {
  adjustProductStock,
  buildWhatsAppUrl,
  computeCartSummary,
  computeSellerMetrics,
  filterStores,
  formatRM,
  isMalaysianStudentEmail,
  placeOrderTransition,
  slugifyStoreName,
  updateOrderStatusTransition,
} from './commerce';
import type { Order, Product, Store } from '../types/jomorder';

const sampleStore: Store = {
  id: 1,
  owner_id: 'seller-1',
  slug: 'sarah-kuih',
  store_name: "Sarah's Homemade Kuih",
  seller_name: 'Auntie Sarah',
  seller_phone: '60123456789',
  category: 'Food & Homemade',
  announcement: 'Fresh batch at 4pm',
  pickup_locations: ['Residential College Block B'],
  delivery_fee: 2.5,
  duitnow_qr_url: 'data:image/svg+xml;utf8,qr',
  is_open: true,
};

const sampleProducts: Product[] = [
  {
    id: 101,
    store_id: 1,
    name: 'Kuih Seri Muka',
    description: 'Pandan glutinous rice cake',
    price: 1.5,
    stock: 10,
    image_url: '/img1.jpg',
    is_available: true,
  },
  {
    id: 102,
    store_id: 1,
    name: 'Nasi Lemak Bungkus',
    description: 'Banana leaf coconut rice',
    price: 3.0,
    stock: 5,
    image_url: '/img2.jpg',
    is_available: true,
  },
];

test('formatRM formats numbers consistently with 2 decimal places', () => {
  assert.equal(formatRM(1.5), 'RM 1.50');
  assert.equal(formatRM(25), 'RM 25.00');
  assert.equal(formatRM(0), 'RM 0.00');
});

test('isMalaysianStudentEmail detects .edu.my domains accurately', () => {
  assert.equal(isMalaysianStudentEmail('ali@student.um.edu.my'), true);
  assert.equal(isMalaysianStudentEmail('HAFIZ@UPM.EDU.MY '), true);
  assert.equal(isMalaysianStudentEmail('sarah@jomorder.my'), false);
  assert.equal(isMalaysianStudentEmail('user@gmail.com'), false);
});

test('slugifyStoreName produces clean URL slugs', () => {
  assert.equal(slugifyStoreName("Sarah's Homemade Kuih & Nasi Lemak"), 'sarah-s-homemade-kuih-nasi-lemak');
});

test('computeCartSummary caps quantities at stock and applies delivery fee only for Delivery', () => {
  const pickup = computeCartSummary(sampleProducts, { 101: 2, 102: 99 }, 'Self-Pickup', 2.5);
  assert.equal(pickup.total_items, 7);
  assert.equal(pickup.subtotal, 18.0);
  assert.equal(pickup.delivery_fee, 0);
  assert.equal(pickup.total_price, 18.0);

  const delivery = computeCartSummary(sampleProducts, { 101: 2 }, 'Delivery', 2.5);
  assert.equal(delivery.subtotal, 3.0);
  assert.equal(delivery.delivery_fee, 2.5);
  assert.equal(delivery.total_price, 5.5);
});

test('placeOrderTransition deducts stock and creates a Pending Verification order', () => {
  const result = placeOrderTransition({
    store: sampleStore,
    buyerId: 'buyer-1',
    buyerName: 'Ali Ahmad',
    buyerPhone: '011-2233-445',
    pickupMethod: 'Delivery',
    pickupDetail: 'Block C Room 204',
    items: [
      { product_id: 101, name: 'Kuih Seri Muka', qty: 4, price: 1.5 },
      { product_id: 102, name: 'Nasi Lemak Bungkus', qty: 5, price: 3.0 },
    ],
    paymentProofUrl: 'data:image/png;base64,abc',
    orders: [],
    products: sampleProducts,
    nowIso: '2026-12-01T08:00:00.000Z',
  });

  assert.equal(result.newOrder.id, 1001);
  assert.equal(result.newOrder.buyer_phone, '60112233445');
  assert.equal(result.newOrder.subtotal, 21.0);
  assert.equal(result.newOrder.delivery_fee, 2.5);
  assert.equal(result.newOrder.total_price, 23.5);
  assert.equal(result.newOrder.status, 'Pending Verification');

  const p1 = result.products.find((p) => p.id === 101)!;
  const p2 = result.products.find((p) => p.id === 102)!;
  assert.equal(p1.stock, 6);
  assert.equal(p1.is_available, true);
  assert.equal(p2.stock, 0);
  assert.equal(p2.is_available, false);
});

test('updateOrderStatusTransition restores stock once when order is rejected', () => {
  const placed = placeOrderTransition({
    store: sampleStore,
    buyerId: 'buyer-1',
    buyerName: 'Ali Ahmad',
    buyerPhone: '60112233445',
    pickupMethod: 'Self-Pickup',
    pickupDetail: 'Residential College Block B',
    items: [{ product_id: 102, name: 'Nasi Lemak Bungkus', qty: 3, price: 3.0 }],
    paymentProofUrl: 'proof',
    orders: [],
    products: sampleProducts,
  });

  assert.equal(placed.products.find((p) => p.id === 102)!.stock, 2);

  const rejected = updateOrderStatusTransition({
    orderId: placed.newOrder.id,
    nextStatus: 'Rejected',
    orders: placed.orders,
    products: placed.products,
  });

  assert.equal(rejected.updatedOrder?.status, 'Rejected');
  assert.equal(rejected.products.find((p) => p.id === 102)!.stock, 5);

  // Rejecting an already rejected order must not double-restore stock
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

test('buildWhatsAppUrl encodes text and normalizes Malaysian phone numbers', () => {
  const url = buildWhatsAppUrl('+60 12-345 6789', 'Hi Sarah!');
  assert.equal(url, 'https://wa.me/60123456789?text=Hi%20Sarah!');
});

test('filterStores searches across store names, seller names, and product names', () => {
  const stores: Store[] = [
    sampleStore,
    {
      ...sampleStore,
      id: 2,
      store_name: 'Hafiz Dorm Clearance',
      seller_name: 'Hafiz Rahman',
      category: 'Preloved & Thrift',
      announcement: 'Textbooks & gadgets',
    },
  ];
  const products: Product[] = [
    ...sampleProducts,
    {
      id: 201,
      store_id: 2,
      name: 'Engineering Calculus Textbook',
      description: '8th Edition',
      price: 25,
      stock: 1,
      image_url: '/book.jpg',
      is_available: true,
    },
  ];

  assert.equal(filterStores(stores, products, 'nasi lemak', 'All').length, 1);
  assert.equal(filterStores(stores, products, 'calculus', 'All')[0].id, 2);
  assert.equal(filterStores(stores, products, '', 'Food & Homemade').length, 1);
});

test('computeSellerMetrics excludes Rejected orders from revenue', () => {
  const orders: Order[] = [
    {
      id: 1,
      store_id: 1,
      store_name: 'S1',
      buyer_id: 'b1',
      buyer_name: 'Ali',
      buyer_phone: '60112233445',
      pickup_method: 'Self-Pickup',
      pickup_detail: 'Block B',
      items: [],
      subtotal: 10,
      delivery_fee: 0,
      total_price: 10,
      payment_proof_url: '',
      status: 'Pending Verification',
      created_at: '2026-12-01T00:00:00Z',
    },
    {
      id: 2,
      store_id: 1,
      store_name: 'S1',
      buyer_id: 'b1',
      buyer_name: 'Ali',
      buyer_phone: '60112233445',
      pickup_method: 'Self-Pickup',
      pickup_detail: 'Block B',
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
  assert.equal(metrics.totalRevenue, 10);
  assert.equal(metrics.pendingCount, 1);
  assert.equal(metrics.totalProducts, 2);
});
