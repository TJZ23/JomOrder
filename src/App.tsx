import { Compass, PlusCircle, Sparkles, Ticket } from 'lucide-react';
import { useState } from 'react';
import { AuthModal } from './components/AuthModal';
import { BadgeCenterModal } from './components/BadgeCenterModal';
import { CartDrawer } from './components/CartDrawer';
import { CheckoutModal } from './components/CheckoutModal';
import { CreateStoreModal } from './components/CreateStoreModal';
import { MarketplaceView } from './components/MarketplaceView';
import { MyOrdersView } from './components/MyOrdersView';
import { Navbar } from './components/Navbar';
import { ProUpgradeModal } from './components/ProUpgradeModal';
import { ReceiptLightboxModal } from './components/ReceiptLightboxModal';
import { RequestUniversityModal } from './components/RequestUniversityModal';
import { ReviewModal } from './components/ReviewModal';
import { SellerDashboardView } from './components/SellerDashboardView';
import { SettingsModal } from './components/SettingsModal';
import { ShareShopModal } from './components/ShareShopModal';
import { StorefrontView } from './components/StorefrontView';
import { ToastContainer } from './components/ToastContainer';
import { getTranslation } from './data/i18n';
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
    confirmBuyerReceipt,
    completeSellerHandover,
    attachAiReport,
    autoVerifyAndConfirmOrder,
    batchVerifyAllPending,
    batchMarkAllReady,
    togglePrepItem,
    submitReview,
    updateReview,
    deleteReview,
    createStore,
    updateStore,
    updateUserBadgePrefs,
    updateStoreBadgePrefs,
    upgradeStoreToPro,
    upgradeUserToPro,
    notifications,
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
    resetDemoData,
  } = useJomOrderState();

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authInitialMode, setAuthInitialMode] = useState<'signin' | 'signup'>('signin');
  const [createStoreModalOpen, setCreateStoreModalOpen] = useState(false);
  const [cartDrawerOpen, setCartDrawerOpen] = useState(false);
  const [checkoutModalOpen, setCheckoutModalOpen] = useState(false);
  const [proModalOpen, setProModalOpen] = useState(false);
  const [settingsModalOpen, setSettingsModalOpen] = useState(false);
  const [requestUniModalOpen, setRequestUniModalOpen] = useState(false);
  const [badgeModalOpen, setBadgeModalOpen] = useState(false);
  const [badgeModalInitialTab, setBadgeModalInitialTab] = useState<'buyer' | 'seller'>('buyer');
  const [shareShopStore, setShareShopStore] = useState<Store | null>(null);
  const [reviewOrder, setReviewOrder] = useState<Order | null>(null);
  const [reviewPrefillPhoto, setReviewPrefillPhoto] = useState(false);
  const [receiptModalOrderId, setReceiptModalOrderId] = useState<number | null>(null);
  const [receiptAutoScan, setReceiptAutoScan] = useState(false);

  const t = (key: Parameters<typeof getTranslation>[1]) => getTranslation(language, key);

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

  const handleOpenBadgeModal = (tab: 'buyer' | 'seller' = 'buyer') => {
    setBadgeModalInitialTab(tab);
    setBadgeModalOpen(true);
  };

  const handleOpenReceipt = (order: Order, autoScan = false) => {
    setReceiptAutoScan(autoScan);
    setReceiptModalOrderId(order.id);
  };

  const receiptModalOrder =
    receiptModalOrderId !== null
      ? orders.find((o) => o.id === receiptModalOrderId) ?? null
      : null;

  const isSellerOrOwner = currentUser?.role === 'seller' || userStores.length > 0;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors">
      <Navbar
        activePage={activePage}
        currentUser={currentUser}
        stores={stores}
        orders={orders}
        activeOrderCount={activeOrderCount}
        hasOwnedStores={userStores.length > 0}
        language={language}
        notifications={notifications}
        onSelectLanguage={setLanguage}
        onMarkNotificationsRead={markNotificationsRead}
        onDeleteNotifications={deleteNotifications}
        onRestoreNotifications={restoreNotifications}
        onNavigate={navigateTo}
        onOpenAuth={handleOpenAuth}
        onOpenCreateStore={handleOpenCreateStore}
        onOpenProModal={() => setProModalOpen(true)}
        onOpenBadgeModal={handleOpenBadgeModal}
        onOpenSettingsModal={() => setSettingsModalOpen(true)}
        onSwitchDemoUser={switchDemoUser}
        onLogout={logout}
        onResetDemoData={resetDemoData}
      />

      <main className="flex-1">
        {activePage === 'marketplace' && (
          <MarketplaceView
            stores={stores}
            products={products}
            orders={orders}
            customUniversities={customUniversities}
            adBookings={adBookings}
            language={language}
            isSeller={isSellerOrOwner}
            currentUser={currentUser}
            myOrders={myOrders}
            sellerStore={activeSellerStore}
            selectedCampus={selectedCampus}
            onSelectCampus={setSelectedCampus}
            onVisitStore={visitStore}
            onOpenCreateStore={handleOpenCreateStore}
            onOpenRequestUniversity={() => setRequestUniModalOpen(true)}
            onNavigateMyOrders={() => navigateTo('my-orders')}
            onOpenSellerPos={() => navigateTo('seller-dashboard')}
          />
        )}

        {activePage === 'storefront' && selectedStore && (
          <StorefrontView
            store={selectedStore}
            products={products}
            orders={orders}
            reviews={reviews}
            cart={cartsByStore[selectedStore.id] ?? {}}
            cartNotes={cartNotesByStore[selectedStore.id] ?? {}}
            language={language}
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
            reviews={reviews}
            currentUser={currentUser}
            language={language}
            onExploreMarketplace={() => navigateTo('marketplace')}
            onOpenReceipt={(order) => handleOpenReceipt(order, false)}
            onOpenReview={(order, prefillPhoto = false) => {
              setReviewPrefillPhoto(prefillPhoto);
              setReviewOrder(order);
            }}
            onOpenReviewEdit={(order) => {
              setReviewPrefillPhoto(false);
              setReviewOrder(order);
            }}
            onConfirmBuyerReceipt={confirmBuyerReceipt}
            onDeleteReview={(orderId) => {
              const review = reviews.find((r) => r.order_id === orderId);
              if (review) deleteReview(review.id);
            }}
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
            campuses={availableCampuses}
            customUniversities={customUniversities}
            language={language}
            onSetStoreStatus={setStoreStatus}
            adBookings={adBookings}
            onBookAdSlot={bookProAdSlot}
            onCancelAdSlot={cancelProAdSlot}
            onUpdateStore={updateStore}
            onUpdateOrderStatus={(id, status) => updateOrderStatus(id, status)}
            onCompleteSellerHandover={completeSellerHandover}
            onBatchVerifyAllPending={batchVerifyAllPending}
            onBatchMarkAllReady={batchMarkAllReady}
            onOpenReceipt={handleOpenReceipt}
            onTogglePrepItem={togglePrepItem}
            onAddProduct={addProduct}
            onUpdateProduct={updateProduct}
            onChangeProductStock={changeProductStock}
            onDeleteProduct={deleteProduct}
            onOpenCreateStore={handleOpenCreateStore}
            onOpenRequestUniversity={() => setRequestUniModalOpen(true)}
            onOpenShareShop={(store) => setShareShopStore(store)}
            onOpenProModal={() => setProModalOpen(true)}
            onOpenBadgeModal={handleOpenBadgeModal}
            onVisitStorefront={visitStore}
            onNotify={addToast}
          />
        )}
      </main>

      <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 mb-14 md:mb-0">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
          <p>
            <span className="font-semibold grad-brand-text">JomOrder</span> · {t('footerTagline')}
          </p>
          <span>{t('footerHackathonLabel')}</span>
        </div>
      </footer>

      {/* Sticky Mobile Bottom Navigation Bar */}
      <nav
        className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 px-2 py-1.5 grid grid-cols-3 gap-1"
        aria-label="Mobile Bottom Navigation"
      >
        <button
          type="button"
          onClick={() => navigateTo('marketplace')}
          className={`flex flex-col items-center justify-center py-1 rounded-xl text-[11px] font-bold ${
            activePage === 'marketplace' || activePage === 'storefront'
              ? 'text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/70'
              : 'text-slate-500 dark:text-slate-400'
          }`}
        >
          <Compass className="w-4 h-4 mb-0.5" aria-hidden="true" />
          {t('navExplore')}
        </button>

        <button
          type="button"
          onClick={() => navigateTo('my-orders')}
          className={`flex flex-col items-center justify-center py-1 rounded-xl text-[11px] font-bold relative ${
            activePage === 'my-orders'
              ? 'text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/70'
              : 'text-slate-500 dark:text-slate-400'
          }`}
        >
          <Ticket className="w-4 h-4 mb-0.5" aria-hidden="true" />
          <span>{t('navMyOrders')}</span>
          {activeOrderCount > 0 && (
            <span className="absolute top-0.5 right-6 px-1.5 py-0.2 bg-emerald-600 text-white text-[10px] rounded-full leading-tight tabular-nums">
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
            activePage === 'seller-dashboard'
              ? 'text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/70'
              : 'text-slate-500 dark:text-slate-400'
          }`}
        >
          {isSellerOrOwner ? (
            <Sparkles className="w-4 h-4 mb-0.5" aria-hidden="true" />
          ) : (
            <PlusCircle className="w-4 h-4 mb-0.5" aria-hidden="true" />
          )}
          {isSellerOrOwner ? t('navSellerPos') : t('navLaunchShop')}
        </button>
      </nav>

      {/* Modals & Drawers */}
      <AuthModal
        key={`${authModalOpen}-${authInitialMode}`}
        isOpen={authModalOpen}
        initialMode={authInitialMode}
        campuses={availableCampuses}
        customUniversities={customUniversities}
        language={language}
        onClose={() => setAuthModalOpen(false)}
        onSignIn={signIn}
        onRegisterPending={registerPendingUser}
        onVerifyOtp={verifyUserOtp}
        onSellerVerified={() => setCreateStoreModalOpen(true)}
        onOpenRequestUniversity={() => setRequestUniModalOpen(true)}
      />

      <CreateStoreModal
        key={`create-store-${createStoreModalOpen}-${currentUser?.id ?? 'guest'}`}
        isOpen={createStoreModalOpen}
        currentUser={currentUser}
        campuses={availableCampuses}
        customUniversities={customUniversities}
        language={language}
        onClose={() => setCreateStoreModalOpen(false)}
        onCreateStore={createStore}
        onRequireAuth={() => handleOpenAuth('signup')}
        onOpenRequestUniversity={() => setRequestUniModalOpen(true)}
      />

      {selectedStore && (
        <CartDrawer
          isOpen={cartDrawerOpen}
          store={selectedStore}
          products={products}
          orders={orders}
          cart={cartsByStore[selectedStore.id] ?? {}}
          cartNotes={cartNotesByStore[selectedStore.id] ?? {}}
          language={language}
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
          orders={orders}
          cart={cartsByStore[selectedStore.id] ?? {}}
          cartNotes={cartNotesByStore[selectedStore.id] ?? {}}
          currentUser={currentUser}
          language={language}
          onClose={() => setCheckoutModalOpen(false)}
          onPlaceOrder={submitOrder}
          onViewOrders={() => navigateTo('my-orders')}
          onNotify={addToast}
        />
      )}

      <ShareShopModal
        isOpen={shareShopStore !== null}
        store={shareShopStore}
        products={products}
        orders={orders}
        language={language}
        onClose={() => setShareShopStore(null)}
        onNotify={addToast}
      />

      <ProUpgradeModal
        isOpen={proModalOpen}
        activeStore={activeSellerStore ?? (activePage === 'storefront' ? selectedStore : null)}
        language={language}
        onClose={() => setProModalOpen(false)}
        onUpgradePlan={upgradeStoreToPro}
        onUpgradeUserPlan={upgradeUserToPro}
        onOpenCreateStore={handleOpenCreateStore}
        currentUserId={currentUser?.id ?? null}
        currentUserHasPro={Boolean(currentUser?.pro_plan)}
        currentUserProPlan={currentUser?.pro_plan ?? null}
      />

      <BadgeCenterModal
        isOpen={badgeModalOpen}
        initialTab={badgeModalInitialTab}
        currentUser={currentUser}
        activeStore={activeSellerStore ?? selectedStore}
        stores={stores}
        orders={orders}
        language={language}
        onClose={() => setBadgeModalOpen(false)}
        onUpdateUserBadgePrefs={updateUserBadgePrefs}
        onUpdateStoreBadgePrefs={updateStoreBadgePrefs}
      />

      <ReviewModal
        isOpen={reviewOrder !== null}
        order={reviewOrder}
        existingReview={
          reviewOrder?.has_review
            ? reviews.find((r) => r.order_id === reviewOrder.id) ?? null
            : null
        }
        language={language}
        prefillPhoto={reviewPrefillPhoto}
        onClose={() => setReviewOrder(null)}
        onSubmitReview={submitReview}
        onUpdateReview={updateReview}
        onDeleteReview={deleteReview}
      />

      <ReceiptLightboxModal
        order={receiptModalOrder}
        autoScanOnOpen={receiptAutoScan}
        language={language}
        onClose={() => {
          setReceiptModalOrderId(null);
          setReceiptAutoScan(false);
        }}
        onSaveAiScan={attachAiReport}
        onAutoApproveOrder={autoVerifyAndConfirmOrder}
        onRejectOrder={(orderId) => updateOrderStatus(orderId, 'Rejected')}
      />

      <SettingsModal
        isOpen={settingsModalOpen}
        theme={theme}
        language={language}
        onToggleTheme={toggleTheme}
        onSelectLanguage={setLanguage}
        onClose={() => setSettingsModalOpen(false)}
      />

      <RequestUniversityModal
        isOpen={requestUniModalOpen}
        existingCampuses={availableCampuses}
        language={language}
        onClose={() => setRequestUniModalOpen(false)}
        onPublishUniversity={publishCustomUniversity}
        onSelectExistingCampus={setSelectedCampus}
      />

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
