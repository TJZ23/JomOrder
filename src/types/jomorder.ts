export type UserRole = 'buyer' | 'seller';

export type StoreCategory =
  | 'Food & Homemade'
  | 'Preloved & Thrift'
  | 'Crafts & Merch'
  | 'Events & Services';

export type PickupMethod = 'Self-Pickup' | 'Delivery';

export type OrderStatus =
  | 'Pending Verification'
  | 'Confirmed & Preparing'
  | 'Ready / Completed'
  | 'Rejected';

export interface UserProfile {
  id: string;
  email: string;
  password: string;
  full_name: string;
  phone: string;
  role: UserRole;
  is_verified: boolean;
  is_student_email: boolean;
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
  announcement: string;
  pickup_locations: string[];
  delivery_fee: number;
  duitnow_qr_url: string;
  is_open: boolean;
}

export interface Product {
  id: number;
  store_id: number;
  name: string;
  description: string;
  price: number;
  stock: number;
  image_url: string;
  is_available: boolean;
}

export interface OrderItem {
  product_id: number;
  name: string;
  qty: number;
  price: number;
}

export interface Order {
  id: number;
  store_id: number;
  store_name: string;
  buyer_id: string;
  buyer_name: string;
  buyer_phone: string;
  pickup_method: PickupMethod;
  pickup_detail: string;
  items: OrderItem[];
  subtotal: number;
  delivery_fee: number;
  total_price: number;
  payment_proof_url: string;
  status: OrderStatus;
  created_at: string;
}

export type ActivePage = 'marketplace' | 'storefront' | 'my-orders' | 'seller-dashboard';

export interface CartMap {
  [productId: number]: number;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  text: string;
}
