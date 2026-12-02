import { useCallback, useMemo, useState } from 'react';
import {
  SEED_ORDERS,
  SEED_PRODUCTS,
  SEED_REVIEWS,
  SEED_STORES,
  SEED_USERS,
} from '../data/seedData';
import { generateDuitNowQrDataUrl } from '../data/svgAssets';
import type {
  ActivePage,
  AIReceiptScanResult,
  CartMap,
  CartNotesMap,
  FulfillmentType,
  Order,
  OrderItem,
  OrderStatus,
  Product,
  Review,
  Store,
  StoreCategory,
  ToastMessage,
  UserProfile,
  UserRole,
} from '../types/jomorder';
import {
  adjustProductStock,
  generateAiReceiptReport,
  isMalaysianStudentEmail,
  normalizeMalaysianPhone,
  placeOrderTransition,
  slugifyStoreName,
  updateOrderStatusTransition,
} from '../utils/commerce';
import { useLocalStorage } from './useLocalStorage';

const STORAGE_KEYS = {
  users: 'jomorder_v4_users',
  stores: 'jomorder_v4_stores',
  products: 'jomorder_v4_products',
  orders: 'jomorder_v4_orders',
  reviews: 'jomorder_v4_reviews',
  currentUserId: 'jomorder_v4_current_user_id',
  carts: 'jomorder_v4_carts',
  cartNotes: 'jomorder_v4_cart_notes',
  prepChecked: 'jomorder_v4_prep_checked',
  guestOrderIds: 'jomorder_v4_guest_order_ids',
};

export function useJomOrderState() {
  const [users, setUsers] = useLocalStorage<UserProfile[]>(STORAGE_KEYS.users, SEED_USERS);
  const [stores, setStores] = useLocalStorage<Store[]>(STORAGE_KEYS.stores, SEED_STORES);
  const [products, setProducts] = useLocalStorage<Product[]>(STORAGE_KEYS.products, SEED_PRODUCTS);
  const [orders, setOrders] = useLocalStorage<Order[]>(STORAGE_KEYS.orders, SEED_ORDERS);
  const [reviews, setReviews] = useLocalStorage<Review[]>(STORAGE_KEYS.reviews, SEED_REVIEWS);
  const [currentUserId, setCurrentUserId] = useLocalStorage<string | null>(
    STORAGE_KEYS.currentUserId,
    'user-ali'
  );
  const [cartsByStore, setCartsByStore] = useLocalStorage<Record<number, CartMap>>(
    STORAGE_KEYS.carts,
    {}
  );
  const [cartNotesByStore, setCartNotesByStore] = useLocalStorage<Record<number, CartNotesMap>>(
    STORAGE_KEYS.cartNotes,
    {}
  );
  const [prepCheckedIds, setPrepCheckedIds] = useLocalStorage<Record<string, boolean>>(
    STORAGE_KEYS.prepChecked,
    {}
  );
  const [guestOrderIds, setGuestOrderIds] = useLocalStorage<number[]>(
    STORAGE_KEYS.guestOrderIds,
    []
  );

  const [activePage, setActivePage] = useState<ActivePage>('marketplace');
  const [selectedStoreId, setSelectedStoreId] = useState<number>(SEED_STORES[0].id);
  const [sellerActiveStoreId, setSellerActiveStoreId] = useState<number | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const addToast = useCallback((text: string, type: ToastMessage['type'] = 'success') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev, { id, type, text }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3000);
  }, []);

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
          o.status === 'Preparing Order' ||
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

  const switchDemoUser = useCallback(
    (userId: string | null) => {
      setCurrentUserId(userId);
      if (!userId) {
        addToast('Switched to Instant Guest Buyer mode.', 'info');
        if (activePage === 'seller-dashboard') {
          setActivePage('marketplace');
        }
        return;
      }
      const user = users.find((u) => u.id === userId);
      if (user) {
        addToast(`Switched to ${user.full_name} (${user.role}).`, 'info');
        if (user.role === 'buyer' && activePage === 'seller-dashboard') {
          setActivePage('marketplace');
        } else if (user.role === 'seller') {
          const firstOwned = stores.find((s) => s.owner_id === user.id);
          if (firstOwned) {
            setSellerActiveStoreId(firstOwned.id);
          }
          setActivePage('seller-dashboard');
        }
      }
    },
    [users, stores, activePage, setCurrentUserId, addToast]
  );

  const signIn = useCallback(
    (email: string, password: string): { ok: boolean; error?: string; user?: UserProfile } => {
      const normalized = email.trim().toLowerCase();
      const found = users.find((u) => u.email.toLowerCase() === normalized);
      if (!found || found.password !== password) {
        return { ok: false, error: 'Invalid email or password. Try one of the demo accounts below.' };
      }
      setCurrentUserId(found.id);
      addToast(`Welcome back, ${found.full_name}!`, 'success');
      return { ok: true, user: found };
    },
    [users, setCurrentUserId, addToast]
  );

  const registerPendingUser = useCallback(
    (input: {
      full_name: string;
      email: string;
      phone: string;
      role: UserRole;
      password: string;
    }): { ok: boolean; error?: string; user?: UserProfile } => {
      const normalized = input.email.trim().toLowerCase();
      if (users.some((u) => u.email.toLowerCase() === normalized)) {
        return { ok: false, error: 'An account with this email already exists.' };
      }
      const isEdu = isMalaysianStudentEmail(normalized);
      const newUser: UserProfile = {
        id: `user-${Date.now()}`,
        email: normalized,
        password: input.password,
        full_name: input.full_name.trim(),
        phone: normalizeMalaysianPhone(input.phone),
        role: input.role,
        is_verified: false,
        is_student_email: isEdu,
        university: isEdu ? 'Malaysian Campus (.edu.my)' : undefined,
        created_at: new Date().toISOString(),
      };
      setUsers((prev) => [...prev, newUser]);
      return { ok: true, user: newUser };
    },
    [users, setUsers]
  );

  const verifyUserOtp = useCallback(
    (userId: string) => {
      setUsers((prev) =>
        prev.map((u) => (u.id === userId ? { ...u, is_verified: true } : u))
      );
      setCurrentUserId(userId);
      addToast('Account verified! Welcome to JomOrder Pro.', 'success');
    },
    [setUsers, setCurrentUserId, addToast]
  );

  const logout = useCallback(() => {
    setCurrentUserId(null);
    if (activePage === 'seller-dashboard') {
      setActivePage('marketplace');
    }
    addToast('Logged out to Guest mode.', 'info');
  }, [setCurrentUserId, activePage, addToast]);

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
      fulfillmentType: FulfillmentType;
      fulfillmentDetail: string;
      batchSlot: string;
      items: OrderItem[];
      paymentProofUrl: string;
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
      addToast(
        `Order #${result.newOrder.id} placed! Collection PIN: #${result.newOrder.pickup_pin}`,
        'success'
      );
      return result.newOrder;
    },
    [currentUser, orders, products, setOrders, setProducts, setGuestOrderIds, clearStoreCart, addToast]
  );

  const updateOrderStatus = useCallback(
    (orderId: number, nextStatus: OrderStatus) => {
      const result = updateOrderStatusTransition({
        orderId,
        nextStatus,
        orders,
        products,
      });
      setOrders(result.orders);
      setProducts(result.products);
      if (nextStatus === 'Preparing Order') {
        addToast(`Order #${orderId} verified — now preparing!`, 'success');
      } else if (nextStatus === 'Ready for Pickup') {
        addToast(`Order #${orderId} is Ready for Pickup!`, 'success');
      } else if (nextStatus === 'Completed') {
        addToast(`Order #${orderId} handed over & completed!`, 'success');
      } else if (nextStatus === 'Rejected') {
        addToast(`Order #${orderId} rejected and stock restored.`, 'warning');
      }
    },
    [orders, products, setOrders, setProducts, addToast]
  );

  const attachAiReport = useCallback(
    (orderId: number, report: AIReceiptScanResult) => {
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, ai_scan_result: report } : o))
      );
      addToast(
        `AI Scanner matched ${report.reference_no} (${report.confidence_score}% Verified).`,
        'info'
      );
    },
    [setOrders, addToast]
  );

  const autoVerifyAndConfirmOrder = useCallback(
    (orderId: number, report: AIReceiptScanResult) => {
      const result = updateOrderStatusTransition({
        orderId,
        nextStatus: 'Preparing Order',
        orders,
        products,
      });
      setOrders(
        result.orders.map((o) => (o.id === orderId ? { ...o, ai_scan_result: report } : o))
      );
      setProducts(result.products);
      addToast(`AI Auto-Verified & moved Order #${orderId} to Preparing!`, 'success');
    },
    [orders, products, setOrders, setProducts, addToast]
  );

  const batchVerifyAllPending = useCallback(
    (storeId: number) => {
      const pendingCount = orders.filter(
        (o) => o.store_id === storeId && o.status === 'Pending Verification'
      ).length;
      if (pendingCount === 0) return;

      setOrders((prev) =>
        prev.map((o) =>
          o.store_id === storeId && o.status === 'Pending Verification'
            ? {
                ...o,
                status: 'Preparing Order',
                ai_scan_result: o.ai_scan_result ?? generateAiReceiptReport(o),
              }
            : o
        )
      );
      addToast(`Verified all ${pendingCount} pending receipts!`, 'success');
    },
    [orders, setOrders, addToast]
  );

  const batchMarkAllReady = useCallback(
    (storeId: number) => {
      const preparingCount = orders.filter(
        (o) => o.store_id === storeId && o.status === 'Preparing Order'
      ).length;
      if (preparingCount === 0) return;

      setOrders((prev) =>
        prev.map((o) =>
          o.store_id === storeId && o.status === 'Preparing Order'
            ? { ...o, status: 'Ready for Pickup' }
            : o
        )
      );
      addToast(
        `Drop Ready! Alerted ${preparingCount} buyer${preparingCount > 1 ? 's' : ''} — Pickup Passes updated!`,
        'success'
      );
    },
    [orders, setOrders, addToast]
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
      addToast('Thanks! Your drop photo review is now live.', 'success');
    },
    [reviews, setReviews, setOrders, addToast]
  );

  const createStore = useCallback(
    (input: {
      store_name: string;
      category: StoreCategory;
      seller_phone: string;
      tagline: string;
      announcement: string;
      pickup_locations: string[];
      drop_batches: string[];
      delivery_fee: number;
      free_delivery_threshold: number;
      bank_details: string;
      duitnow_qr_url: string;
      instagram_handle?: string;
    }): Store | null => {
      if (!currentUser) return null;
      const nextId = stores.reduce((maxId, s) => Math.max(maxId, s.id), 0) + 1;
      const newStore: Store = {
        id: nextId,
        owner_id: currentUser.id,
        slug: `${slugifyStoreName(input.store_name)}-${nextId}`,
        store_name: input.store_name.trim(),
        seller_name: currentUser.full_name,
        seller_phone: normalizeMalaysianPhone(input.seller_phone),
        category: input.category,
        tagline: input.tagline.trim() || 'Fresh campus drops & zero-chaos DuitNow checkout.',
        announcement: input.announcement.trim(),
        pickup_locations: input.pickup_locations,
        drop_batches:
          input.drop_batches.length > 0
            ? input.drop_batches
            : ['Today 4:30 PM (Dorm Drop)', 'Tomorrow 9:00 AM (Library Meetup)', 'Flexible Meetup'],
        delivery_fee: input.delivery_fee,
        free_delivery_threshold: input.free_delivery_threshold,
        duitnow_qr_url:
          input.duitnow_qr_url || generateDuitNowQrDataUrl(input.store_name, `MY-JOM-${nextId}00`),
        bank_details:
          input.bank_details.trim() || `Maybank 164289001122 - ${currentUser.full_name}`,
        is_open: true,
        instagram_handle: input.instagram_handle?.trim() || undefined,
      };
      setStores((prev) => [newStore, ...prev]);
      if (currentUser.role !== 'seller') {
        setUsers((prev) =>
          prev.map((u) => (u.id === currentUser.id ? { ...u, role: 'seller' } : u))
        );
      }
      setSellerActiveStoreId(newStore.id);
      setActivePage('seller-dashboard');
      addToast(`Creator shop "${newStore.store_name}" is now live!`, 'success');
      return newStore;
    },
    [currentUser, stores, setStores, setUsers, addToast]
  );

  const updateStore = useCallback(
    (storeId: number, patch: Partial<Store>) => {
      setStores((prev) => prev.map((s) => (s.id === storeId ? { ...s, ...patch } : s)));
      addToast('Creator shop settings saved.', 'success');
    },
    [setStores, addToast]
  );

  const toggleStoreOpen = useCallback(
    (storeId: number) => {
      setStores((prev) =>
        prev.map((s) => {
          if (s.id !== storeId) return s;
          const next = !s.is_open;
          addToast(
            next ? `${s.store_name} is now Open for drops.` : `${s.store_name} is now Paused.`,
            next ? 'info' : 'warning'
          );
          return { ...s, is_open: next };
        })
      );
    },
    [setStores, addToast]
  );

  const addProduct = useCallback(
    (input: {
      store_id: number;
      name: string;
      description: string;
      price: number;
      stock: number;
      image_url: string;
      tags?: string[];
    }) => {
      const nextId = products.reduce((maxId, p) => Math.max(maxId, p.id), 100) + 1;
      const newProduct: Product = {
        id: nextId,
        store_id: input.store_id,
        name: input.name.trim(),
        description: input.description.trim(),
        price: Math.round(input.price * 100) / 100,
        stock: Math.max(0, Math.floor(input.stock)),
        image_url: input.image_url.trim(),
        tags: input.tags && input.tags.length > 0 ? input.tags : ['Fresh Drop'],
        is_available: Math.max(0, Math.floor(input.stock)) > 0,
      };
      setProducts((prev) => [newProduct, ...prev]);
      addToast(`Added "${newProduct.name}" to your drop!`, 'success');
    },
    [products, setProducts, addToast]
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
      addToast('Drop item updated.', 'success');
    },
    [setProducts, addToast]
  );

  const changeProductStock = useCallback(
    (productId: number, value: number, mode: 'delta' | 'set') => {
      setProducts((prev) => adjustProductStock(prev, productId, value, mode));
      const target = products.find((p) => p.id === productId);
      if (target) {
        const nextStock =
          mode === 'set' ? Math.max(0, value) : Math.max(0, target.stock + value);
        addToast(
          `${target.name}: stock updated to ${nextStock}.`,
          nextStock === 0 ? 'warning' : 'info'
        );
      }
    },
    [products, setProducts, addToast]
  );

  const deleteProduct = useCallback(
    (productId: number) => {
      const target = products.find((p) => p.id === productId);
      setProducts((prev) => prev.filter((p) => p.id !== productId));
      if (target) {
        addToast(`Removed "${target.name}".`, 'warning');
      }
    },
    [products, setProducts, addToast]
  );

  // Judge Guided Tour helpers
  const startExpressCheckoutTour = useCallback(() => {
    setCurrentUserId(null); // Guest buyer mode
    setSelectedStoreId(1); // Chloe's Matcha & Artisan Bakes
    setCartsByStore((prev) => ({
      ...prev,
      1: {
        101: 1,
        102: 1,
      },
    }));
    setCartNotesByStore((prev) => ({
      ...prev,
      1: {
        101: 'Less sweet please',
      },
    }));
    setActivePage('storefront');
    addToast('Guest Express Tour: 2 items from Chloe’s Bakes ready in DuitNow Checkout!', 'info');
  }, [setCurrentUserId, setCartsByStore, setCartNotesByStore, addToast]);

  const resetDemoData = useCallback(() => {
    try {
      Object.keys(window.localStorage).forEach((key) => {
        if (key.startsWith('jomorder_')) {
          window.localStorage.removeItem(key);
        }
      });
    } catch {
      // Ignore storage removal errors
    }
    setUsers(SEED_USERS);
    setStores(SEED_STORES);
    setProducts(SEED_PRODUCTS);
    setOrders(SEED_ORDERS);
    setReviews(SEED_REVIEWS);
    setCurrentUserId('user-ali');
    setCartsByStore({});
    setCartNotesByStore({});
    setPrepCheckedIds({});
    setGuestOrderIds([]);
    setActivePage('marketplace');
    addToast('Hackathon Demo State restored cleanly!', 'info');
  }, [
    setUsers,
    setStores,
    setProducts,
    setOrders,
    setReviews,
    setCurrentUserId,
    setCartsByStore,
    setCartNotesByStore,
    setPrepCheckedIds,
    setGuestOrderIds,
    addToast,
  ]);

  return {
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
    toasts,
    dismissToast,
    addToast,
    visitStore,
    navigateTo,
    switchDemoUser,
    signIn,
    registerPendingUser,
    verifyUserOtp,
    logout,
    setCartQty,
    setCartNote,
    clearStoreCart,
    submitOrder,
    updateOrderStatus,
    attachAiReport,
    autoVerifyAndConfirmOrder,
    batchVerifyAllPending,
    batchMarkAllReady,
    startExpressCheckoutTour,
    togglePrepItem,
    submitReview,
    createStore,
    updateStore,
    toggleStoreOpen,
    addProduct,
    updateProduct,
    changeProductStock,
    deleteProduct,
    resetDemoData,
  };
}
