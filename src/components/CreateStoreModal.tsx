import { AlertCircle, Instagram, Sparkles, Store as StoreIcon, Upload, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { generateDuitNowQrDataUrl } from '../data/svgAssets';
import type { Store, StoreCategory, UserProfile } from '../types/jomorder';

interface CreateStoreModalProps {
  isOpen: boolean;
  currentUser: UserProfile | null;
  onClose: () => void;
  onCreateStore: (input: {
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
  }) => Store | null;
  onRequireAuth: () => void;
}

const CATEGORIES: StoreCategory[] = [
  'Campus Bites & Bakes',
  'Thrift & Vintage',
  'Crafts & Merch',
  'Gadgets & Dorm',
];

export function CreateStoreModal({
  isOpen,
  currentUser,
  onClose,
  onCreateStore,
  onRequireAuth,
}: CreateStoreModalProps) {
  const [storeName, setStoreName] = useState('');
  const [category, setCategory] = useState<StoreCategory>('Campus Bites & Bakes');
  const [sellerPhone, setSellerPhone] = useState(currentUser?.phone ?? '60123456789');
  const [tagline, setTagline] = useState('');
  const [announcement, setAnnouncement] = useState('');
  const [pickupLocationsText, setPickupLocationsText] = useState(
    '7th College Block B Foyer, UM Central Library Bench'
  );
  const [dropBatchesText, setDropBatchesText] = useState(
    'Today 4:30 PM (Dorm Drop), Tomorrow 9:00 AM (Library Meetup)'
  );
  const [deliveryFee, setDeliveryFee] = useState('1.50');
  const [freeThreshold, setFreeThreshold] = useState('18.00');
  const [bankDetails, setBankDetails] = useState('Maybank 164289001122');
  const [instagramHandle, setInstagramHandle] = useState('');
  const [qrUrl, setQrUrl] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (currentUser?.phone) {
      setSellerPhone(currentUser.phone);
    }
  }, [currentUser]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleQrUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setQrUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!currentUser) {
      onClose();
      onRequireAuth();
      return;
    }

    if (!storeName.trim()) {
      setError('Please enter your Creator Drop Shop name.');
      return;
    }

    const pickupLocations = pickupLocationsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const dropBatches = dropBatchesText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    if (pickupLocations.length === 0) {
      setError('Please enter at least one campus self-pickup point.');
      return;
    }

    const fee = Math.max(0, Number.parseFloat(deliveryFee) || 0);
    const threshold = Math.max(0, Number.parseFloat(freeThreshold) || 0);

    onCreateStore({
      store_name: storeName,
      category,
      seller_phone: sellerPhone,
      tagline: tagline.trim() || 'Fresh campus drops with zero-chaos DuitNow QR checkout.',
      announcement:
        announcement.trim() || 'New campus drop live now! Order below and collect with your PIN.',
      pickup_locations: pickupLocations,
      drop_batches: dropBatches,
      delivery_fee: fee,
      free_delivery_threshold: threshold,
      bank_details: bankDetails,
      duitnow_qr_url: qrUrl || generateDuitNowQrDataUrl(storeName),
      instagram_handle: instagramHandle.trim() || undefined,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Launch Creator Drop Shop"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-xl w-full max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between sticky top-0 bg-white z-10">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center">
              <StoreIcon className="w-4 h-4" aria-hidden="true" />
            </div>
            <div>
              <h2 className="font-display text-base font-extrabold text-slate-900">
                Launch Your Creator Drop Shop
              </h2>
              <p className="text-xs text-slate-500">
                Go live in 60 seconds with instant DuitNow QR &amp; PIN passes.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
            aria-label="Close launch shop modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {!currentUser && (
            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-950 flex items-center justify-between gap-3">
              <span>Sign in with your student email or demo account to publish a shop.</span>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onRequireAuth();
                }}
                className="px-3 py-1.5 bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold rounded-lg shrink-0"
              >
                Sign In
              </button>
            </div>
          )}

          {error && (
            <div className="flex items-start gap-2.5 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label htmlFor="create-store-name" className="block text-xs font-semibold text-slate-700 mb-1">
                Creator Shop Name
              </label>
              <input
                id="create-store-name"
                type="text"
                value={storeName}
                onChange={(e) => setStoreName(e.target.value)}
                placeholder="e.g., Aina's Matcha & Cookies"
                className="w-full px-3.5 py-2 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>

            <div>
              <label htmlFor="create-store-category" className="block text-xs font-semibold text-slate-700 mb-1">
                Drop Category
              </label>
              <select
                id="create-store-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as StoreCategory)}
                className="w-full px-3.5 py-2 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label htmlFor="create-store-phone" className="block text-xs font-semibold text-slate-700 mb-1">
                WhatsApp Number
              </label>
              <input
                id="create-store-phone"
                type="tel"
                value={sellerPhone}
                onChange={(e) => setSellerPhone(e.target.value)}
                placeholder="60123456789"
                className="w-full px-3.5 py-2 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>

            <div>
              <label htmlFor="create-store-ig" className="block text-xs font-semibold text-slate-700 mb-1">
                Instagram Handle (optional)
              </label>
              <div className="relative">
                <Instagram
                  className="w-4 h-4 text-rose-500 absolute left-3 top-1/2 -translate-y-1/2"
                  aria-hidden="true"
                />
                <input
                  id="create-store-ig"
                  type="text"
                  value={instagramHandle}
                  onChange={(e) => setInstagramHandle(e.target.value)}
                  placeholder="@yourdrop.kl"
                  className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>
            </div>
          </div>

          <div>
            <label htmlFor="create-store-tagline" className="block text-xs font-semibold text-slate-700 mb-1">
              Short Tagline
            </label>
            <input
              id="create-store-tagline"
              type="text"
              value={tagline}
              onChange={(e) => setTagline(e.target.value)}
              placeholder="e.g., Small batch matcha & cookies baked fresh in 7th College"
              className="w-full px-3.5 py-2 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>

          <div>
            <label htmlFor="create-store-announcement" className="block text-xs font-semibold text-slate-700 mb-1">
              Drop Banner Announcement
            </label>
            <input
              id="create-store-announcement"
              type="text"
              value={announcement}
              onChange={(e) => setAnnouncement(e.target.value)}
              placeholder="e.g., Today 4:30 PM drop is LIVE! Free delivery above RM 18."
              className="w-full px-3.5 py-2 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label htmlFor="create-store-pickups" className="block text-xs font-semibold text-slate-700 mb-1">
                Pickup Points (comma-separated)
              </label>
              <input
                id="create-store-pickups"
                type="text"
                value={pickupLocationsText}
                onChange={(e) => setPickupLocationsText(e.target.value)}
                className="w-full px-3.5 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>
            <div>
              <label htmlFor="create-store-batches" className="block text-xs font-semibold text-slate-700 mb-1">
                Drop Batches (comma-separated)
              </label>
              <input
                id="create-store-batches"
                type="text"
                value={dropBatchesText}
                onChange={(e) => setDropBatchesText(e.target.value)}
                className="w-full px-3.5 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div>
              <label htmlFor="create-store-fee" className="block text-xs font-semibold text-slate-700 mb-1">
                Dorm Delivery (RM)
              </label>
              <input
                id="create-store-fee"
                type="number"
                step="0.50"
                min="0"
                value={deliveryFee}
                onChange={(e) => setDeliveryFee(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>
            <div>
              <label htmlFor="create-store-threshold" className="block text-xs font-semibold text-slate-700 mb-1">
                Free Above (RM)
              </label>
              <input
                id="create-store-threshold"
                type="number"
                step="1"
                min="0"
                value={freeThreshold}
                onChange={(e) => setFreeThreshold(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>
            <div>
              <label htmlFor="create-store-bank" className="block text-xs font-semibold text-slate-700 mb-1">
                Bank Account Info
              </label>
              <input
                id="create-store-bank"
                type="text"
                value={bankDetails}
                onChange={(e) => setBankDetails(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs text-slate-600">
              <div className="font-bold text-slate-800">DuitNow QR Code</div>
              <div>Upload your own or auto-generate a demo Malaysian DuitNow QR.</div>
            </div>
            <label className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-200 hover:bg-slate-100 rounded-xl cursor-pointer">
              <Upload className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
              {qrUrl ? 'Custom QR Ready' : 'Upload QR Image'}
              <input type="file" accept="image/*" onChange={handleQrUpload} className="sr-only" />
            </label>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-5 py-2.5 text-sm font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl transition-all active:scale-95"
            >
              <Sparkles className="w-4 h-4 text-amber-300" aria-hidden="true" />
              Publish Creator Drop
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
