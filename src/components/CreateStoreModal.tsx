import { AlertCircle, QrCode, Store as StoreIcon, Upload, X } from 'lucide-react';
import { useState } from 'react';
import { generateDuitNowQrDataUrl } from '../data/svgAssets';
import type { StoreCategory, UserProfile } from '../types/jomorder';

interface CreateStoreModalProps {
  isOpen: boolean;
  currentUser: UserProfile | null;
  onClose: () => void;
  onCreateStore: (input: {
    store_name: string;
    category: StoreCategory;
    seller_phone: string;
    announcement: string;
    pickup_locations: string[];
    delivery_fee: number;
    duitnow_qr_url: string;
  }) => void;
}

const CATEGORIES: StoreCategory[] = [
  'Food & Homemade',
  'Preloved & Thrift',
  'Crafts & Merch',
  'Events & Services',
];

export function CreateStoreModal({
  isOpen,
  currentUser,
  onClose,
  onCreateStore,
}: CreateStoreModalProps) {
  const [storeName, setStoreName] = useState('');
  const [category, setCategory] = useState<StoreCategory>('Food & Homemade');
  const [sellerPhone, setSellerPhone] = useState(currentUser?.phone ?? '60123456789');
  const [announcement, setAnnouncement] = useState(
    'Open for campus pre-orders! Scan DuitNow QR and upload receipt to confirm.'
  );
  const [pickupLocationsText, setPickupLocationsText] = useState(
    'Residential College Block A, Main Student Foyer'
  );
  const [deliveryFee, setDeliveryFee] = useState('2.00');
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const previewQr =
    qrDataUrl ||
    generateDuitNowQrDataUrl(storeName.trim() || 'Your JomOrder Shop', 'MY-NEW-SHOP');

  const handleQrFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setQrDataUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!storeName.trim()) {
      setError('Please enter your store name.');
      return;
    }
    if (!sellerPhone.trim()) {
      setError('Please enter your WhatsApp phone number.');
      return;
    }

    const locations = pickupLocationsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    if (locations.length === 0) {
      setError('Please enter at least one self-pickup location.');
      return;
    }

    const parsedFee = Math.max(0, Number.parseFloat(deliveryFee) || 0);

    onCreateStore({
      store_name: storeName,
      category,
      seller_phone: sellerPhone,
      announcement,
      pickup_locations: locations,
      delivery_fee: parsedFee,
      duitnow_qr_url: qrDataUrl || previewQr,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Create Your JomOrder Store"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-2xl w-full max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 sticky top-0 bg-white z-10">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center">
              <StoreIcon className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">Create Your Store</h2>
              <p className="text-xs text-slate-500">
                Launch your DuitNow QR storefront in under a minute
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
            aria-label="Close store wizard"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {error && (
            <div className="flex items-start gap-2.5 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="create-store-name" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Store Name
              </label>
              <input
                id="create-store-name"
                type="text"
                value={storeName}
                onChange={(e) => setStoreName(e.target.value)}
                placeholder="e.g. Aisyah's Matcha & Cookies"
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>

            <div>
              <label htmlFor="create-store-category" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Category
              </label>
              <select
                id="create-store-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as StoreCategory)}
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="create-store-phone" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Seller WhatsApp Number
              </label>
              <input
                id="create-store-phone"
                type="tel"
                value={sellerPhone}
                onChange={(e) => setSellerPhone(e.target.value)}
                placeholder="60123456789"
                className="w-full px-3.5 py-2.5 text-sm font-mono bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>

            <div>
              <label htmlFor="create-store-fee" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Room / Campus Delivery Fee (RM)
              </label>
              <input
                id="create-store-fee"
                type="number"
                min="0"
                step="0.50"
                value={deliveryFee}
                onChange={(e) => setDeliveryFee(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm font-mono bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>
          </div>

          <div>
            <label htmlFor="create-store-locations" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Self-Pickup Locations (comma-separated)
            </label>
            <input
              id="create-store-locations"
              type="text"
              value={pickupLocationsText}
              onChange={(e) => setPickupLocationsText(e.target.value)}
              placeholder="Block B Lobby, Central Library Entrance"
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>

          <div>
            <label htmlFor="create-store-announcement" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Store Announcement / Batch Schedule
            </label>
            <textarea
              id="create-store-announcement"
              rows={2}
              value={announcement}
              onChange={(e) => setAnnouncement(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>

          {/* DuitNow QR Upload */}
          <div className="p-4 rounded-xl border border-rose-200 bg-rose-50/60 flex flex-col sm:flex-row items-center gap-4">
            <img
              src={previewQr}
              alt="DuitNow QR Code Preview"
              className="w-28 h-32 object-contain rounded-lg bg-white border border-rose-200 p-1 shrink-0"
            />
            <div className="flex-1 space-y-2 text-center sm:text-left">
              <div className="flex items-center justify-center sm:justify-start gap-2 text-sm font-semibold text-rose-900">
                <QrCode className="w-4 h-4 text-rose-600" aria-hidden="true" />
                DuitNow QR Code
              </div>
              <p className="text-xs text-slate-600">
                Upload your personal TNG eWallet, MAE, or Bank DuitNow QR image. If skipped, a demo DuitNow QR is pre-generated for your shop.
              </p>
              <label className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-rose-700 bg-white border border-rose-300 rounded-lg hover:bg-rose-50 cursor-pointer transition-colors">
                <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                Upload DuitNow QR Image
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleQrFileChange}
                  className="sr-only"
                />
              </label>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 text-sm font-medium text-slate-600 hover:text-slate-900 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 text-sm font-semibold text-white bg-emerald-600 rounded-lg hover:bg-emerald-700 transition-colors"
            >
              Launch My Shop
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
