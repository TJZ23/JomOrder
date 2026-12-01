import { useState } from 'react';
import { AuthModal } from './components/AuthModal';
import { CheckoutModal } from './components/CheckoutModal';
import { CreateStoreModal } from './components/CreateStoreModal';
import { MarketplaceView } from './components/MarketplaceView';
import { MyOrdersView } from './components/MyOrdersView';
import { Navbar } from './components/Navbar';
import { SellerDashboardView } from './components/SellerDashboardView';
import { StorefrontView } from './components/StorefrontView';
import { ToastContainer } from './components/ToastContainer';
import { useJomOrderState } from './hooks/useJomOrderState';

export default function App() {
  const {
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
    visitStore,
    navigateTo,
    switchDemoUser,
    signIn,
    registerPendingUser,
    verifyUserOtp,
    logout,
    setCartQty,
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
  } = useJomOrderState();

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authInitialMode, setAuthInitialMode] = useState<'signin' | 'signup'>('signin');
  const [createStoreModalOpen, setCreateStoreModalOpen] = useState(false);
  const [checkoutModalOpen, setCheckoutModalOpen] = useState(false);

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
            cart={cartsByStore[selectedStore.id] ?? {}}
            onBack={() => navigateTo('marketplace')}
            onSetCartQty={setCartQty}
            onProceedToCheckout={() => setCheckoutModalOpen(true)}
          />
        )}

        {activePage === 'my-orders' && (
          <MyOrdersView
            orders={myOrders}
            stores={stores}
            onExploreShops={() => navigateTo('marketplace')}
          />
        )}

        {activePage === 'seller-dashboard' && (
          <SellerDashboardView
            ownedStores={userStores}
            activeStore={activeSellerStore}
            products={products}
            orders={orders}
            onSelectStore={setSellerActiveStoreId}
            onOpenCreateStore={handleOpenCreateStore}
            onToggleStoreOpen={toggleStoreOpen}
            onUpdateOrderStatus={updateOrderStatus}
            onAddProduct={addProduct}
            onUpdateProduct={updateProduct}
            onChangeStock={changeProductStock}
            onDeleteProduct={deleteProduct}
            onUpdateStoreSettings={updateStore}
          />
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <p>
            <span className="font-semibold text-slate-800">JomOrder</span> · Malaysian Community & Campus Micro-Commerce
          </p>
          <p>Built for ILMUcode: Jom Bina · DuitNow QR & WhatsApp Commerce</p>
        </div>
      </footer>

      {/* Modals */}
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
      />

      {selectedStore && (
        <CheckoutModal
          key={`checkout-${checkoutModalOpen}-${selectedStore.id}`}
          isOpen={checkoutModalOpen}
          store={selectedStore}
          products={products}
          cart={cartsByStore[selectedStore.id] ?? {}}
          currentUser={currentUser}
          onClose={() => setCheckoutModalOpen(false)}
          onSubmitOrder={submitOrder}
          onViewMyOrders={() => navigateTo('my-orders')}
        />
      )}

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
