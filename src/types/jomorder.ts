export type Language = 'en' | 'bm' | 'zh';
export type ThemeMode = 'light' | 'dark';
export type UserRole = 'buyer' | 'seller';
export type ProPlan = 'pro_monthly' | 'pro_annual';
export type StoreStatus = 'open' | 'paused' | 'closed';

export type DayOfWeek = 'Sun' | 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat';

export interface DailyOperatingHours {
  is_open: boolean;
  open_time: string;
  close_time: string;
}

export type WeeklySchedule = Record<DayOfWeek, DailyOperatingHours>;

export interface AdSlotBooking {
  store_id: number;
  product_id: number;
  posted_at: string;
}

export type NotificationKind = 'order' | 'status' | 'ad' | 'pro' | 'system';

export interface UserNotification {
  id: string;
  user_id: string | null;
  kind: NotificationKind;
  title: string;
  body: string;
  detail?: string;
  created_at: string;
  read: boolean;
  deleted_at?: string | null;
}
export type VendorType = 'Student Merchant' | 'Campus Partner / Cottage Business';
export type UniversitySector = 'public' | 'private';

export interface CustomUniversity {
  name: string;
  short_name: string;
  sector: UniversitySector;
  logo_url: string;
  pickup_spots: string[];
  source_url?: string;
  summary?: string;
  added_at: string;
}

export type CompletedBy = 'buyer' | 'seller' | null;

export type StoreCategory =
  | 'Campus Bites & Bakes'
  | 'Thrift & Vintage'
  | 'Crafts & Merch'
  | 'Gadgets & Dorm';

export type OrderStatus =
  | 'Pending Verification'
  | 'Preparing'
  | 'Ready for Pickup'
  | 'Completed'
  | 'Rejected';

export type BadgeScope = 'buyer' | 'seller';

export type BadgeTier = 'bronze' | 'silver' | 'gold' | 'legend';

export interface AchievementBadge {
  id: string;
  scope: BadgeScope;
  tier: BadgeTier;
  min_orders: number;
  min_amount_rm: number;
  unlocked: boolean;
  current_orders: number;
  current_amount_rm: number;
  progress_pct: number;
}

export interface CampusLeaderboardEntry {
  campus: string;
  short_name: string;
  active_vendors: number;
  total_vendors: number;
  active_queue_orders: number;
  completed_orders: number;
  weekly_gmv_rm: number;
  top_store_name: string | null;
}

export interface DailyBreakdownOrderEntry {
  id: number;
  buyer_name: string;
  buyer_phone: string;
  pickup_spot: string;
  items_summary: string;
  units_count: number;
  total_price: number;
  status: OrderStatus;
  created_at: string;
  is_live_order: boolean;
  live_order?: Order;
}

export interface DailySalesBreakdown {
  day: string;
  total_rm: number;
  orders_count: number;
  units_sold: number;
  avg_order_rm: number;
  top_pickup_spot: string;
  orders: DailyBreakdownOrderEntry[];
}

export interface UserProfile {
  id: string;
  email: string;
  password?: string;
  full_name: string;
  phone: string;
  role: UserRole;
  campus: string;
  is_verified: boolean;
  is_student: boolean;
  pro_plan?: ProPlan | null;
  equipped_badge_id?: string | null;
  show_badge?: boolean;
  created_at: string;
}

export interface DailySalePoint {
  day: string;
  amount_rm: number;
}

export interface Store {
  id: number;
  owner_id: string;
  slug: string;
  store_name: string;
  seller_name: string;
  seller_phone: string;
  campus: string;
  vendor_type: VendorType;
  category: StoreCategory;
  tagline: string;
  announcement: string;
  pickup_locations: string[];
  base_prep_time_minutes: number;
  duitnow_qr_url: string;
  bank_details: string;
  is_open: boolean;
  store_status?: StoreStatus;
  operating_hours?: string;
  weekly_schedule?: WeeklySchedule;
  break_until?: string;
  break_note?: string;
  is_pro_member: boolean;
  pro_plan?: ProPlan | null;
  equipped_badge_id?: string | null;
  show_badge?: boolean;
  weekly_sales?: DailySalePoint[];
  social_links: {
    instagram?: string;
    telegram?: string;
    tiktok?: string;
    xhs?: string;
  };
}

export interface Product {
  id: number;
  store_id: number;
  name: string;
  description: string;
  price: number;
  stock: number;
  prep_time_minutes: number;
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
  store_id: number;
  store_name: string;
  buyer_id: string;
  buyer_name: string;
  buyer_phone: string;
  pickup_spot: string;
  queue_number: number;
  estimated_pickup_time: string;
  items: OrderItem[];
  total_price: number;
  payment_proof_url: string;
  status: OrderStatus;
  previous_status?: OrderStatus;
  initial_estimated_pickup_time?: string;
  completed_by: CompletedBy;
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

export interface SubscriptionPlan {
  id: 'free' | 'pro_monthly' | 'pro_annual';
  name: string;
  price_rm: number;
  billing_period: 'monthly' | 'annual' | 'free';
  perks: string[];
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
  exiting?: boolean;
}
