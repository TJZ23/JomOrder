import { Compass, PlusCircle, RotateCcw, Sparkles, Ticket } from 'lucide-react';
import { useState } from 'react';
import { AuthModal } from './components/AuthModal';
import { CartDrawer } from './components/CartDrawer';
import { CheckoutModal } from './components/CheckoutModal';
import { CreateStoreModal } from './components/CreateStoreModal';
import { JudgeTourBanner } from './components/JudgeTourBanner';
import { MarketplaceView } from './components/MarketplaceView';
import { MyOrdersView } from './components/MyOrdersView';
import { Navbar } from './components/Navbar';
import { ReceiptLightboxModal } from './components/ReceiptLightboxModal';
import { ReviewModal } from './components/ReviewModal';
import { SellerDashboardView } from './components/SellerDashboardView';
import { ShareShopModal } from './components/ShareShopModal';
import { StorefrontView } from './components/StorefrontView';
import { ToastContainer } from './components/ToastContainer';
import { useJomOrderState } from './hooks/useJomOrderState';
import type { Order, Store } from './types/jomorder';

export default function App() {
  const {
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
  } = useJomOrderState();

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authInitialMode, setAuthInitialMode] = useState<'signin' | 'signup'>('signin');
  const [createStoreModalOpen, setCreateStoreModalOpen] = useState(false);
  const [cartDrawerOpen, setCartDrawerOpen] = useState(false);
  const [checkoutModalOpen, setCheckoutModalOpen] = useState(false);
  const [shareShopStore, setShareShopStore] = useState<Store | null>(null);
  const [reviewOrder, setReviewOrder] = useState<Order | null>(null);
  const [receiptModalOrderId, setReceiptModalOrderId] = useState<number | null>(null);
  const [receiptAutoScan, setReceiptAutoScan] = useState(false);

  const [expressPinSignal, setExpressPinSignal] = useState(0);
  const [autoScanPendingSignal, setAutoScanPendingSignal] = useState(0);

  const handleOpenAuth = (mode: 'signin' | 'signup' = 'signin') => {
    setAuthInitialMode(mode);
    setAuthModalOpen(true);
  };

  const handleOpenCreateStore = () => {
    if (!currentUser) {
      handleOpenAuth('signup');
      return;
    }
    setCreateStoreModalOpen(true);
  };

  const handleOpenReceipt = (order: Order, autoScan = false) => {
    setReceiptAutoScan(autoScan);
    setReceiptModalOrderId(order.id);
  };

  // Interactive Judge 60-Second Guided Tour handlers
  const handleTourExpressCheckout = () => {
    startExpressCheckoutTour();
    setCartDrawerOpen(false);
    setCheckoutModalOpen(true);
  };

  const handleTourCreatorAiScanner = () => {
    switchDemoUser('user-chloe');
    setSellerActiveStoreId(1);
    navigateTo('seller-dashboard');
    setAutoScanPendingSignal((n) => n + 1);
  };

  const handleTourRapidPinKeypad = () => {
    switchDemoUser('user-chloe');
    setSellerActiveStoreId(1);
    navigateTo('seller-dashboard');
    setExpressPinSignal((n) => n + 1);
    addToast('POS Rapid PIN Keypad ready with #4821 — inspect items & hand over!', 'info');
  };

  const receiptModalOrder =
    receiptModalOrderId !== null
      ? orders.find((o) => o.id === receiptModalOrderId) ?? null
      : null;

  const isSellerOrOwner = currentUser?.role === 'seller' || userStores.length > 0;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <Navbar
        activePage={activePage}
        currentUser={currentUser}
        activeOrderCount={activeOrderCount}
        hasOwnedStores={userStores.length > 0}
        onNavigate={navigateTo}
        onOpenAuth={handleOpenAuth}
        onOpenCreateStore={handleOpenCreateStore}
        onSwitchDemoUser={switchDemoUser}
        onLogout={logout}
        onResetDemoData={resetDemoData}
      />

      <JudgeTourBanner
        onTestExpressCheckout={handleTourExpressCheckout}
        onTestCreatorAiScanner={handleTourCreatorAiScanner}
        onTestRapidPinKeypad={handleTourRapidPinKeypad}
      />

      <main className="flex-1">
        {activePage === 'marketplace' && (
          <MarketplaceView
            stores={stores}
            products={products}
            onVisitStore={visitStore}
            onOpenCreateStore={handleOpenCreateStore}
          />
        )}

        {activePage === 'storefront' && selectedStore && (
          <StorefrontView
            store={selectedStore}
            products={products}
            reviews={reviews}
            cart={cartsByStore[selectedStore.id] ?? {}}
            cartNotes={cartNotesByStore[selectedStore.id] ?? {}}
            onBack={() => navigateTo('marketplace')}
            onSetCartQty={(productId, qty) => setCartQty(selectedStore.id, productId, qty)}
            onOpenCartDrawer={() => setCartDrawerOpen(true)}
            onOpenCheckout={() => setCheckoutModalOpen(true)}
            onOpenShareShop={() => setShareShopStore(selectedStore)}
          />
        )}

        {activePage === 'my-orders' && (
          <MyOrdersView
            myOrders={myOrders}
            allOrders={orders}
            stores={stores}
            onExploreMarketplace={() => navigateTo('marketplace')}
            onOpenReceipt={(order) => handleOpenReceipt(order, false)}
            onOpenReview={(order) => setReviewOrder(order)}
          />
        )}

        {activePage === 'seller-dashboard' && (
          <SellerDashboardView
            stores={userStores}
            activeStore={activeSellerStore}
            onSelectStore={setSellerActiveStoreId}
            products={products}
            orders={orders}
            prepCheckedIds={prepCheckedIds}
            expressPinSignal={expressPinSignal}
            autoScanPendingSignal={autoScanPendingSignal}
            onToggleStoreOpen={toggleStoreOpen}
            onUpdateStore={updateStore}
            onUpdateOrderStatus={updateOrderStatus}
            onBatchVerifyAllPending={batchVerifyAllPending}
            onBatchMarkAllReady={batchMarkAllReady}
            onOpenReceipt={handleOpenReceipt}
            onTogglePrepItem={togglePrepItem}
            onAddProduct={addProduct}
            onUpdateProduct={updateProduct}
            onChangeProductStock={changeProductStock}
            onDeleteProduct={deleteProduct}
            onOpenCreateStore={handleOpenCreateStore}
            onOpenShareShop={(store) => setShareShopStore(store)}
            onVisitStorefront={visitStore}
            onNotify={addToast}
          />
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white mb-14 md:mb-0">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <p>
            <span className="font-semibold text-slate-800">JomOrder Pro (v4.0)</span> · Malaysian
            Campus &amp; Youth Creator Micro-Commerce
          </p>
          <div className="flex flex-wrap items-center gap-4">
            <span>Built for ILMUcode: Jom Bina · DuitNow QR &amp; WhatsApp Commerce</span>
            <button
              type="button"
              onClick={resetDemoData}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
              Reset Hackathon Demo State
            </button>
          </div>
        </div>
      </footer>

      {/* Sticky Mobile Bottom Navigation Bar */}
      <nav
        className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-slate-200 px-2 py-1.5 grid grid-cols-3 gap-1"
        aria-label="Mobile Bottom Navigation"
      >
        <button
          type="button"
          onClick={() => navigateTo('marketplace')}
          className={`flex flex-col items-center justify-center py-1 rounded-xl text-[11px] font-bold ${
            activePage === 'marketplace' || activePage === 'storefront'
              ? 'text-emerald-700 bg-emerald-50'
              : 'text-slate-500'
          }`}
        >
          <Compass className="w-4 h-4 mb-0.5" aria-hidden="true" />
          Explore Drops
        </button>

        <button
          type="button"
          onClick={() => navigateTo('my-orders')}
          className={`flex flex-col items-center justify-center py-1 rounded-xl text-[11px] font-bold relative ${
            activePage === 'my-orders' ? 'text-emerald-700 bg-emerald-50' : 'text-slate-500'
          }`}
        >
          <Ticket className="w-4 h-4 mb-0.5" aria-hidden="true" />
          <span>My Pass</span>
          {activeOrderCount > 0 && (
            <span className="absolute top-0.5 right-6 px-1.5 py-0.2 bg-emerald-600 text-white text-[10px] rounded-full leading-tight">
              {activeOrderCount}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => {
            if (isSellerOrOwner) {
              navigateTo('seller-dashboard');
            } else {
              handleOpenCreateStore();
            }
          }}
          className={`flex flex-col items-center justify-center py-1 rounded-xl text-[11px] font-bold ${
            activePage === 'seller-dashboard' ? 'text-emerald-700 bg-emerald-50' : 'text-slate-500'
          }`}
        >
          {isSellerOrOwner ? (
            <Sparkles className="w-4 h-4 mb-0.5" aria-hidden="true" />
          ) : (
            <PlusCircle className="w-4 h-4 mb-0.5" aria-hidden="true" />
          )}
          {isSellerOrOwner ? 'Creator Studio' : 'Launch Drop'}
        </button>
      </nav>

      {/* Modals & Drawers */}
      <AuthModal
        key={`${authModalOpen}-${authInitialMode}`}
        isOpen={authModalOpen}
        initialMode={authInitialMode}
        onClose={() => setAuthModalOpen(false)}
        onSignIn={signIn}
        onRegisterPending={registerPendingUser}
        onVerifyOtp={verifyUserOtp}
        onSellerVerified={() => setCreateStoreModalOpen(true)}
      />

      <CreateStoreModal
        key={`create-store-${createStoreModalOpen}-${currentUser?.id ?? 'guest'}`}
        isOpen={createStoreModalOpen}
        currentUser={currentUser}
        onClose={() => setCreateStoreModalOpen(false)}
        onCreateStore={createStore}
        onRequireAuth={() => handleOpenAuth('signup')}
      />

      {selectedStore && (
        <CartDrawer
          isOpen={cartDrawerOpen}
          store={selectedStore}
          products={products}
          cart={cartsByStore[selectedStore.id] ?? {}}
          cartNotes={cartNotesByStore[selectedStore.id] ?? {}}
          onClose={() => setCartDrawerOpen(false)}
          onSetCartQty={(productId, qty) => setCartQty(selectedStore.id, productId, qty)}
          onSetCartNote={(productId, note) => setCartNote(selectedStore.id, productId, note)}
          onClearCart={() => clearStoreCart(selectedStore.id)}
          onProceedToCheckout={() => {
            setCartDrawerOpen(false);
            setCheckoutModalOpen(true);
          }}
        />
      )}

      {selectedStore && (
        <CheckoutModal
          key={`checkout-${checkoutModalOpen}-${selectedStore.id}`}
          isOpen={checkoutModalOpen}
          store={selectedStore}
          products={products}
          cart={cartsByStore[selectedStore.id] ?? {}}
          cartNotes={cartNotesByStore[selectedStore.id] ?? {}}
          currentUser={currentUser}
          onClose={() => setCheckoutModalOpen(false)}
          onPlaceOrder={submitOrder}
          onViewOrders={() => navigateTo('my-orders')}
          onNotify={addToast}
        />
      )}

      <ShareShopModal
        isOpen={shareShopStore !== null}
        store={shareShopStore}
        onClose={() => setShareShopStore(null)}
        onNotify={addToast}
      />

      <ReviewModal
        isOpen={reviewOrder !== null}
        order={reviewOrder}
        onClose={() => setReviewOrder(null)}
        onSubmitReview={submitReview}
      />

      <ReceiptLightboxModal
        order={receiptModalOrder}
        autoScanOnOpen={receiptAutoScan}
        onClose={() => {
          setReceiptModalOrderId(null);
          setReceiptAutoScan(false);
        }}
        onSaveAiScan={attachAiReport}
        onAutoApproveOrder={autoVerifyAndConfirmOrder}
        onRejectOrder={(orderId) => updateOrderStatus(orderId, 'Rejected')}
      />

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
