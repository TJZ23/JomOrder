import { AlertCircle, Sparkles, Store as StoreIcon, Upload, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { getTranslation, translateStoreCategory, translateVendorType } from '../data/i18n';
import { MALAYSIAN_UNIVERSITIES } from '../data/seedData';
import { generateDuitNowQrDataUrl } from '../data/svgAssets';
import type { Language, Store, StoreCategory, UserProfile, VendorType } from '../types/jomorder';
import { getCampusDefaultPickupSpots } from '../utils/commerce';

interface CreateStoreModalProps {
  isOpen: boolean;
  currentUser: UserProfile | null;
  campuses?: string[];
  language: Language;
  onClose: () => void;
  onCreateStore: (input: {
    store_name: string;
    campus: string;
    vendor_type: VendorType;
    category: StoreCategory;
    seller_phone: string;
    tagline: string;
    announcement: string;
    pickup_locations: string[];
    base_prep_time_minutes: number;
    bank_details: string;
    duitnow_qr_url: string;
    instagram_handle?: string;
    telegram_handle?: string;
  }) => Store | null;
  onRequireAuth: () => void;
}

const CATEGORIES: StoreCategory[] = [
  'Campus Bites & Bakes',
  'Thrift & Vintage',
  'Crafts & Merch',
  'Gadgets & Dorm',
];

const CUSTOM_CAMPUS_OPTION = '__CUSTOM__';

export function CreateStoreModal({
  isOpen,
  currentUser,
  campuses,
  language,
  onClose,
  onCreateStore,
  onRequireAuth,
}: CreateStoreModalProps) {
  const t = (key: Parameters<typeof getTranslation>[1]) => getTranslation(language, key);
  const campusList = campuses && campuses.length > 0 ? campuses : [...MALAYSIAN_UNIVERSITIES];
  const initialCampus = currentUser?.campus || campusList[0] || MALAYSIAN_UNIVERSITIES[0];
  const isInitialListed = campusList.includes(initialCampus);

  const [storeName, setStoreName] = useState('');
  const [selectedCampusOption, setSelectedCampusOption] = useState<string>(
    isInitialListed ? initialCampus : CUSTOM_CAMPUS_OPTION
  );
  const [customCampusName, setCustomCampusName] = useState<string>(
    isInitialListed ? '' : initialCampus
  );
  const [vendorType, setVendorType] = useState<VendorType>('Student Merchant');
  const [category, setCategory] = useState<StoreCategory>('Campus Bites & Bakes');
  const [sellerPhone, setSellerPhone] = useState(currentUser?.phone ?? '60123456789');
  const [tagline, setTagline] = useState('');
  const [announcement, setAnnouncement] = useState('');
  const [pickupLocationsText, setPickupLocationsText] = useState(() =>
    getCampusDefaultPickupSpots(initialCampus).join(', ')
  );
  const [pickupsEditedManually, setPickupsEditedManually] = useState(false);
  const [basePrepMinutes, setBasePrepMinutes] = useState('8');
  const [bankDetails, setBankDetails] = useState('Maybank 164289001122');
  const [instagramHandle, setInstagramHandle] = useState('');
  const [telegramHandle, setTelegramHandle] = useState('');
  const [qrUrl, setQrUrl] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (currentUser?.phone) setSellerPhone(currentUser.phone);
    if (currentUser?.campus) {
      const listed = campusList.includes(currentUser.campus);
      setSelectedCampusOption(listed ? currentUser.campus : CUSTOM_CAMPUS_OPTION);
      setCustomCampusName(listed ? '' : currentUser.campus);
      setPickupLocationsText(getCampusDefaultPickupSpots(currentUser.campus).join(', '));
      setPickupsEditedManually(false);
    }
  }, [currentUser]); // eslint-disable-line react-hooks/exhaustive-deps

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
      setError(t('createStoreErrName'));
      return;
    }

    const resolvedCampus =
      selectedCampusOption === CUSTOM_CAMPUS_OPTION
        ? customCampusName.trim()
        : selectedCampusOption.trim();

    if (!resolvedCampus) {
      setError(t('createStoreErrCampus'));
      return;
    }

    const pickupLocations = pickupLocationsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    if (pickupLocations.length === 0) {
      setError(t('createStoreErrSpot'));
      return;
    }

    const parsedPrep = Math.max(2, Number.parseInt(basePrepMinutes, 10) || 8);

    onCreateStore({
      store_name: storeName,
      campus: resolvedCampus,
      vendor_type: vendorType,
      category,
      seller_phone: sellerPhone,
      tagline: tagline.trim() || t('createStoreSub'),
      announcement: announcement.trim() || t('statusSelfPickupOpen'),
      pickup_locations: pickupLocations,
      base_prep_time_minutes: parsedPrep,
      bank_details: bankDetails,
      duitnow_qr_url: qrUrl || generateDuitNowQrDataUrl(storeName),
      instagram_handle: instagramHandle.trim() || undefined,
      telegram_handle: telegramHandle.trim() || undefined,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-label={t('createStoreTitle')}
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl max-w-xl w-full max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between sticky top-0 bg-white dark:bg-slate-900 z-10">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center">
              <StoreIcon className="w-4 h-4" aria-hidden="true" />
            </div>
            <div>
              <h2 className="font-display text-base font-extrabold text-slate-900 dark:text-white">
                {t('createStoreTitle')}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">{t('createStoreSub')}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label={t('closeBtn')}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {!currentUser && (
            <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 text-xs text-amber-950 dark:text-amber-200 flex items-center justify-between gap-3">
              <span>{t('createStoreGuestHint')}</span>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onRequireAuth();
                }}
                className="px-3 py-1.5 bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold rounded-lg shrink-0"
              >
                {t('signInTab')}
              </button>
            </div>
          )}

          {error && (
            <div className="flex items-start gap-2.5 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-xs">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label htmlFor="create-store-name" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                {t('vendorShopNameLabel')}
              </label>
              <input
                id="create-store-name"
                type="text"
                value={storeName}
                onChange={(e) => setStoreName(e.target.value)}
                placeholder={t('createStoreNamePlaceholder')}
                className="w-full px-3.5 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>

            <div>
              <label htmlFor="create-store-campus" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                {t('universityCampusLabel')}
              </label>
              <select
                id="create-store-campus"
                value={selectedCampusOption}
                onChange={(e) => {
                  const nextOption = e.target.value;
                  setSelectedCampusOption(nextOption);
                  setPickupsEditedManually(false);
                  if (nextOption === CUSTOM_CAMPUS_OPTION) {
                    const trimmedCustom = customCampusName.trim();
                    setPickupLocationsText(
                      trimmedCustom ? getCampusDefaultPickupSpots(trimmedCustom).join(', ') : ''
                    );
                  } else {
                    setPickupLocationsText(getCampusDefaultPickupSpots(nextOption).join(', '));
                  }
                }}
                className="w-full px-3.5 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600"
              >
                {campusList.map((uni) => (
                  <option key={uni} value={uni}>
                    {uni}
                  </option>
                ))}
                <option value={CUSTOM_CAMPUS_OPTION}>{t('addNewSchoolOption')}</option>
              </select>
            </div>
          </div>

          {selectedCampusOption === CUSTOM_CAMPUS_OPTION && (
            <div>
              <label
                htmlFor="create-store-custom-campus"
                className="block text-xs font-semibold text-emerald-700 dark:text-emerald-400 mb-1"
              >
                {t('customSchoolNameLabel')}
              </label>
              <input
                id="create-store-custom-campus"
                type="text"
                value={customCampusName}
                onChange={(e) => {
                  const val = e.target.value;
                  setCustomCampusName(val);
                  if (!pickupsEditedManually) {
                    const trimmed = val.trim();
                    setPickupLocationsText(
                      trimmed ? getCampusDefaultPickupSpots(trimmed).join(', ') : ''
                    );
                  }
                }}
                placeholder={t('customSchoolPlaceholder')}
                className="w-full px-3.5 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-white border border-emerald-300 dark:border-emerald-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label htmlFor="create-store-vtype" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                {t('vendorTypeLabel')}
              </label>
              <select
                id="create-store-vtype"
                value={vendorType}
                onChange={(e) => setVendorType(e.target.value as VendorType)}
                className="w-full px-3.5 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600"
              >
                <option value="Student Merchant">{translateVendorType(language, 'Student Merchant')}</option>
                <option value="Campus Partner / Cottage Business">
                  {translateVendorType(language, 'Campus Partner / Cottage Business')}
                </option>
              </select>
            </div>

            <div>
              <label htmlFor="create-store-category" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                {t('categoryLabel')}
              </label>
              <select
                id="create-store-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as StoreCategory)}
                className="w-full px-3.5 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {translateStoreCategory(language, cat)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label htmlFor="create-store-phone" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                {t('buyerPhoneLabel')}
              </label>
              <input
                id="create-store-phone"
                type="tel"
                value={sellerPhone}
                onChange={(e) => setSellerPhone(e.target.value)}
                placeholder="60123456789"
                className="w-full px-3.5 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>

            <div>
              <label htmlFor="create-store-prep" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                {t('basePrepMinsLabel')}
              </label>
              <input
                id="create-store-prep"
                type="number"
                min="2"
                max="60"
                value={basePrepMinutes}
                onChange={(e) => setBasePrepMinutes(e.target.value)}
                className="w-full px-3.5 py-2 text-sm font-mono bg-white dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>
          </div>

          <div>
            <label htmlFor="create-store-tagline" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              {t('createStoreShortTaglineLabel')}
            </label>
            <input
              id="create-store-tagline"
              type="text"
              value={tagline}
              onChange={(e) => setTagline(e.target.value)}
              placeholder={t('createStoreTaglinePlaceholder')}
              className="w-full px-3.5 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>

          <div>
            <label htmlFor="create-store-announcement" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              {t('createStoreBannerLabel')}
            </label>
            <input
              id="create-store-announcement"
              type="text"
              value={announcement}
              onChange={(e) => setAnnouncement(e.target.value)}
              placeholder={t('createStoreAnnouncePlaceholder')}
              className="w-full px-3.5 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>

          <div>
            <label htmlFor="create-store-pickups" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              {t('pickupSpotsCsvLabel')}
            </label>
            <input
              id="create-store-pickups"
              type="text"
              value={pickupLocationsText}
              onChange={(e) => {
                setPickupsEditedManually(true);
                setPickupLocationsText(e.target.value);
              }}
              placeholder={
                selectedCampusOption === CUSTOM_CAMPUS_OPTION && !customCampusName.trim()
                  ? 'e.g., Main Foyer, Block A Lobby'
                  : undefined
              }
              className="w-full px-3.5 py-2 text-xs bg-white dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label htmlFor="create-store-bank" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                {t('createStoreBankLabel')}
              </label>
              <input
                id="create-store-bank"
                type="text"
                value={bankDetails}
                onChange={(e) => setBankDetails(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 rounded-xl"
              />
            </div>
            <div>
              <label htmlFor="create-store-ig" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                {t('createStoreIgOpt')}
              </label>
              <input
                id="create-store-ig"
                type="text"
                value={instagramHandle}
                onChange={(e) => setInstagramHandle(e.target.value)}
                placeholder="@yourshop"
                className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 rounded-xl"
              />
            </div>
            <div>
              <label htmlFor="create-store-tg" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                {t('createStoreTgOpt')}
              </label>
              <input
                id="create-store-tg"
                type="text"
                value={telegramHandle}
                onChange={(e) => setTelegramHandle(e.target.value)}
                placeholder="t.me/channel"
                className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 rounded-xl"
              />
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs text-slate-600 dark:text-slate-300">
              <div className="font-bold text-slate-800 dark:text-white">{t('createStoreQrTitle')}</div>
              <div>{t('createStoreQrDesc')}</div>
            </div>
            <label className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-800 dark:text-white bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 rounded-xl cursor-pointer">
              <Upload className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
              {qrUrl ? t('createStoreQrReady') : t('createStoreQrUpload')}
              <input type="file" accept="image/*" onChange={handleQrUpload} className="sr-only" />
            </label>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
            >
              {t('cancelBtn')}
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-5 py-2.5 text-sm font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl transition-all active:scale-95"
            >
              <Sparkles className="w-4 h-4 text-amber-300" aria-hidden="true" />
              {t('publishShopBtn')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
