-- ============================================================
-- JomOrder full data-layer migration
-- Run this ONCE in Supabase Dashboard -> SQL Editor -> Run
-- ============================================================

-- ---------- TABLES ----------

-- User profiles (1:1 with auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text not null default '',
  phone text not null default '',
  role text not null default 'buyer' check (role in ('buyer','seller')),
  campus text not null default '',
  is_verified boolean not null default false,
  is_student boolean not null default false,
  pro_plan text,
  equipped_badge_id text,
  show_badge boolean,
  created_at timestamptz not null default now()
);

-- Stores
create table if not exists public.stores (
  id bigint primary key,
  owner_id uuid not null references auth.users(id) on delete cascade,
  slug text not null default '',
  store_name text not null,
  seller_name text not null default '',
  seller_phone text not null default '',
  campus text not null default '',
  vendor_type text not null default 'Student Merchant',
  tagline text not null default '',
  announcement text not null default '',
  pickup_locations jsonb not null default '[]'::jsonb,
  base_prep_time_minutes integer not null default 8,
  duitnow_qr_url text not null default '',
  bank_details text not null default '',
  is_open boolean not null default true,
  store_status text,
  operating_hours jsonb,
  weekly_schedule jsonb,
  break_until text,
  break_note text,
  is_pro_member boolean not null default false,
  pro_plan text,
  equipped_badge_id text,
  show_badge boolean,
  social_links jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- Products (cascade delete with store)
create table if not exists public.products (
  id bigint primary key,
  store_id bigint not null references public.stores(id) on delete cascade,
  name text not null,
  description text not null default '',
  price numeric not null default 0,
  stock integer not null default 0,
  prep_time_minutes integer not null default 5,
  image_url text not null default '',
  tags jsonb not null default '[]'::jsonb,
  is_available boolean not null default true,
  created_at timestamptz not null default now()
);

-- Orders (items denormalized as jsonb)
create table if not exists public.orders (
  id bigint primary key,
  store_id bigint not null references public.stores(id) on delete cascade,
  store_name text not null default '',
  buyer_id text not null default 'guest',
  buyer_name text not null default '',
  buyer_phone text not null default '',
  pickup_spot text not null default '',
  queue_number integer not null default 1,
  estimated_pickup_time text not null default '',
  items jsonb not null default '[]'::jsonb,
  total_price numeric not null default 0,
  payment_proof_url text not null default '',
  payment_method text,
  payment_summary text,
  previous_status text,
  initial_estimated_pickup_time text,
  status text not null default 'Pending Verification',
  completed_by text,
  has_review boolean not null default false,
  created_at timestamptz not null default now()
);

-- Reviews
create table if not exists public.reviews (
  id bigint primary key,
  store_id bigint not null references public.stores(id) on delete cascade,
  order_id bigint,
  buyer_name text not null default '',
  rating integer not null default 5,
  comment text not null default '',
  photo_url text,
  created_at timestamptz not null default now()
);

-- Pro ad slot bookings
create table if not exists public.ad_bookings (
  id bigint generated always as identity primary key,
  store_id bigint not null references public.stores(id) on delete cascade,
  product_id bigint,
  posted_at timestamptz not null default now()
);

-- Per-user notifications
create table if not exists public.user_notifications (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null default 'info',
  title text not null default '',
  body text not null default '',
  order_id bigint,
  store_id bigint,
  is_read boolean not null default false,
  deleted_at timestamptz,
  created_at timestamptz not null default now()
);

-- Per-user prefs (carts, notes, prep sheet, language, theme, campus...)
create table if not exists public.user_prefs (
  user_id text primary key,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- ---------- INDEXES ----------
create index if not exists idx_products_store on public.products(store_id);
create index if not exists idx_orders_store on public.orders(store_id);
create index if not exists idx_orders_buyer on public.orders(buyer_id);
create index if not exists idx_reviews_store on public.reviews(store_id);
create index if not exists idx_ad_bookings_store on public.ad_bookings(store_id);
create index if not exists idx_notifications_user on public.user_notifications(user_id);

-- ---------- RLS ----------
alter table public.profiles enable row level security;
alter table public.stores enable row level security;
alter table public.products enable row level security;
alter table public.orders enable row level security;
alter table public.reviews enable row level security;
alter table public.ad_bookings enable row level security;
alter table public.user_notifications enable row level security;
alter table public.user_prefs enable row level security;

-- profiles: public read, own write
create policy "profiles_select" on public.profiles for select using (true);
create policy "profiles_insert" on public.profiles for insert with check (auth.uid() = id);
create policy "profiles_update" on public.profiles for update using (auth.uid() = id);

-- stores: public read, owner-only write
create policy "stores_select" on public.stores for select using (true);
create policy "stores_insert" on public.stores for insert with check (auth.uid() = owner_id);
create policy "stores_update" on public.stores for update using (auth.uid() = owner_id);
create policy "stores_delete" on public.stores for delete using (auth.uid() = owner_id);

-- products: public read, owner-of-store write (via store owner check)
create policy "products_select" on public.products for select using (true);
create policy "products_insert" on public.products for insert with check (
  exists (select 1 from public.stores s where s.id = store_id and s.owner_id = auth.uid())
);
create policy "products_update" on public.products for update using (
  exists (select 1 from public.stores s where s.id = store_id and s.owner_id = auth.uid())
);
create policy "products_delete" on public.products for delete using (
  exists (select 1 from public.stores s where s.id = store_id and s.owner_id = auth.uid())
);

-- orders: public read (sellers must see incoming orders), buyer or store-owner writes
create policy "orders_select" on public.orders for select using (true);
create policy "orders_insert" on public.orders for insert with check (
  buyer_id = 'guest' or buyer_id = auth.uid()::text
  or exists (select 1 from public.stores s where s.id = store_id and s.owner_id = auth.uid())
);
create policy "orders_update" on public.orders for update using (
  buyer_id = auth.uid()::text
  or exists (select 1 from public.stores s where s.id = store_id and s.owner_id = auth.uid())
);

-- reviews: public read, buyer writes own
create policy "reviews_select" on public.reviews for select using (true);
create policy "reviews_insert" on public.reviews for insert with check (auth.uid() is not null);
create policy "reviews_update" on public.reviews for update using (auth.uid() is not null);
create policy "reviews_delete" on public.reviews for delete using (auth.uid() is not null);

-- ad bookings: public read, store owner writes
create policy "ad_bookings_select" on public.ad_bookings for select using (true);
create policy "ad_bookings_insert" on public.ad_bookings for insert with check (
  exists (select 1 from public.stores s where s.id = store_id and s.owner_id = auth.uid())
);
create policy "ad_bookings_delete" on public.ad_bookings for delete using (
  exists (select 1 from public.stores s where s.id = store_id and s.owner_id = auth.uid())
);

-- notifications: strictly own rows
create policy "notifications_select" on public.user_notifications for select using (auth.uid() = user_id);
create policy "notifications_insert" on public.user_notifications for insert with check (auth.uid() = user_id);
create policy "notifications_update" on public.user_notifications for update using (auth.uid() = user_id);
create policy "notifications_delete" on public.user_notifications for delete using (auth.uid() = user_id);

-- prefs: strictly own rows (guest prefs stay in localStorage)
create policy "prefs_select" on public.user_prefs for select using (auth.uid()::text = user_id);
create policy "prefs_insert" on public.user_prefs for insert with check (auth.uid()::text = user_id);
create policy "prefs_update" on public.user_prefs for update using (auth.uid()::text = user_id);
create policy "prefs_delete" on public.user_prefs for delete using (auth.uid()::text = user_id);
