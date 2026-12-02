import type { Order, Product, Review, Store, UserProfile } from '../types/jomorder';
import {
  BROWNIE_BAR_ARTWORK,
  MATCHA_LATTE_ARTWORK,
  PANDAN_CHEESECAKE_ARTWORK,
  TEXTBOOK_ARTWORK,
  VINTAGE_TEE_ARTWORK,
  WIRELESS_MOUSE_ARTWORK,
  generateDuitNowQrDataUrl,
  generateSampleReceiptDataUrl,
} from './svgAssets';

export const HERO_BANNER_IMAGE = '/src/assets/images/hero_campus_market_1796141203855.jpg';

export const SEED_USERS: UserProfile[] = [
  {
    id: 'user-chloe',
    email: 'chloe@student.um.edu.my',
    password: 'password123',
    full_name: 'Chloe Tan',
    phone: '60123456789',
    role: 'seller',
    is_verified: true,
    is_student_email: true,
    university: 'Universiti Malaya',
    created_at: '2026-11-15T09:00:00.000Z',
  },
  {
    id: 'user-hafiz',
    email: 'hafiz@student.um.edu.my',
    password: 'password123',
    full_name: 'Hafiz Rahman',
    phone: '60198765432',
    role: 'seller',
    is_verified: true,
    is_student_email: true,
    university: 'Universiti Malaya',
    created_at: '2026-11-18T11:30:00.000Z',
  },
  {
    id: 'user-ali',
    email: 'ali@student.um.edu.my',
    password: 'password123',
    full_name: 'Ali Ahmad',
    phone: '60112233445',
    role: 'buyer',
    is_verified: true,
    is_student_email: true,
    university: 'Universiti Malaya',
    created_at: '2026-11-20T14:15:00.000Z',
  },
];

export const SEED_STORES: Store[] = [
  {
    id: 1,
    owner_id: 'user-chloe',
    slug: 'chloe-matcha-bakes',
    store_name: "Chloe's Matcha & Artisan Bakes",
    seller_name: 'Chloe Tan',
    seller_phone: '60123456789',
    category: 'Campus Bites & Bakes',
    tagline: 'Small batch matcha treats & fudgy brownies baked fresh daily in 7th College.',
    announcement:
      'Today 4:30 PM Dorm Drop is LIVE! Free dorm delivery for orders above RM 18.00.',
    pickup_locations: ['7th College Block B Foyer', 'UM Central Library Bench', 'KK5 Main Gate'],
    drop_batches: [
      'Today 4:30 PM (Dorm Drop)',
      'Tomorrow 9:00 AM (Library Meetup)',
      'Flexible Meetup',
    ],
    delivery_fee: 1.5,
    free_delivery_threshold: 18.0,
    duitnow_qr_url: generateDuitNowQrDataUrl("Chloe's Matcha & Bakes", 'MY-CHLOE-0701'),
    bank_details: 'Maybank 164289001122 - Chloe Studio',
    is_open: true,
    instagram_handle: '@chloebakes.kl',
  },
  {
    id: 2,
    owner_id: 'user-hafiz',
    slug: 'hafiz-thrift-tech',
    store_name: "Hafiz's Thrift Lab & Tech Locker",
    seller_name: 'Hafiz Rahman',
    seller_phone: '60198765432',
    category: 'Thrift & Vintage',
    tagline: 'Curated 90s vintage tees, dorm essentials, and semester textbook pass-downs.',
    announcement:
      'Final semester drop! 1-of-1 curated vintage pieces and exam-ready engineering notes.',
    pickup_locations: ['KK12 Lobby Desk', 'Student Pavilion Counter 2'],
    drop_batches: [
      'Today 6:00 PM (Evening Meetup)',
      'Tomorrow 1:00 PM (Lunch Slot)',
      'Flexible Meetup',
    ],
    delivery_fee: 2.5,
    free_delivery_threshold: 35.0,
    duitnow_qr_url: generateDuitNowQrDataUrl("Hafiz's Thrift Lab", 'MY-HAFIZ-1204'),
    bank_details: 'CIMB 761234008891 - Hafiz Rahman',
    is_open: true,
    instagram_handle: '@hafiz.thriftlab',
  },
];

export const SEED_PRODUCTS: Product[] = [
  {
    id: 101,
    store_id: 1,
    name: 'Iced Ceremonial Matcha Latte',
    description:
      'Uji ceremonial grade matcha whisked to order with creamy oat or fresh milk over crystal ice.',
    price: 7.5,
    stock: 18,
    image_url: MATCHA_LATTE_ARTWORK,
    tags: ['Best Seller 🔥', 'Iced Cold'],
    is_available: true,
  },
  {
    id: 102,
    store_id: 1,
    name: 'Valrhona Sea Salt Brownie Bar',
    description:
      'Fudgy 70% dark chocolate brownie topped with flaky Maldon sea salt crystals.',
    price: 6.0,
    stock: 14,
    image_url: BROWNIE_BAR_ARTWORK,
    tags: ['Fresh Batch', 'Halal'],
    is_available: true,
  },
  {
    id: 103,
    store_id: 1,
    name: 'Pandan Burnt Cheesecake Slice',
    description:
      'Caramelized Basque cheesecake infused with fresh pandan leaf extract and creamy center.',
    price: 8.5,
    stock: 8,
    image_url: PANDAN_CHEESECAKE_ARTWORK,
    tags: ['Limited Drop ⚡'],
    is_available: true,
  },
  {
    id: 201,
    store_id: 2,
    name: 'Vintage Oversized Graphic Tee (L)',
    description:
      'Boxy 90s heavyweight cotton tee in washed charcoal. Freshly laundered and steamed.',
    price: 22.0,
    stock: 1,
    image_url: VINTAGE_TEE_ARTWORK,
    tags: ['One-of-a-kind 👕'],
    is_available: true,
  },
  {
    id: 202,
    store_id: 2,
    name: 'Logitech Silent Wireless Mouse',
    description:
      'Whisper-quiet clicks for library study marathons. Includes USB receiver and fresh AA battery.',
    price: 32.0,
    stock: 1,
    image_url: WIRELESS_MOUSE_ARTWORK,
    tags: ['Like-New 🔋'],
    is_available: true,
  },
  {
    id: 203,
    store_id: 2,
    name: 'Calculus & Linear Algebra Notes (Hardcover)',
    description:
      'Clean semester pass-down bundle with worked past-year exam tutorials and sticky tabs.',
    price: 15.0,
    stock: 2,
    image_url: TEXTBOOK_ARTWORK,
    tags: ['Exam Ready 📚'],
    is_available: true,
  },
];

export const SEED_ORDERS: Order[] = [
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
    items: [
      {
        product_id: 101,
        name: 'Iced Ceremonial Matcha Latte',
        qty: 1,
        price: 7.5,
        custom_note: 'Less sweet please',
      },
      {
        product_id: 102,
        name: 'Valrhona Sea Salt Brownie Bar',
        qty: 1,
        price: 6.0,
      },
    ],
    subtotal: 13.5,
    delivery_fee: 0,
    total_price: 13.5,
    payment_proof_url: generateSampleReceiptDataUrl(
      'RM 13.50',
      'DN261201-4821',
      "Chloe's Matcha & Bakes"
    ),
    status: 'Pending Verification',
    created_at: '2026-12-01T08:10:00.000Z',
  },
  {
    id: 1043,
    pickup_pin: '7392',
    store_id: 1,
    store_name: "Chloe's Matcha & Artisan Bakes",
    buyer_id: 'guest-60134455667',
    buyer_name: 'Nurul Iman',
    buyer_phone: '60134455667',
    fulfillment_type: 'Dorm Delivery',
    fulfillment_detail: '7th College Block C, Room 308',
    batch_slot: 'Today 4:30 PM (Dorm Drop)',
    items: [
      {
        product_id: 103,
        name: 'Pandan Burnt Cheesecake Slice',
        qty: 1,
        price: 8.5,
        custom_note: 'Wrap as gift',
      },
    ],
    subtotal: 8.5,
    delivery_fee: 1.5,
    total_price: 10.0,
    payment_proof_url: generateSampleReceiptDataUrl(
      'RM 10.00',
      'DN261201-7392',
      "Chloe's Matcha & Bakes"
    ),
    status: 'Preparing Order',
    ai_scan_result: {
      detected_amount: 10.0,
      is_amount_match: true,
      reference_no: 'DN-26120173',
      payment_channel: 'DuitNow QR / MAE / TNG',
      confidence_score: 99.2,
    },
    created_at: '2026-12-01T07:45:00.000Z',
  },
  {
    id: 1040,
    pickup_pin: '9184',
    store_id: 2,
    store_name: "Hafiz's Thrift Lab & Tech Locker",
    buyer_id: 'guest-60178899001',
    buyer_name: 'Marcus Lee',
    buyer_phone: '60178899001',
    fulfillment_type: 'Self-Pickup',
    fulfillment_detail: 'KK12 Lobby Desk',
    batch_slot: 'Today 6:00 PM (Evening Meetup)',
    items: [
      {
        product_id: 201,
        name: 'Vintage Oversized Graphic Tee (L)',
        qty: 1,
        price: 22.0,
      },
    ],
    subtotal: 22.0,
    delivery_fee: 0,
    total_price: 22.0,
    payment_proof_url: generateSampleReceiptDataUrl(
      'RM 22.00',
      'DN261130-9184',
      "Hafiz's Thrift Lab"
    ),
    status: 'Completed',
    ai_scan_result: {
      detected_amount: 22.0,
      is_amount_match: true,
      reference_no: 'DN-26113091',
      payment_channel: 'DuitNow QR / MAE / TNG',
      confidence_score: 99.2,
    },
    has_review: true,
    created_at: '2026-11-30T16:20:00.000Z',
  },
];

export const SEED_REVIEWS: Review[] = [
  {
    id: 1,
    store_id: 2,
    order_id: 1040,
    buyer_name: 'Marcus Lee',
    rating: 5,
    comment:
      'Picked up the 90s Vintage Tee at KK12 Lobby with PIN #9184 in 10 seconds! Zero fading and fits oversized perfectly.',
    photo_url: VINTAGE_TEE_ARTWORK,
    created_at: '2026-11-30T18:30:00.000Z',
  },
  {
    id: 2,
    store_id: 1,
    order_id: 1038,
    buyer_name: 'Aina Sofea',
    rating: 5,
    comment:
      "Chloe's Matcha Latte is legit ceremonial grade and the Sea Salt Brownie hits different during finals week!",
    photo_url: MATCHA_LATTE_ARTWORK,
    created_at: '2026-11-29T16:45:00.000Z',
  },
];
