import { useCallback, useEffect, useRef, useState } from 'react';
import { createClient } from '../utils/supabase/client';
import type {
  AdSlotBooking,
  CustomUniversity,
  Order,
  Product,
  Review,
  Store,
  UserNotification,
  UserProfile,
} from '../types/jomorder';

const supabase = createClient();

type Setter<T> = React.Dispatch<React.SetStateAction<T>>;

function runAction<T>(action: React.SetStateAction<T>, current: T): T {
  return typeof action === "function" ? (action as (prev: T) => T)(current) : action;
}

export type CloudData = {
  users: UserProfile[];
  stores: Store[];
  products: Product[];
  orders: Order[];
  reviews: Review[];
  adBookings: AdSlotBooking[];
  notifications: UserNotification[];
  customUniversities: CustomUniversity[];
  prefs: {
    carts: Record<number, Record<number, number>>;
    cartNotes: Record<number, Record<number, string>>;
    prepChecked: Record<string, boolean>;
    guestOrderIds: number[];
    language: string;
    theme: string;
    selectedCampus: string;
  } | null;
};

const INITIAL: CloudData = {
  users: [],
  stores: [],
  products: [],
  orders: [],
  reviews: [],
  adBookings: [],
  notifications: [],
  customUniversities: [],
  prefs: null,
};

// camelCase <-> snake_case mappers (DB columns are snake_case)

function storeToDb(s: Store) {
  return {
    id: s.id,
    owner_id: s.owner_id,
    slug: s.slug,
    store_name: s.store_name,
    seller_name: s.seller_name,
    seller_phone: s.seller_phone,
    campus: s.campus,
    vendor_type: s.vendor_type,
    tagline: s.tagline,
    announcement: s.announcement ?? '',
    pickup_locations: s.pickup_locations,
    base_prep_time_minutes: s.base_prep_time_minutes,
    duitnow_qr_url: s.duitnow_qr_url ?? '',
    bank_details: s.bank_details ?? '',
    is_open: s.is_open,
    store_status: s.store_status ?? null,
    operating_hours: s.operating_hours ?? null,
    weekly_schedule: s.weekly_schedule ?? null,
    break_until: s.break_until ?? null,
    break_note: s.break_note ?? null,
    is_pro_member: s.is_pro_member,
    pro_plan: s.pro_plan ?? null,
    equipped_badge_id: s.equipped_badge_id ?? null,
    show_badge: s.show_badge ?? null,
    social_links: s.social_links ?? {},
  };
}

function dbToStore(r: Record<string, unknown>): Store {
  return {
    id: Number(r.id),
    owner_id: String(r.owner_id),
    slug: String(r.slug ?? ''),
    store_name: String(r.store_name ?? ''),
    seller_name: String(r.seller_name ?? ''),
    seller_phone: String(r.seller_phone ?? ''),
    campus: String(r.campus ?? ''),
    vendor_type: (r.vendor_type as Store['vendor_type']) ?? 'Student Merchant',
    tagline: String(r.tagline ?? ''),
    announcement: String(r.announcement ?? ''),
    pickup_locations: (r.pickup_locations as string[]) ?? [],
    base_prep_time_minutes: Number(r.base_prep_time_minutes ?? 8),
    duitnow_qr_url: String(r.duitnow_qr_url ?? ''),
    bank_details: String(r.bank_details ?? ''),
    is_open: Boolean(r.is_open),
    store_status: (r.store_status as Store['store_status']) ?? undefined,
    operating_hours: (r.operating_hours as string) ?? undefined,
    weekly_schedule: (r.weekly_schedule as Store['weekly_schedule']) ?? undefined,
    break_until: (r.break_until as string) ?? undefined,
    break_note: (r.break_note as string) ?? undefined,
    is_pro_member: Boolean(r.is_pro_member),
    pro_plan: (r.pro_plan as Store['pro_plan']) ?? undefined,
    equipped_badge_id: (r.equipped_badge_id as string | null) ?? undefined,
    show_badge: (r.show_badge as boolean | null) ?? undefined,
    social_links: (r.social_links as Store['social_links']) ?? {},
  };
}

function productToDb(p: Product) {
  return {
    id: p.id,
    store_id: p.store_id,
    name: p.name,
    description: p.description ?? '',
    price: p.price,
    stock: p.stock,
    prep_time_minutes: p.prep_time_minutes,
    image_url: p.image_url ?? '',
    tags: p.tags ?? [],
    is_available: p.is_available,
  };
}

function dbToProduct(r: Record<string, unknown>): Product {
  return {
    id: Number(r.id),
    store_id: Number(r.store_id),
    name: String(r.name ?? ''),
    description: String(r.description ?? ''),
    price: Number(r.price ?? 0),
    stock: Number(r.stock ?? 0),
    prep_time_minutes: Number(r.prep_time_minutes ?? 4),
    image_url: String(r.image_url ?? ''),
    tags: (r.tags as string[]) ?? [],
    is_available: Boolean(r.is_available),
  };
}

function orderToDb(o: Order) {
  return {
    id: o.id,
    store_id: o.store_id,
    store_name: o.store_name,
    buyer_id: o.buyer_id,
    buyer_name: o.buyer_name,
    buyer_phone: o.buyer_phone,
    pickup_spot: o.pickup_spot,
    queue_number: o.queue_number,
    estimated_pickup_time: o.estimated_pickup_time,
    items: o.items,
    total_price: o.total_price,
    payment_proof_url: o.payment_proof_url ?? '',
    payment_method: o.payment_method ?? null,
    payment_summary: o.payment_summary ?? null,
    previous_status: o.previous_status ?? null,
    initial_estimated_pickup_time: o.initial_estimated_pickup_time ?? null,
    status: o.status,
    completed_by: o.completed_by ?? null,
    has_review: o.has_review ?? false,
    created_at: o.created_at,
  };
}

function dbToOrder(r: Record<string, unknown>): Order {
  return {
    id: Number(r.id),
    store_id: Number(r.store_id),
    store_name: String(r.store_name ?? ''),
    buyer_id: String(r.buyer_id ?? 'guest'),
    buyer_name: String(r.buyer_name ?? ''),
    buyer_phone: String(r.buyer_phone ?? ''),
    pickup_spot: String(r.pickup_spot ?? ''),
    queue_number: Number(r.queue_number ?? 1),
    estimated_pickup_time: String(r.estimated_pickup_time ?? ''),
    items: (r.items as Order['items']) ?? [],
    total_price: Number(r.total_price ?? 0),
    payment_proof_url: String(r.payment_proof_url ?? ''),
    payment_method: (r.payment_method as Order['payment_method']) ?? undefined,
    payment_summary: (r.payment_summary as string) ?? undefined,
    previous_status: (r.previous_status as Order['previous_status']) ?? undefined,
    initial_estimated_pickup_time:
      (r.initial_estimated_pickup_time as string) ?? undefined,
    status: r.status as Order['status'],
    completed_by: (r.completed_by as Order['completed_by']) ?? null,
    has_review: Boolean(r.has_review),
    created_at: String(r.created_at ?? new Date().toISOString()),
  };
}

function reviewToDb(r: Review) {
  return {
    id: r.id,
    store_id: r.store_id,
    order_id: r.order_id,
    buyer_name: r.buyer_name,
    rating: r.rating,
    comment: r.comment,
    photo_url: r.photo_url ?? null,
    created_at: r.created_at,
  };
}

function dbToReview(r: Record<string, unknown>): Review {
  const photo = r.photo_url ? String(r.photo_url) : undefined;
  return {
    id: Number(r.id),
    store_id: Number(r.store_id),
    order_id: Number(r.order_id ?? 0),
    buyer_name: String(r.buyer_name ?? ''),
    rating: Number(r.rating ?? 5),
    comment: String(r.comment ?? ''),
    ...(photo ? { photo_url: photo } : {}),
    created_at: String(r.created_at ?? new Date().toISOString()),
  };
}

function notificationToDb(n: UserNotification) {
  return {
    id: n.id,
    user_id: n.user_id,
    kind: n.kind,
    title: n.title,
    body: n.body,
    detail: n.detail ?? null,
    is_read: n.read,
    deleted_at: n.deleted_at ?? null,
    created_at: n.created_at,
  };
}

function dbToNotification(r: Record<string, unknown>): UserNotification {
  const deleted = r.deleted_at ? String(r.deleted_at) : null;
  return {
    id: String(r.id),
    user_id: r.user_id ? String(r.user_id) : null,
    kind: (r.kind as UserNotification['kind']) ?? 'system',
    title: String(r.title ?? ''),
    body: String(r.body ?? ''),
    ...(r.detail ? { detail: String(r.detail) } : {}),
    created_at: String(r.created_at ?? new Date().toISOString()),
    read: Boolean(r.is_read),
    ...(deleted ? { deleted_at: deleted } : {}),
  };
}

export function useSupabaseData(signedInUserId: string | null) {
  const [data, setData] = useState<CloudData>(INITIAL);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const userIdRef = useRef<string | null>(signedInUserId);
  userIdRef.current = signedInUserId;

  // ---- initial load of global tables ----
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [storesRes, productsRes, ordersRes, reviewsRes, adsRes] = await Promise.all([
          supabase.from('stores').select('*'),
          supabase.from('products').select('*'),
          supabase.from('orders').select('*'),
          supabase.from('reviews').select('*'),
          supabase.from('ad_bookings').select('*'),
        ]);
        const firstError =
          storesRes.error || productsRes.error || ordersRes.error || reviewsRes.error || adsRes.error;
        if (firstError) throw firstError;
        if (!active) return;
        setData((prev) => ({
          ...prev,
          stores: (storesRes.data ?? []).map(dbToStore),
          products: (productsRes.data ?? []).map(dbToProduct),
          orders: (ordersRes.data ?? []).map(dbToOrder),
          reviews: (reviewsRes.data ?? []).map(dbToReview),
          adBookings: (adsRes.data ?? []).map((r) => ({
            store_id: Number(r.store_id),
            product_id: Number(r.product_id),
            posted_at: String(r.posted_at ?? new Date().toISOString()),
          })),
        }));
      } catch (error) {
        if (active) {
          setLoadError(error instanceof Error ? error.message : 'Failed to load data.');
        }
      } finally {
        if (active) setIsLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  // ---- user-scoped load whenever signed-in user changes ----
  useEffect(() => {
    let active = true;
    if (!signedInUserId) return;
    (async () => {
      try {
        const [notifRes, prefsRes] = await Promise.all([
          supabase.from('user_notifications').select('*').eq('user_id', signedInUserId),
          supabase.from('user_prefs').select('*').eq('user_id', signedInUserId).maybeSingle(),
        ]);
        if (!active) return;
        setData((prev) => ({
          ...prev,
          notifications: (notifRes.data ?? []).map(dbToNotification),
          prefs: prefsRes.data
            ? {
                carts:
                  ((prefsRes.data.data as Record<string, unknown>)?.carts as CloudData['prefs']) ??
                  {},
                cartNotes:
                  ((prefsRes.data.data as Record<string, unknown>)?.cartNotes as CloudData['prefs']) ??
                  {},
                prepChecked:
                  ((prefsRes.data.data as Record<string, unknown>)?.prepChecked as CloudData['prefs']) ??
                  {},
                guestOrderIds:
                  ((prefsRes.data.data as Record<string, unknown>)?.guestOrderIds as number[]) ?? [],
                language: String((prefsRes.data.data as Record<string, unknown>)?.language ?? 'en'),
                theme: String((prefsRes.data.data as Record<string, unknown>)?.theme ?? 'light'),
                selectedCampus: String(
                  (prefsRes.data.data as Record<string, unknown>)?.selectedCampus ?? 'All'
                ),
              }
            : null,
        }));
      } catch {
        // Non-fatal: user-scoped extras fall back to defaults
      }
    })();
    return () => {
      active = false;
    };
  }, [signedInUserId]);

  // ---- generic helpers ----
  const upsertRow = useCallback(async (table: string, row: Record<string, unknown>) => {
    const { error } = await supabase.from(table).upsert(row);
    if (error) throw error;
  }, []);

  const deleteRow = useCallback(async (table: string, id: number | string) => {
    const { error } = await supabase.from(table).delete().eq('id', id);
    if (error) throw error;
  }, []);

  const upsertPrefs = useCallback(
    (mutate: (current: NonNullable<CloudData['prefs']>) => NonNullable<CloudData['prefs']>) => {
      setData((prev) => {
        const current =
          prev.prefs ?? {
            carts: {},
            cartNotes: {},
            prepChecked: {},
            guestOrderIds: [],
            language: 'en',
            theme: 'light',
            selectedCampus: 'All',
          };
        const next = mutate(current);
        const uid = userIdRef.current;
        if (uid) {
          void supabase
            .from('user_prefs')
            .upsert({ user_id: uid, data: next, updated_at: new Date().toISOString() });
        }
        return { ...prev, prefs: next };
      });
    },
    []
  );

  // ---- drop-in setters with the same shape as useLocalStorage ----

  const setStores: Setter<Store[]> = useCallback((action) => {
    setData((prev) => {
      const next = runAction<Store[]>(action, prev.stores);
      // sync diff to cloud: upsert changed/new, delete removed
      void (async () => {
        try {
          const prevIds = new Set(prev.stores.map((s) => s.id));
          const nextIds = new Set(next.map((s) => s.id));
          const changed = next.filter(
            (s) => !prevIds.has(s.id) || JSON.stringify(storeToDb(s)) !== JSON.stringify(storeToDb(prev.stores.find((p) => p.id === s.id)!))
          );
          if (changed.length > 0) {
            const { error } = await supabase
              .from('stores')
              .upsert(changed.map(storeToDb));
            if (error) throw error;
          }
          const removed = [...prevIds].filter((id) => !nextIds.has(id));
          for (const id of removed) {
            await deleteRow('stores', id);
          }
        } catch (e) {
          console.error('stores sync failed:', e);
        }
      })();
      return { ...prev, stores: next };
    });
  }, [deleteRow]);

  const setProducts: Setter<Product[]> = useCallback((action) => {
    setData((prev) => {
      const next =
        runAction<Product[]>(action, prev.products)
      void (async () => {
        try {
          const prevMap = new Map(prev.products.map((p) => [p.id, p]));
          const nextIds = new Set(next.map((p) => p.id));
          const changed = next.filter((p) => {
            const old = prevMap.get(p.id);
            return !old || JSON.stringify(productToDb(p)) !== JSON.stringify(productToDb(old));
          });
          if (changed.length > 0) {
            const { error } = await supabase.from('products').upsert(changed.map(productToDb));
            if (error) throw error;
          }
          const removed = [...prevMap.keys()].filter((id) => !nextIds.has(id));
          for (const id of removed) {
            await deleteRow('products', id);
          }
        } catch (e) {
          console.error('products sync failed:', e);
        }
      })();
      return { ...prev, products: next };
    });
  }, [deleteRow]);

  const setOrders: Setter<Order[]> = useCallback((action) => {
    setData((prev) => {
      const next = runAction<Order[]>(action, prev.orders);
      void (async () => {
        try {
          const prevMap = new Map(prev.orders.map((o) => [o.id, o]));
          const nextIds = new Set(next.map((o) => o.id));
          const changed = next.filter((o) => {
            const old = prevMap.get(o.id);
            return !old || JSON.stringify(orderToDb(o)) !== JSON.stringify(orderToDb(old));
          });
          if (changed.length > 0) {
            const { error } = await supabase.from('orders').upsert(changed.map(orderToDb));
            if (error) throw error;
          }
          const removed = [...prevMap.keys()].filter((id) => !nextIds.has(id));
          for (const id of removed) {
            await deleteRow('orders', id);
          }
        } catch (e) {
          console.error('orders sync failed:', e);
        }
      })();
      return { ...prev, orders: next };
    });
  }, [deleteRow]);

  const setReviews: Setter<Review[]> = useCallback((action) => {
    setData((prev) => {
      const next = runAction<Review[]>(action, prev.reviews);
      void (async () => {
        try {
          const prevMap = new Map(prev.reviews.map((r) => [r.id, r]));
          const nextIds = new Set(next.map((r) => r.id));
          const changed = next.filter((r) => {
            const old = prevMap.get(r.id);
            return !old || JSON.stringify(reviewToDb(r)) !== JSON.stringify(reviewToDb(old));
          });
          if (changed.length > 0) {
            const { error } = await supabase.from('reviews').upsert(changed.map(reviewToDb));
            if (error) throw error;
          }
          const removed = [...prevMap.keys()].filter((id) => !nextIds.has(id));
          for (const id of removed) {
            await deleteRow('reviews', id);
          }
        } catch (e) {
          console.error('reviews sync failed:', e);
        }
      })();
      return { ...prev, reviews: next };
    });
  }, [deleteRow]);

  const setAdBookings: Setter<AdSlotBooking[]> = useCallback((action) => {
    setData((prev) => {
      const next = runAction<AdSlotBooking[]>(action, prev.adBookings);
      void (async () => {
        try {
          // Full replace strategy: bookings are few; delete-all for the affected store pair then re-insert
          const prevSet = new Set(prev.adBookings.map((b) => `${b.store_id}-${b.product_id}`));
          const nextSet = new Set(next.map((b) => `${b.store_id}-${b.product_id}`));
          const added = next.filter((b) => !prevSet.has(`${b.store_id}-${b.product_id}`));
          const removed = prev.adBookings.filter(
            (b) => !nextSet.has(`${b.store_id}-${b.product_id}`)
          );
          if (added.length > 0) {
            const { error } = await supabase.from('ad_bookings').insert(
              added.map((b) => ({
                store_id: b.store_id,
                product_id: b.product_id,
                posted_at: b.posted_at,
              }))
            );
            if (error) throw error;
          }
          for (const b of removed) {
            const { error } = await supabase
              .from('ad_bookings')
              .delete()
              .eq('store_id', b.store_id)
              .eq('product_id', b.product_id);
            if (error) throw error;
          }
        } catch (e) {
          console.error('ad_bookings sync failed:', e);
        }
      })();
      return { ...prev, adBookings: next };
    });
  }, []);

  const setNotifications: Setter<UserNotification[]> = useCallback((action) => {
    setData((prev) => {
      const next = runAction<UserNotification[]>(action, prev.notifications);
      void (async () => {
        const uid = userIdRef.current;
        if (!uid) return;
        try {
          const prevMap = new Map(prev.notifications.map((n) => [n.id, n]));
          const nextMap = new Map(next.map((n) => [n.id, n]));
          const upserts = next.filter((n) => {
            const old = prevMap.get(n.id);
            return !old || JSON.stringify(notificationToDb(n)) !== JSON.stringify(notificationToDb(old));
          });
          if (upserts.length > 0) {
            const { error } = await supabase
              .from('user_notifications')
              .upsert(upserts.filter((n) => n.user_id === uid).map(notificationToDb));
            if (error) throw error;
          }
          const removed = [...prevMap.keys()].filter((id) => !nextMap.has(id));
          for (const id of removed) {
            await deleteRow('user_notifications', id);
          }
        } catch (e) {
          console.error('notifications sync failed:', e);
        }
      })();
      return { ...prev, notifications: next };
    });
  }, [deleteRow]);

  const setUsers: Setter<UserProfile[]> = useCallback((action) => {
    setData((prev) => {
      const next = runAction<UserProfile[]>(action, prev.users);
      void (async () => {
        const uid = userIdRef.current;
        if (!uid) return;
        try {
          const me = next.find((u) => u.id === uid);
          if (me) {
            const { error } = await supabase.from('profiles').upsert({
              id: me.id,
              email: me.email,
              full_name: me.full_name,
              phone: me.phone ?? '',
              role: me.role,
              campus: me.campus,
              is_verified: me.is_verified,
              is_student: me.is_student,
              pro_plan: me.pro_plan ?? null,
              equipped_badge_id: me.equipped_badge_id ?? null,
              show_badge: me.show_badge ?? null,
              created_at: me.created_at,
            });
            if (error) throw error;
          }
        } catch (e) {
          console.error('profile sync failed:', e);
        }
      })();
      return { ...prev, users: next };
    });
  }, []);

  const setCustomUniversities: Setter<CustomUniversity[]> = useCallback((action) => {
    setData((prev) => {
      const next = runAction<CustomUniversity[]>(action, prev.customUniversities);
      upsertPrefs((current) => ({ ...current, customUniversities: next }));
      return { ...prev, customUniversities: next };
    });
  }, [upsertPrefs]);

  // ---- prefs-backed setters ----

  const setCartsByStore: Setter<Record<number, Record<number, number>>> = useCallback(
    (action) => {
      setData((prev) => {
        const base = prev.prefs ?? {
          carts: {},
          cartNotes: {},
          prepChecked: {},
          guestOrderIds: [],
          language: 'en',
          theme: 'light',
          selectedCampus: 'All',
        };
        const nextCarts = runAction<Record<number, Record<number, number>>>(
          action,
          base.carts
        );
        const merged = { ...base, carts: nextCarts };
        const uid = userIdRef.current;
        if (uid) {
          void supabase
            .from('user_prefs')
            .upsert({ user_id: uid, data: merged, updated_at: new Date().toISOString() });
        }
        return { ...prev, prefs: merged };
      });
    },
    []
  );

  const setCartNotesByStore: Setter<Record<number, Record<number, string>>> = useCallback(
    (action) => {
      setData((prev) => {
        const base = prev.prefs ?? {
          carts: {},
          cartNotes: {},
          prepChecked: {},
          guestOrderIds: [],
          language: 'en',
          theme: 'light',
          selectedCampus: 'All',
        };
        const next =
          runAction<Record<number, Record<number, string>>>(action, base.cartNotes);
        const merged = { ...base, cartNotes: next };
        const uid = userIdRef.current;
        if (uid) {
          void supabase
            .from('user_prefs')
            .upsert({ user_id: uid, data: merged, updated_at: new Date().toISOString() });
        }
        return { ...prev, prefs: merged };
      });
    },
    []
  );

  const setPrepCheckedIds: Setter<Record<string, boolean>> = useCallback((action) => {
    setData((prev) => {
      const base = prev.prefs ?? {
        carts: {},
        cartNotes: {},
        prepChecked: {},
        guestOrderIds: [],
        language: 'en',
        theme: 'light',
        selectedCampus: 'All',
      };
      const next =
        runAction<Record<string, boolean>>(action, base.prepChecked);
      const merged = { ...base, prepChecked: next };
      const uid = userIdRef.current;
      if (uid) {
        void supabase
          .from('user_prefs')
          .upsert({ user_id: uid, data: merged, updated_at: new Date().toISOString() });
      }
      return { ...prev, prefs: merged };
    });
  }, []);

  const setGuestOrderIds: Setter<number[]> = useCallback((action) => {
    setData((prev) => {
      const base = prev.prefs ?? {
        carts: {},
        cartNotes: {},
        prepChecked: {},
        guestOrderIds: [],
        language: 'en',
        theme: 'light',
        selectedCampus: 'All',
      };
      const next = runAction<number[]>(action, base.guestOrderIds);
      const merged = { ...base, guestOrderIds: next };
      const uid = userIdRef.current;
      if (uid) {
        void supabase
          .from('user_prefs')
          .upsert({ user_id: uid, data: merged, updated_at: new Date().toISOString() });
      }
      return { ...prev, prefs: merged };
    });
  }, []);


  const setPrefsField = useCallback(
    (field: 'language' | 'theme' | 'selectedCampus', value: string) => {
      setData((prev) => {
        const base = prev.prefs ?? {
          carts: {},
          cartNotes: {},
          prepChecked: {},
          guestOrderIds: [],
          language: 'en',
          theme: 'light',
          selectedCampus: 'All',
        };
        const merged = { ...base, [field]: value };
        const uid = userIdRef.current;
        if (uid) {
          void supabase
            .from('user_prefs')
            .upsert({ user_id: uid, data: merged, updated_at: new Date().toISOString() });
        }
        return { ...prev, prefs: merged };
      });
    },
    []
  );

  return {
    data,
    isLoading,
    loadError,
    setUsers,
    setStores,
    setProducts,
    setOrders,
    setReviews,
    setAdBookings,
    setNotifications,
    setCustomUniversities,
    setCartsByStore,
    setCartNotesByStore,
    setPrepCheckedIds,
    setGuestOrderIds,
    setPrefsField,
    upsertRow,
    deleteRow,
  };
}
