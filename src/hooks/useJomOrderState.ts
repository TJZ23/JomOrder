import { useCallback, useEffect, useMemo, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { getTranslation, translateOrderStatus } from '../data/i18n';
import { MALAYSIAN_UNIVERSITIES } from '../data/seedData';
import type {
  ActivePage,
  AdSlotBooking,
  CartMap,
  CartNotesMap,
  CompletedBy,
  CustomUniversity,
  Language,
  Order,
  OrderItem,
  OrderStatus,
  PaymentMethod,
  Product,
  ProPlan,
  Review,
  Store,
  StoreStatus,
  ThemeMode,
  ToastMessage,
  UserNotification,
  UserProfile,
  UserRole,
  VendorType,
} from '../types/jomorder';
import {
  adjustProductStock,
  canBookProAdSlot,
  createDefaultWeeklySchedule,
  formatRM,
  formatWeeklyScheduleSummary,
  getCampusDefaultPickupSpots,
  getPreviousOrderStatus,
  isMalaysianStudentEmail,
  normalizeMalaysianPhone,
  placeOrderTransition,
  resolveStorePickupLocations,
  slugifyStoreName,
  updateOrderStatusTransition,
} from '../utils/commerce';
import { createClient } from '../utils/supabase/client';
import { useSupabaseData } from './useSupabaseData';

const supabase = createClient();

const STORAGE_KEYS = {
  users: 'jomorder_v2_users',
  stores: 'jomorder_v2_stores',
  products: 'jomorder_v2_products',
  orders: 'jomorder_v2_orders',
  reviews: 'jomorder_v2_reviews',
  adBookings: 'jomorder_v2_ad_bookings',
  carts: 'jomorder_v2_carts',
  cartNotes: 'jomorder_v2_cart_notes',
  prepChecked: 'jomorder_v2_prep_checked',
  guestOrderIds: 'jomorder_v2_guest_order_ids',
  language: 'jomorder_v2_language',
  theme: 'jomorder_v2_theme',
  selectedCampus: 'jomorder_v2_selected_campus',
  customUniversities: 'jomorder_v2_custom_universities',
  notifications: 'jomorder_v2_notifications',
};

export function useJomOrderState() {
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const cloud = useSupabaseData(currentUserId);

  const {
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
  } = cloud;

  const users = cloud.data.users;
  const stores = cloud.data.stores;
  const products = cloud.data.products;
  const orders = cloud.data.orders;
  const reviews = cloud.data.reviews;
  const adBookings = cloud.data.adBookings;
  const notifications = cloud.data.notifications;
  const customUniversities = cloud.data.customUniversities;

  const prefs = cloud.data.prefs;
  const cartsByStore = prefs?.carts ?? {};
  const cartNotesByStore = prefs?.cartNotes ?? {};
  const prepCheckedIds = prefs?.prepChecked ?? {};
  const guestOrderIds = prefs?.guestOrderIds ?? [];
  const [languageState, setLanguageState] = useState<Language>('en');
  const language = languageState;
  const setLanguage = useCallback((lang: Language) => {
    setLanguageState(lang);
    cloud.setPrefsField('language', lang);
  }, []);
  const [theme, setTheme] = useState<ThemeMode>('light');
  const [selectedCampusState, setSelectedCampusState] = useState<string>('All');
  const selectedCampus = selectedCampusState;
  const setSelectedCampus = useCallback((campus: string) => {
    setSelectedCampusState(campus);
    cloud.setPrefsField('selectedCampus', campus);
  }, []);

  const [activePage, setActivePage] = useState<ActivePage>('marketplace');
  const [selectedStoreId, setSelectedStoreId] = useState<number | null>(null);
  const [sellerActiveStoreId, setSellerActiveStoreId] = useState<number | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  useEffect(() => {
    setUsers((previous) => {
      if (!previous.some((user) => user.password !== undefined)) return previous;
      return previous.map((user) => {
        const sanitizedUser = { ...user };
        delete sanitizedUser.password;
        return sanitizedUser;
      });
    });
  }, [setUsers]);

  // Clear legacy pre-seeded demo storage keys once on initialization
  useEffect(() => {
    try {
      Object.keys(window.localStorage).forEach((key) => {
        if (key.startsWith('jomorder_mc_')) {
          window.localStorage.removeItem(key);
        }
      });
    } catch {
      // Ignore storage access errors
    }
  }, []);

  useEffect(() => {
    const hasDemoStoreData = stores.some(
      (store) =>
        Object.hasOwn(store, 'weekly_sales') ||
        ((store.duitnow_qr_url ?? '').includes('MALAYSIA%20NATIONAL%20QR') &&
          (store.duitnow_qr_url ?? '').includes('MY-JOM-')) ||
        (store.bank_details ?? '').startsWith('Maybank 164289001122') ||
        store.seller_phone === '60123456789'
    );
    if (hasDemoStoreData) {
      setStores((currentStores) =>
        currentStores.map((store) => {
          const cleanStore = { ...store };
          Reflect.deleteProperty(cleanStore, 'weekly_sales');
          if (
            (cleanStore.duitnow_qr_url ?? '').includes('MALAYSIA%20NATIONAL%20QR') &&
            (cleanStore.duitnow_qr_url ?? '').includes('MY-JOM-')
          ) {
            cleanStore.duitnow_qr_url = '';
          }
          if ((cleanStore.bank_details ?? '').startsWith('Maybank 164289001122')) {
            cleanStore.bank_details = '';
          }
          if (cleanStore.seller_phone === '60123456789') {
            cleanStore.seller_phone = '';
          }
          return cleanStore;
        })
      );
    }

    if (orders.some((order) => Object.hasOwn(order, 'ai_scan_result'))) {
      setOrders((currentOrders) =>
        currentOrders.map((order) => {
          const cleanOrder = { ...order };
          Reflect.deleteProperty(cleanOrder, 'ai_scan_result');
          return cleanOrder;
        })
      );
    }
  }, [stores, orders, setStores, setOrders]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  // Restore per-user prefs (language/theme/campus) from cloud once loaded
  useEffect(() => {
    if (!prefs) return;
    if (prefs.language === 'en' || prefs.language === 'bm' || prefs.language === 'zh') {
      setLanguageState(prefs.language);
    }
    if (prefs.theme === 'dark' || prefs.theme === 'light') {
      setTheme(prefs.theme);
    }
    if (prefs.selectedCampus) {
      setSelectedCampusState(prefs.selectedCampus);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cloud.data.prefs !== undefined && prefs !== null]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next = prev === 'dark' ? 'light' : 'dark';
      cloud.setPrefsField('theme', next);
      return next;
    });
  }, []);

  const addToast = useCallback((text: string, type: ToastMessage['type'] = 'success') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev, { id, type, text, exiting: false }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.map((t) => (t.id === id ? { ...t, exiting: true } : t)));
    }, 1700);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 2000);
  }, []);

  const updateSignedInUser = useCallback(
    (authUser: User) => {
      const metadata = authUser.user_metadata;
      const email = authUser.email ?? '';
      const profile: UserProfile = {
        id: authUser.id,
        email,
        full_name:
          typeof metadata.full_name === 'string' && metadata.full_name.trim()
            ? metadata.full_name.trim()
            : email,
        phone: typeof metadata.phone === 'string' ? metadata.phone : '',
        role: metadata.role === 'seller' ? 'seller' : 'buyer',
        campus:
          typeof metadata.campus === 'string' && metadata.campus.trim()
            ? metadata.campus.trim()
            : MALAYSIAN_UNIVERSITIES[0],
        is_verified: Boolean(authUser.email_confirmed_at),
        is_student: isMalaysianStudentEmail(email),
        created_at: authUser.created_at,
      };

      setUsers((previous) => {
        const existing = previous.find((user) => user.id === profile.id);
        return existing
          ? previous.map((user) => (user.id === profile.id ? { ...user, ...profile } : user))
          : [...previous, profile];
      });
      // Persist profile to Supabase (RLS: own row only)
      void supabase.from('profiles').upsert({
        id: profile.id,
        email: profile.email,
        full_name: profile.full_name,
        phone: profile.phone,
        role: profile.role,
        campus: profile.campus,
        is_verified: profile.is_verified,
        is_student: profile.is_student,
        created_at: profile.created_at,
      });
      setCurrentUserId(profile.id);
      return profile;
    },
    [setUsers]
  );

  useEffect(() => {
    let active = true;
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active) return;
      if (session?.user) {
        updateSignedInUser(session.user);
      } else {
        setCurrentUserId(null);
      }
    });

    void supabase.auth
      .getSession()
      .then(({ data, error }) => {
        if (!active) return;
        if (error) {
          addToast(error.message, 'error');
          return;
        }
        if (data.session?.user) updateSignedInUser(data.session.user);
      })
      .catch((error: unknown) => {
        if (active) {
          addToast(error instanceof Error ? error.message : 'Unable to restore your session.', 'error');
        }
      });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [addToast, updateSignedInUser]);

  // Toast + persistent notification in one shot; targeted at the current user.
  const notify = useCallback(
    (
      title: string,
      body: string,
      kind: UserNotification['kind'] = 'system',
      userId: string | null = null,
      detail?: string
    ) => {
      addToast(body, kind === 'ad' ? 'info' : 'success');
      const nid = `ntf-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setNotifications((prev) => [
        {
          id: nid,
          user_id: userId ?? currentUserId,
          kind,
          title,
          body,
          ...(detail ? { detail } : {}),
          created_at: new Date().toISOString(),
          read: false,
        },
        ...prev,
      ]);
    },
    [addToast, setNotifications, currentUserId]
  );

  const markNotificationsRead = useCallback(
    (ids?: string[]) => {
      setNotifications((prev) =>
        prev.map((n) => (ids && !ids.includes(n.id) ? n : { ...n, read: true }))
      );
    },
    [setNotifications]
  );

  const deleteNotifications = useCallback(
    (ids?: string[]) => {
      // Soft delete: notifications stay recoverable for 7 days
      const deletedAt = new Date().toISOString();
      setNotifications((prev) =>
        prev.map((n) =>
          !ids || ids.includes(n.id) ? { ...n, deleted_at: deletedAt } : n
        )
      );
    },
    [setNotifications]
  );

  const restoreNotifications = useCallback(
    (ids?: string[]) => {
      setNotifications((prev) =>
        prev.map((n) => (!ids || ids.includes(n.id) ? { ...n, deleted_at: null } : n))
      );
      addToast(getTranslation(language, 'toastNotifRestored'), 'success');
    },
    [setNotifications, language, addToast]
  );

  // Purge notifications that were deleted more than 7 days ago
  useEffect(() => {
    const cutoff = Date.now() - 7 * 24 * 60 * 60 * 1000;
    setNotifications((prev) => {
      const expired = prev.filter(
        (n) => n.deleted_at && new Date(n.deleted_at).getTime() < cutoff
      );
      if (expired.length === 0) return prev;
      return prev.filter(
        (n) => !(n.deleted_at && new Date(n.deleted_at).getTime() < cutoff)
      );
    });
  }, [setNotifications]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const currentUser = useMemo(
    () => users.find((u) => u.id === currentUserId) ?? null,
    [users, currentUserId]
  );

  const userStores = useMemo(
    () => (currentUser ? stores.filter((s) => s.owner_id === currentUser.id) : []),
    [stores, currentUser]
  );

  const availableCampuses = useMemo(
    () =>
      Array.from(
        new Set([
          ...MALAYSIAN_UNIVERSITIES,
          ...customUniversities.map((u) => u.name.trim()).filter(Boolean),
        ])
      ),
    [customUniversities]
  );

  const activeSellerStore = useMemo(() => {
    if (userStores.length === 0) return null;
    return userStores.find((s) => s.id === sellerActiveStoreId) ?? userStores[0];
  }, [userStores, sellerActiveStoreId]);

  const myOrders = useMemo(() => {
    if (currentUser) {
      return orders.filter(
        (o) => o.buyer_id === currentUser.id || guestOrderIds.includes(o.id)
      );
    }
    return orders.filter((o) => guestOrderIds.includes(o.id));
  }, [orders, currentUser, guestOrderIds]);

  const activeOrderCount = useMemo(
    () =>
      myOrders.filter(
        (o) =>
          o.status === 'Pending Verification' ||
          o.status === 'Preparing' ||
          o.status === 'Ready for Pickup'
      ).length,
    [myOrders]
  );

  const selectedStore = useMemo(
    () => stores.find((s) => s.id === selectedStoreId) ?? stores[0] ?? null,
    [stores, selectedStoreId]
  );

  const visitStore = useCallback((storeId: number) => {
    setSelectedStoreId(storeId);
    setActivePage('storefront');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const navigateTo = useCallback((page: ActivePage) => {
    setActivePage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const signIn = useCallback(
    async (
      email: string,
      password: string
    ): Promise<{ ok: boolean; error?: string; user?: UserProfile }> => {
      try {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (error) return { ok: false, error: error.message };
        if (!data.user) {
          return { ok: false, error: getTranslation(language, 'authErrSignInFail') };
        }

        const user = updateSignedInUser(data.user);
        addToast(`${getTranslation(language, 'toastWelcomeBack')} ${user.full_name}!`, 'success');
        if (user.role === 'seller') {
          const firstOwned = stores.find((store) => store.owner_id === user.id);
          if (firstOwned) setSellerActiveStoreId(firstOwned.id);
        }
        return { ok: true, user };
      } catch (error) {
        return {
          ok: false,
          error: error instanceof Error ? error.message : getTranslation(language, 'authErrSignInFail'),
        };
      }
    },
    [stores, language, updateSignedInUser, addToast]
  );

  const registerPendingUser = useCallback(
    async (input: {
      full_name: string;
      email: string;
      phone: string;
      role: UserRole;
      campus: string;
      password: string;
    }): Promise<{
      ok: boolean;
      error?: string;
      user?: UserProfile;
      requiresEmailConfirmation?: boolean;
    }> => {
      try {
        const { data, error } = await supabase.auth.signUp({
          email: input.email.trim(),
          password: input.password,
          options: {
            emailRedirectTo: window.location.origin,
            data: {
              full_name: input.full_name.trim(),
              phone: normalizeMalaysianPhone(input.phone),
              role: input.role,
              campus: input.campus.trim(),
            },
          },
        });
        if (error) return { ok: false, error: error.message };
        if (!data.user) {
          return { ok: false, error: getTranslation(language, 'registrationFailed') };
        }

        const user = updateSignedInUser(data.user);
        if (!data.session) setCurrentUserId(null);
        return { ok: true, user, requiresEmailConfirmation: !data.session };
      } catch (error) {
        return {
          ok: false,
          error: error instanceof Error ? error.message : getTranslation(language, 'registrationFailed'),
        };
      }
    },
    [language, updateSignedInUser]
  );

  const logout = useCallback(() => {
    void supabase.auth
      .signOut()
      .then(({ error }) => {
        if (error) {
          addToast(error.message, 'error');
          return;
        }
        setCurrentUserId(null);
        if (activePage === 'seller-dashboard') setActivePage('marketplace');
        addToast(getTranslation(language, 'toastLoggedOut'), 'info');
      })
      .catch((error: unknown) => {
        addToast(error instanceof Error ? error.message : 'Unable to sign out.', 'error');
      });
  }, [language, activePage, addToast]);

  const setCartQty = useCallback(
    (storeId: number, productId: number, qty: number) => {
      const product = products.find((p) => p.id === productId);
      const maxStock = product ? product.stock : 0;
      const clamped = Math.max(0, Math.min(qty, maxStock));
      setCartsByStore((prev) => {
        const currentStoreCart = { ...(prev[storeId] ?? {}) };
        if (clamped === 0) {
          delete currentStoreCart[productId];
        } else {
          currentStoreCart[productId] = clamped;
        }
        return { ...prev, [storeId]: currentStoreCart };
      });
    },
    [products, setCartsByStore]
  );

  const setCartNote = useCallback(
    (storeId: number, productId: number, note: string) => {
      setCartNotesByStore((prev) => {
        const storeNotes = { ...(prev[storeId] ?? {}) };
        if (!note) {
          delete storeNotes[productId];
        } else {
          storeNotes[productId] = note;
        }
        return { ...prev, [storeId]: storeNotes };
      });
    },
    [setCartNotesByStore]
  );

  const clearStoreCart = useCallback(
    (storeId: number) => {
      setCartsByStore((prev) => {
        const next = { ...prev };
        delete next[storeId];
        return next;
      });
      setCartNotesByStore((prev) => {
        const next = { ...prev };
        delete next[storeId];
        return next;
      });
    },
    [setCartsByStore, setCartNotesByStore]
  );

  const submitOrder = useCallback(
    (params: {
      store: Store;
      buyerName: string;
      buyerPhone: string;
      pickupSpot: string;
      items: OrderItem[];
      paymentProofUrl: string;
      paymentMethod?: PaymentMethod;
      paymentSummary?: string;
    }): Order => {
      const buyerId = currentUser ? currentUser.id : 'guest';
      const result = placeOrderTransition({
        ...params,
        buyerId,
        orders,
        products,
      });
      setOrders(result.orders);
      setProducts(result.products);
      if (!currentUser) {
        setGuestOrderIds((prev) => [result.newOrder.id, ...prev]);
      }
      clearStoreCart(params.store.id);
      const orderToast = `${getTranslation(language, 'toastOrderPlaced')} ${getTranslation(
        language,
        'orderLabel'
      )} #${result.newOrder.id} · ${getTranslation(
        language,
        'queuePrefix'
      )} #${result.newOrder.queue_number}`;
      addToast(orderToast, 'success');
      // Notify the buyer (if signed in) and the seller of the new order
      const orderDetail = [
        `${getTranslation(language, 'orderLabel')} #${result.newOrder.id}`,
        `${result.newOrder.store_name}`,
        `${result.newOrder.items.map((i) => `${i.qty}x ${i.name}`).join(', ')}`,
        `${getTranslation(language, 'queuePrefix')} #${result.newOrder.queue_number} · ${result.newOrder.pickup_spot}`,
        `${getTranslation(language, 'totalPayableLabel')}: ${formatRM(result.newOrder.total_price)}`,
      ].join('\n');
      notify(
        getTranslation(language, 'notifNewOrderTitle'),
        `${getTranslation(language, 'orderLabel')} #${result.newOrder.id} · ${getTranslation(
          language,
          'queuePrefix'
        )} #${result.newOrder.queue_number}`,
        'order',
        currentUser ? currentUser.id : null,
        orderDetail
      );
      notify(
        getTranslation(language, 'notifNewOrderTitle'),
        `${getTranslation(language, 'orderLabel')} #${result.newOrder.id} · ${getTranslation(
          language,
          'queuePrefix'
        )} #${result.newOrder.queue_number}`,
        'order',
        params.store.owner_id,
        orderDetail
      );
      return result.newOrder;
    },
    [currentUser, orders, products, language, setOrders, setProducts, setGuestOrderIds, clearStoreCart, addToast, notify]
  );

  const updateOrderStatus = useCallback(
    (orderId: number, nextStatus: OrderStatus, completedBy?: CompletedBy) => {
      const existingOrder = orders.find((o) => o.id === orderId);
      const isRevert =
        existingOrder !== undefined &&
        (nextStatus === 'Pending Verification' ||
          getPreviousOrderStatus(existingOrder) === nextStatus);

      const result = updateOrderStatusTransition({
        orderId,
        nextStatus,
        completedBy,
        orders,
        products,
      });
      setOrders(result.orders);
      setProducts(result.products);
      const orderTag = `${getTranslation(language, 'orderLabel')} #${orderId}`;
      let statusToast = '';
      let toastType: ToastMessage['type'] = 'success';
      if (isRevert) {
        statusToast = `${orderTag} ${getTranslation(language, 'toastOrderRevertedPrefix')} ${translateOrderStatus(
          language,
          nextStatus
        )}.`;
        toastType = 'info';
      } else if (nextStatus === 'Preparing') {
        statusToast = `${orderTag} ${getTranslation(language, 'toastOrderPreparing')}`;
      } else if (nextStatus === 'Ready for Pickup') {
        statusToast = `${orderTag} ${getTranslation(language, 'toastOrderReady')}`;
      } else if (nextStatus === 'Completed') {
        statusToast =
          completedBy === 'buyer'
            ? `${orderTag} ${getTranslation(language, 'toastOrderBuyerDone')}`
            : `${orderTag} ${getTranslation(language, 'toastOrderSellerDone')}`;
      } else if (nextStatus === 'Rejected') {
        statusToast = `${orderTag} ${getTranslation(language, 'toastOrderRejected')}`;
        toastType = 'warning';
      }
      if (statusToast) {
        addToast(statusToast, toastType);
        // Notify the buyer whenever their order's status changes (except buyer's own action)
        const buyerId = users.find((u) => u.id === existingOrder?.buyer_id)?.id ?? null;
        if (existingOrder && completedBy !== 'buyer') {
          const statusDetail = [
            `${getTranslation(language, 'orderLabel')} #${existingOrder.id}`,
            `${existingOrder.store_name}`,
            `${getTranslation(language, 'selfPickupLocationLabel')}: ${existingOrder.pickup_spot}`,
            `${getTranslation(language, 'statusLabel')}: ${translateOrderStatus(language, nextStatus)}`,
            `${existingOrder.items.map((i) => `${i.qty}x ${i.name}`).join(', ')}`,
            `${getTranslation(language, 'totalPayableLabel')}: ${formatRM(existingOrder.total_price)}`,
          ].join('\n');
          notify(
            getTranslation(language, 'notifOrderUpdateTitle'),
            statusToast,
            'status',
            buyerId,
            statusDetail
          );
        }
      }
    },
    [orders, products, users, language, setOrders, setProducts, addToast, notify]
  );

  const confirmBuyerReceipt = useCallback(
    (orderId: number) => {
      updateOrderStatus(orderId, 'Completed', 'buyer');
    },
    [updateOrderStatus]
  );

  const completeSellerHandover = useCallback(
    (orderId: number) => {
      updateOrderStatus(orderId, 'Completed', 'seller');
    },
    [updateOrderStatus]
  );

  const batchMarkAllReady = useCallback(
    (storeId: number) => {
      const preparingCount = orders.filter(
        (o) => o.store_id === storeId && o.status === 'Preparing'
      ).length;
      if (preparingCount === 0) return;

      setOrders((prev) =>
        prev.map((o) =>
          o.store_id === storeId && o.status === 'Preparing'
            ? {
                ...o,
                status: 'Ready for Pickup',
                estimated_pickup_time: 'Ready Now',
              }
            : o
        )
      );
      addToast(
        `${getTranslation(language, 'toastBatchReadyPrefix')} ${preparingCount} ${getTranslation(language, 'toastBatchReadySuffix')}`,
        'success'
      );
    },
    [orders, language, setOrders, addToast]
  );

  const togglePrepItem = useCallback(
    (storeId: number, productId: number) => {
      const key = `${storeId}-${productId}`;
      setPrepCheckedIds((prev) => ({
        ...prev,
        [key]: !prev[key],
      }));
    },
    [setPrepCheckedIds]
  );

  const submitReview = useCallback(
    (input: {
      store_id: number;
      order_id: number;
      buyer_name: string;
      rating: number;
      comment: string;
      photo_url?: string;
    }) => {
      const nextId = reviews.reduce((maxId, r) => Math.max(maxId, r.id), 0) + 1;
      const newReview: Review = {
        id: nextId,
        store_id: input.store_id,
        order_id: input.order_id,
        buyer_name: input.buyer_name.trim(),
        rating: Math.max(1, Math.min(5, Math.round(input.rating))),
        comment: input.comment.trim(),
        ...(input.photo_url ? { photo_url: input.photo_url } : {}),
        created_at: new Date().toISOString(),
      };
      setReviews((prev) => [newReview, ...prev]);
      setOrders((prev) =>
        prev.map((o) => (o.id === input.order_id ? { ...o, has_review: true } : o))
      );
      addToast(getTranslation(language, 'toastReviewLive'), 'success');
    },
    [reviews, language, setReviews, setOrders, addToast]
  );

  const updateReview = useCallback(
    (reviewId: number, patch: { rating?: number; comment?: string; photo_url?: string | null }) => {
      setReviews((prev) =>
        prev.map((r) =>
          r.id === reviewId
            ? {
                ...r,
                ...(patch.rating !== undefined
                  ? { rating: Math.max(1, Math.min(5, Math.round(patch.rating))) }
                  : {}),
                ...(patch.comment !== undefined ? { comment: patch.comment.trim() } : {}),
                ...(patch.photo_url !== undefined
                  ? patch.photo_url
                    ? { photo_url: patch.photo_url }
                    : { photo_url: undefined }
                  : {}),
              }
            : r
        )
      );
      addToast(getTranslation(language, 'toastReviewUpdated'), 'success');
    },
    [language, setReviews, addToast]
  );

  const deleteReview = useCallback(
    (reviewId: number) => {
      const target = reviews.find((r) => r.id === reviewId);
      setReviews((prev) => prev.filter((r) => r.id !== reviewId));
      if (target) {
        setOrders((prev) =>
          prev.map((o) => (o.id === target.order_id ? { ...o, has_review: false } : o))
        );
      }
      addToast(getTranslation(language, 'toastReviewDeleted'), 'info');
    },
    [reviews, language, setReviews, setOrders, addToast]
  );

  const createStore = useCallback(
    (input: {
      store_name: string;
      campus: string;
      vendor_type: VendorType;
      seller_phone: string;
      tagline: string;
      announcement: string;
      pickup_locations: string[];
      base_prep_time_minutes: number;
      bank_details: string;
      duitnow_qr_url: string;
      instagram_handle?: string;
      telegram_handle?: string;
    }): Store | null => {
      if (!currentUser) return null;
      const resolvedCampus = input.campus.trim() || currentUser.campus || MALAYSIAN_UNIVERSITIES[0];
      const resolvedPickups = resolveStorePickupLocations({
        campus: resolvedCampus,
        pickup_locations:
          input.pickup_locations.length > 0
            ? input.pickup_locations
            : getCampusDefaultPickupSpots(resolvedCampus, customUniversities),
      });
      const nextId = stores.reduce((maxId, s) => Math.max(maxId, s.id), 0) + 1;
      const defaultSchedule = createDefaultWeeklySchedule();
      const newStore: Store = {
        id: nextId,
        owner_id: currentUser.id,
        slug: `${slugifyStoreName(input.store_name)}-${nextId}`,
        store_name: input.store_name.trim(),
        seller_name: currentUser.full_name,
        seller_phone: normalizeMalaysianPhone(input.seller_phone),
        campus: resolvedCampus,
        vendor_type: input.vendor_type,
        tagline: input.tagline.trim() || 'Direct campus self-pickup with instant DuitNow QR.',
        announcement: input.announcement.trim(),
        pickup_locations: resolvedPickups,
        base_prep_time_minutes: Math.max(2, input.base_prep_time_minutes || 6),
        duitnow_qr_url: input.duitnow_qr_url,
        bank_details: input.bank_details.trim(),
        is_open: true,
        store_status: 'open',
        operating_hours: formatWeeklyScheduleSummary(defaultSchedule, 'en'),
        weekly_schedule: defaultSchedule,
        is_pro_member: false,
        social_links: {
          instagram: input.instagram_handle?.trim() || undefined,
          telegram: input.telegram_handle?.trim() || undefined,
        },
      };
      setStores((prev) => [newStore, ...prev]);
      if (currentUser.role !== 'seller') {
        setUsers((prev) =>
          prev.map((u) => (u.id === currentUser.id ? { ...u, role: 'seller' } : u))
        );
      }
      setSellerActiveStoreId(newStore.id);
      setActivePage('seller-dashboard');
      addToast(
        `${getTranslation(language, 'toastShopLivePrefix')} "${newStore.store_name}" ${getTranslation(language, 'toastShopLiveSuffix')}`,
        'success'
      );
      return newStore;
    },
    [currentUser, stores, customUniversities, language, setStores, setUsers, addToast]
  );

  const publishCustomUniversity = useCallback(
    (input: Omit<CustomUniversity, 'added_at'>) => {
      const cleanName = input.name.trim();
      if (!cleanName) return;
      const alreadyPreset = MALAYSIAN_UNIVERSITIES.some(
        (u) => u.toLowerCase() === cleanName.toLowerCase()
      );
      if (alreadyPreset) {
        setSelectedCampus(cleanName);
        return;
      }

      setCustomUniversities((prev) => {
        const exists = prev.some((u) => u.name.toLowerCase() === cleanName.toLowerCase());
        if (exists) return prev;
        return [
          ...prev,
          {
            ...input,
            name: cleanName,
            added_at: new Date().toISOString(),
          },
        ];
      });
      setSelectedCampus(cleanName);
      addToast(
        `${getTranslation(language, 'toastUniversityPublishedPrefix')} ${cleanName}!`,
        'success'
      );
    },
    [language, setCustomUniversities, setSelectedCampus, addToast]
  );

  const updateStore = useCallback(
    (storeId: number, patch: Partial<Store>) => {
      setStores((prev) =>
        prev.map((s) => {
          if (s.id !== storeId) return s;
          const nextCampus = patch.campus ?? s.campus;
          const nextLocations = resolveStorePickupLocations({
            campus: nextCampus,
            pickup_locations: patch.pickup_locations ?? s.pickup_locations,
          });
          return { ...s, ...patch, campus: nextCampus, pickup_locations: nextLocations };
        })
      );
      addToast(getTranslation(language, 'toastSettingsSaved'), 'success');
    },
    [language, setStores, addToast]
  );

  const updateUserBadgePrefs = useCallback(
    (userId: string, prefs: { equipped_badge_id?: string | null; show_badge?: boolean }) => {
      setUsers((prev) =>
        prev.map((u) => (u.id === userId ? { ...u, ...prefs } : u))
      );
      addToast(getTranslation(language, 'toastBadgeUpdated'), 'success');
    },
    [language, setUsers, addToast]
  );

  const updateStoreBadgePrefs = useCallback(
    (storeId: number, prefs: { equipped_badge_id?: string | null; show_badge?: boolean }) => {
      setStores((prev) =>
        prev.map((s) => (s.id === storeId ? { ...s, ...prefs } : s))
      );
      addToast(getTranslation(language, 'toastBadgeUpdated'), 'success');
    },
    [language, setStores, addToast]
  );

  const bookProAdSlot = useCallback(
    (storeId: number, productId: number, productName: string) => {
      const store = stores.find((s) => s.id === storeId);
      if (!store) return;
      if (!store.is_pro_member) {
        addToast(getTranslation(language, 'toastAdProOnly'), 'warning');
        return;
      }
      const check = canBookProAdSlot(adBookings, storeId, productId);
      if (!check.ok) {
        const key =
          check.reason === 'active_limit'
            ? 'toastAdCapActive'
            : check.reason === 'monthly_limit'
              ? 'toastAdCapMonthly'
              : 'toastAdCooldown';
        addToast(getTranslation(language, key), 'warning');
        return;
      }
      setAdBookings((prev) => [
        ...prev,
        { store_id: storeId, product_id: productId, posted_at: new Date().toISOString() },
      ]);
      const bookedToast = `${getTranslation(language, 'toastAdBookedPrefix')} ${productName}! ${getTranslation(language, 'toastAdBookedSuffix')}`;
      addToast(bookedToast, 'success');
      notify(
        getTranslation(language, 'notifAdTitle'),
        `${productName} · ${getTranslation(language, 'adSlotDaysSuffix')}`,
        'ad',
        store.owner_id,
        [productName, getTranslation(language, 'adSlotRulesLabel')].join('\n')
      );
    },
    [stores, adBookings, language, setAdBookings, addToast, notify]
  );

  const cancelProAdSlot = useCallback(
    (storeId: number, productId: number) => {
      setAdBookings((prev) =>
        prev.filter((b) => !(b.store_id === storeId && b.product_id === productId))
      );
      addToast(getTranslation(language, 'toastAdCancelled'), 'info');
    },
    [language, setAdBookings, addToast]
  );

  const setStoreStatus = useCallback(
    (storeId: number, status: StoreStatus, breakUntil?: string) => {
      setStores((prev) =>
        prev.map((s) => {
          if (s.id !== storeId) return s;
          const isOpen = status === 'open';
          const nextBreakUntil =
            status === 'paused' ? (breakUntil?.trim() || s.break_until || undefined) : undefined;
          if (
            s.store_status === status &&
            s.is_open === isOpen &&
            (status !== 'paused' || s.break_until === nextBreakUntil)
          ) {
            return s;
          }
          const statusToastKey =
            status === 'open'
              ? 'toastStoreOpenedSuffix'
              : status === 'paused'
                ? 'toastStorePausedSuffix'
                : 'toastStoreClosedSuffix';
          const tone: ToastMessage['type'] = status === 'open' ? 'info' : 'warning';
          addToast(`${s.store_name} ${getTranslation(language, statusToastKey)}`, tone);
          return {
            ...s,
            is_open: isOpen,
            store_status: status,
            break_until: nextBreakUntil,
            break_note: undefined,
          };
        })
      );
    },
    [language, setStores, addToast]
  );

  const toggleStoreOpen = useCallback(
    (storeId: number) => {
      setStores((prev) =>
        prev.map((s) => {
          if (s.id !== storeId) return s;
          const next = !s.is_open;
          addToast(
            next
              ? `${s.store_name} ${getTranslation(language, 'toastStoreOpenedSuffix')}`
              : `${s.store_name} ${getTranslation(language, 'toastStorePausedSuffix')}`,
            next ? 'info' : 'warning'
          );
          return { ...s, is_open: next };
        })
      );
    },
    [language, setStores, addToast]
  );

  const addProduct = useCallback(
    (input: {
      store_id: number;
      name: string;
      description: string;
      price: number;
      stock: number;
      prep_time_minutes?: number;
      image_url: string;
      tags?: string[];
    }) => {
      const nextId = products.reduce((maxId, p) => Math.max(maxId, p.id), 300) + 1;
      const nextStock = Math.max(0, Math.floor(input.stock));
      const newProduct: Product = {
        id: nextId,
        store_id: input.store_id,
        name: input.name.trim(),
        description: input.description.trim(),
        price: Math.round(input.price * 100) / 100,
        stock: nextStock,
        prep_time_minutes: Math.max(1, Math.floor(input.prep_time_minutes ?? 4)),
        image_url: input.image_url.trim(),
        tags: input.tags && input.tags.length > 0 ? input.tags : ['Fresh Drop'],
        is_available: nextStock > 0,
      };
      setProducts((prev) => [newProduct, ...prev]);
      addToast(`${getTranslation(language, 'toastAddedItemPrefix')} "${newProduct.name}"`, 'success');
    },
    [products, language, setProducts, addToast]
  );

  const updateProduct = useCallback(
    (productId: number, patch: Partial<Product>) => {
      setProducts((prev) =>
        prev.map((p) => {
          if (p.id !== productId) return p;
          const nextStock =
            patch.stock !== undefined ? Math.max(0, Math.floor(patch.stock)) : p.stock;
          return {
            ...p,
            ...patch,
            stock: nextStock,
            is_available: nextStock > 0,
          };
        })
      );
      addToast(getTranslation(language, 'toastUpdatedItem'), 'success');
    },
    [language, setProducts, addToast]
  );

  const changeProductStock = useCallback(
    (productId: number, value: number, mode: 'delta' | 'set') => {
      setProducts((prev) => adjustProductStock(prev, productId, value, mode));
      const target = products.find((p) => p.id === productId);
      if (target) {
        const nextStock =
          mode === 'set' ? Math.max(0, value) : Math.max(0, target.stock + value);
        addToast(
          `${target.name}: ${getTranslation(language, 'toastStockUpdatedPrefix')} ${nextStock}.`,
          nextStock === 0 ? 'warning' : 'info'
        );
      }
    },
    [products, language, setProducts, addToast]
  );

  const deleteProduct = useCallback(
    (productId: number) => {
      const target = products.find((p) => p.id === productId);
      setProducts((prev) => prev.filter((p) => p.id !== productId));
      if (target) {
        addToast(`${getTranslation(language, 'toastRemovedItemPrefix')} "${target.name}".`, 'warning');
      }
    },
    [products, language, setProducts, addToast]
  );

  return {
    isLoading: cloud.isLoading,
    loadError: cloud.loadError,
    users,
    stores,
    products,
    orders,
    reviews,
    currentUser,
    userStores,
    activeSellerStore,
    setSellerActiveStoreId,
    myOrders,
    activeOrderCount,
    selectedStore,
    activePage,
    cartsByStore,
    cartNotesByStore,
    prepCheckedIds,
    language,
    setLanguage,
    theme,
    toggleTheme,
    selectedCampus,
    setSelectedCampus,
    customUniversities,
    publishCustomUniversity,
    availableCampuses,
    toasts,
    dismissToast,
    addToast,
    visitStore,
    navigateTo,
    signIn,
    registerPendingUser,
    logout,
    setCartQty,
    setCartNote,
    clearStoreCart,
    submitOrder,
    updateOrderStatus,
    confirmBuyerReceipt,
    completeSellerHandover,
    batchMarkAllReady,
    togglePrepItem,
    submitReview,
    updateReview,
    deleteReview,
    createStore,
    updateStore,
    updateUserBadgePrefs,
    updateStoreBadgePrefs,
    notifications,
    notify,
    markNotificationsRead,
    deleteNotifications,
    restoreNotifications,
    adBookings,
    bookProAdSlot,
    cancelProAdSlot,
    setStoreStatus,
    toggleStoreOpen,
    addProduct,
    updateProduct,
    changeProductStock,
    deleteProduct,
  };
}
