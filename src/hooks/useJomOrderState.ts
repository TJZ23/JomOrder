import { useCallback, useMemo, useState } from 'react';
import { SEED_ORDERS, SEED_PRODUCTS, SEED_STORES, SEED_USERS } from '../data/seedData';
import { generateDuitNowQrDataUrl } from '../data/svgAssets';
import type {
  ActivePage,
  CartMap,
  Order,
  OrderItem,
  OrderStatus,
  PickupMethod,
  Product,
  Store,
  StoreCategory,
  ToastMessage,
  UserProfile,
  UserRole,
} from '../types/jomorder';
import {
  adjustProductStock,
  isMalaysianStudentEmail,
  normalizeMalaysianPhone,
  placeOrderTransition,
  slugifyStoreName,
  updateOrderStatusTransition,
} from '../utils/commerce';
import { useLocalStorage } from './useLocalStorage';

const STORAGE_KEYS = {
  users: 'jomorder_v1_users',
  stores: 'jomorder_v1_stores',
  products: 'jomorder_v1_products',
  orders: 'jomorder_v1_orders',
  currentUserId: 'jomorder_v1_current_user_id',
  carts: 'jomorder_v1_carts',
  guestOrderIds: 'jomorder_v1_guest_order_ids',
};

export function useJomOrderState() {
  const [users, setUsers] = useLocalStorage<UserProfile[]>(STORAGE_KEYS.users, SEED_USERS);
  const [stores, setStores] = useLocalStorage<Store[]>(STORAGE_KEYS.stores, SEED_STORES);
  const [products, setProducts] = useLocalStorage<Product[]>(STORAGE_KEYS.products, SEED_PRODUCTS);
  const [orders, setOrders] = useLocalStorage<Order[]>(STORAGE_KEYS.orders, SEED_ORDERS);
  const [currentUserId, setCurrentUserId] = useLocalStorage<string | null>(
    STORAGE_KEYS.currentUserId,
    'user-ali'
  );
  const [cartsByStore, setCartsByStore] = useLocalStorage<Record<number, CartMap>>(
    STORAGE_KEYS.carts,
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
    }, 3600);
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
        (o) => o.status === 'Pending Verification' || o.status === 'Confirmed & Preparing'
      ).length,
    [myOrders]
  );

  const selectedStore = useMemo(
    () => stores.find((s) => s.id === selectedStoreId) ?? stores[0] ?? null,
    [stores, selectedStoreId]
  );

  // Navigation helpers
  const visitStore = useCallback((storeId: number) => {
    setSelectedStoreId(storeId);
    setActivePage('storefront');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const navigateTo = useCallback((page: ActivePage) => {
    setActivePage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  // Auth actions
  const switchDemoUser = useCallback(
    (userId: string | null) => {
      setCurrentUserId(userId);
      if (!userId) {
        addToast('Signed out to Guest mode.', 'info');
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
        } else if (user.role === 'seller' && activePage === 'my-orders') {
          setActivePage('seller-dashboard');
        }
      }
    },
    [users, activePage, setCurrentUserId, addToast]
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
      const newUser: UserProfile = {
        id: `user-${Date.now()}`,
        email: normalized,
        password: input.password,
        full_name: input.full_name.trim(),
        phone: normalizeMalaysianPhone(input.phone),
        role: input.role,
        is_verified: false,
        is_student_email: isMalaysianStudentEmail(normalized),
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
      addToast('Account verified! Welcome to JomOrder.', 'success');
    },
    [setUsers, setCurrentUserId, addToast]
  );

  const logout = useCallback(() => {
    setCurrentUserId(null);
    if (activePage === 'seller-dashboard') {
      setActivePage('marketplace');
    }
    addToast('You have been logged out.', 'info');
  }, [setCurrentUserId, activePage, addToast]);

  // Cart actions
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

  const clearStoreCart = useCallback(
    (storeId: number) => {
      setCartsByStore((prev) => {
        const next = { ...prev };
        delete next[storeId];
        return next;
      });
    },
    [setCartsByStore]
  );

  // Checkout / Order placement
  const submitOrder = useCallback(
    (params: {
      store: Store;
      buyerName: string;
      buyerPhone: string;
      pickupMethod: PickupMethod;
      pickupDetail: string;
      items: OrderItem[];
      paymentProofUrl: string;
    }): Order => {
      const buyerId = currentUser ? currentUser.id : `guest-${normalizeMalaysianPhone(params.buyerPhone)}`;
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
      addToast(`Order #${result.newOrder.id} submitted for verification!`, 'success');
      return result.newOrder;
    },
    [currentUser, orders, products, setOrders, setProducts, setGuestOrderIds, clearStoreCart, addToast]
  );

  // Seller order status transition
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
      if (nextStatus === 'Confirmed & Preparing') {
        addToast(`Order #${orderId} verified & confirmed.`, 'success');
      } else if (nextStatus === 'Ready / Completed') {
        addToast(`Order #${orderId} marked as Ready / Completed.`, 'success');
      } else if (nextStatus === 'Rejected') {
        addToast(`Order #${orderId} rejected and stock restored.`, 'info');
      }
    },
    [orders, products, setOrders, setProducts, addToast]
  );

  // Store creation & updates
  const createStore = useCallback(
    (input: {
      store_name: string;
      category: StoreCategory;
      seller_phone: string;
      announcement: string;
      pickup_locations: string[];
      delivery_fee: number;
      duitnow_qr_url: string;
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
        announcement: input.announcement.trim(),
        pickup_locations: input.pickup_locations,
        delivery_fee: input.delivery_fee,
        duitnow_qr_url:
          input.duitnow_qr_url || generateDuitNowQrDataUrl(input.store_name, `MY-JOM-${nextId}00`),
        is_open: true,
      };
      setStores((prev) => [newStore, ...prev]);
      if (currentUser.role !== 'seller') {
        setUsers((prev) =>
          prev.map((u) => (u.id === currentUser.id ? { ...u, role: 'seller' } : u))
        );
      }
      setSellerActiveStoreId(newStore.id);
      setActivePage('seller-dashboard');
      addToast(`Shop "${newStore.store_name}" is now live!`, 'success');
      return newStore;
    },
    [currentUser, stores, setStores, setUsers, addToast]
  );

  const updateStore = useCallback(
    (storeId: number, patch: Partial<Store>) => {
      setStores((prev) =>
        prev.map((s) => (s.id === storeId ? { ...s, ...patch } : s))
      );
      addToast('Store settings updated.', 'success');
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
            next ? `${s.store_name} is now Open for orders.` : `${s.store_name} is now Closed.`,
            'info'
          );
          return { ...s, is_open: next };
        })
      );
    },
    [setStores, addToast]
  );

  // Product management
  const addProduct = useCallback(
    (input: {
      store_id: number;
      name: string;
      description: string;
      price: number;
      stock: number;
      image_url: string;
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
        is_available: Math.max(0, Math.floor(input.stock)) > 0,
      };
      setProducts((prev) => [newProduct, ...prev]);
      addToast(`Added "${newProduct.name}" to inventory.`, 'success');
    },
    [products, setProducts, addToast]
  );

  const updateProduct = useCallback(
    (productId: number, patch: Partial<Product>) => {
      setProducts((prev) =>
        prev.map((p) => {
          if (p.id !== productId) return p;
          const nextStock = patch.stock !== undefined ? Math.max(0, Math.floor(patch.stock)) : p.stock;
          return {
            ...p,
            ...patch,
            stock: nextStock,
            is_available: nextStock > 0,
          };
        })
      );
      addToast('Product updated.', 'success');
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
        addToast(`${target.name}: stock updated to ${nextStock}.`, 'info');
      }
    },
    [products, setProducts, addToast]
  );

  const deleteProduct = useCallback(
    (productId: number) => {
      const target = products.find((p) => p.id === productId);
      setProducts((prev) => prev.filter((p) => p.id !== productId));
      if (target) {
        addToast(`Removed "${target.name}".`, 'info');
      }
    },
    [products, setProducts, addToast]
  );

  const resetDemoData = useCallback(() => {
    setUsers(SEED_USERS);
    setStores(SEED_STORES);
    setProducts(SEED_PRODUCTS);
    setOrders(SEED_ORDERS);
    setCurrentUserId('user-ali');
    setCartsByStore({});
    setGuestOrderIds([]);
    setActivePage('marketplace');
    addToast('Demo data restored to initial Malaysian seed dataset.', 'info');
  }, [
    setUsers,
    setStores,
    setProducts,
    setOrders,
    setCurrentUserId,
    setCartsByStore,
    setGuestOrderIds,
    addToast,
  ]);

  return {
    users,
    stores,
    products,
    orders,
    currentUser,
    userStores,
    activeSellerStore,
    setSellerActiveStoreId,
    myOrders,
    activeOrderCount,
    selectedStore,
    activePage,
    cartsByStore,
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
    clearStoreCart,
    submitOrder,
    updateOrderStatus,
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
