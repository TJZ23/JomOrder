export type UserRole = 'buyer' | 'seller';

export type StoreCategory =
  | 'Campus Bites & Bakes'
  | 'Thrift & Vintage'
  | 'Crafts & Merch'
  | 'Gadgets & Dorm';

export type FulfillmentType = 'Self-Pickup' | 'Dorm Delivery';

export type OrderStatus =
  | 'Pending Verification'
  | 'Preparing Order'
  | 'Ready for Pickup'
  | 'Completed'
  | 'Rejected';

export interface UserProfile {
  id: string;
  email: string;
  password?: string;
  full_name: string;
  phone: string;
  role: UserRole;
  is_verified: boolean;
  is_student_email: boolean;
  university?: string;
  created_at: string;
}

export interface Store {
  id: number;
  owner_id: string;
  slug: string;
  store_name: string;
  seller_name: string;
  seller_phone: string;
  category: StoreCategory;
  tagline: string;
  announcement: string;
  pickup_locations: string[];
  drop_batches: string[];
  delivery_fee: number;
  free_delivery_threshold: number;
  duitnow_qr_url: string;
  bank_details: string;
  is_open: boolean;
  instagram_handle?: string;
}

export interface Product {
  id: number;
  store_id: number;
  name: string;
  description: string;
  price: number;
  stock: number;
  image_url: string;
  tags: string[];
  is_available: boolean;
}

export interface OrderItem {
  product_id: number;
  name: string;
  qty: number;
  price: number;
  custom_note?: string;
}

export interface AIReceiptScanResult {
  detected_amount: number;
  is_amount_match: boolean;
  reference_no: string;
  payment_channel: string;
  confidence_score: number;
}

export interface Order {
  id: number;
  pickup_pin: string;
  store_id: number;
  store_name: string;
  buyer_id: string;
  buyer_name: string;
  buyer_phone: string;
  fulfillment_type: FulfillmentType;
  fulfillment_detail: string;
  batch_slot: string;
  items: OrderItem[];
  subtotal: number;
  delivery_fee: number;
  total_price: number;
  payment_proof_url: string;
  status: OrderStatus;
  ai_scan_result?: AIReceiptScanResult;
  has_review?: boolean;
  created_at: string;
}

export interface Review {
  id: number;
  store_id: number;
  order_id: number;
  buyer_name: string;
  rating: number;
  comment: string;
  photo_url?: string;
  created_at: string;
}

export type ActivePage = 'marketplace' | 'storefront' | 'my-orders' | 'seller-dashboard';

export interface CartMap {
  [productId: number]: number;
}

export interface CartNotesMap {
  [productId: number]: string;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'warning' | 'info' | 'error';
  text: string;
}
