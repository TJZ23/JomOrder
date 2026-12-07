import {
  Check,
  Clock,
  Copy,
  ExternalLink,
  Link2,
  MapPin,
  MessageCircle,
  Printer,
  QrCode,
  Send,
  Sparkles,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { getTranslation } from '../data/i18n';
import type { Language, Order, Product, Store } from '../types/jomorder';
import { buildGoogleMapsSearchUrl, buildTelegramChannelText, buildWhatsAppBroadcastText } from '../utils/commerce';

interface ShareShopModalProps {
  isOpen: boolean;
  store: Store | null;
  products: Product[];
  orders: Order[];
  language: Language;
  onClose: () => void;
  onNotify: (text: string, type?: 'success' | 'info' | 'warning') => void;
}

type ChannelTab = 'whatsapp' | 'telegram' | 'creator' | 'tent';

export function ShareShopModal({
  isOpen,
  store,
  products,
  orders,
  language,
  onClose,
  onNotify,
}: ShareShopModalProps) {
  const t = (key: Parameters<typeof getTranslation>[1]) => getTranslation(language, key);
  const [activeTab, setActiveTab] = useState<ChannelTab>('whatsapp');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen || !store) return null;

  const shortLink = `https://jomorder.pro/s/${store.slug}`;
  const storeOrders = orders.filter((o) => o.store_id === store.id);
  const storeProducts = products.filter((p) => p.store_id === store.id);
  const whatsappText = buildWhatsAppBroadcastText(store, storeOrders);
  const telegramText = buildTelegramChannelText(store, storeProducts);
  const creatorCaption = [
    `${store.store_name} (${store.campus}) — ${t('selfPickupLabel')}`,
    `${t('pickupSpotsTitle')}: ${store.pickup_locations.join(' / ')}`,
    `${t('bioLinkLabel')}: ${shortLink}`,
    store.social_links.tiktok ? `TikTok: ${store.social_links.tiktok}` : '',
    store.social_links.xhs ? `Lemon8 / XHS: ${store.social_links.xhs}` : '',
    store.social_links.instagram ? `Instagram: ${store.social_links.instagram}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  const copyText = async (value: string, key: string, toastMessage: string) => {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      // Fallback accepted
    }
    setCopiedKey(key);
    onNotify(toastMessage, 'success');
    window.setTimeout(() => setCopiedKey(null), 2000);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`${t('launchHubModalTitle')} — ${store.store_name}`}
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl max-w-2xl w-full max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800 sticky top-0 bg-white dark:bg-slate-900 z-10">
          <div>
            <h2 className="font-display text-base font-extrabold text-slate-900 dark:text-white">
              {t('launchHubModalTitle')}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">{t('launchHubModalSub')}</p>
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

        <div className="p-6 space-y-5">
          {/* Bio-Link Copy Bar */}
          <div>
            <label
              htmlFor="share-short-link"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
            >
              {t('bioLinkLabel')}
            </label>
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <Link2
                  className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
                  aria-hidden="true"
                />
                <input
                  id="share-short-link"
                  type="text"
                  readOnly
                  value={shortLink}
                  className="w-full pl-9 pr-3 py-2.5 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-800 dark:text-slate-100"
                />
              </div>
              <button
                type="button"
                onClick={() => copyText(shortLink, 'link', `${t('toastCopiedPrefix')} ${shortLink}`)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-bold text-slate-800 dark:text-white bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl transition-colors whitespace-nowrap"
              >
                {copiedKey === 'link' ? (
                  <Check className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                ) : (
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                {copiedKey === 'link' ? t('copiedBtn') : t('copyLinkBtn')}
              </button>
            </div>
          </div>

          {/* Channel Tabs */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2" role="tablist">
            {[
              { id: 'whatsapp' as const, label: t('tabWhatsappGroup') },
              { id: 'telegram' as const, label: t('tabTelegramChannel') },
              { id: 'creator' as const, label: t('tabSocialHandles') },
              { id: 'tent' as const, label: t('tabQrTentCard') },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={activeTab === tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-3 py-2 rounded-xl text-xs font-bold transition-colors whitespace-nowrap ${
                  activeTab === tab.id
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Channel Content */}
          {activeTab === 'whatsapp' && (
            <div className="space-y-3">
              <pre className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-700 dark:text-slate-200 whitespace-pre-wrap font-sans leading-relaxed max-h-60 overflow-y-auto">
                {whatsappText}
              </pre>
              <button
                type="button"
                onClick={() => copyText(whatsappText, 'wa', t('toastCopiedWaBroadcast'))}
                className="w-full py-3 px-4 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl flex items-center justify-center gap-2"
              >
                {copiedKey === 'wa' ? (
                  <Check className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <MessageCircle className="w-4 h-4" aria-hidden="true" />
                )}
                {copiedKey === 'wa' ? t('whatsappCopiedBtn') : t('copyWhatsappBroadcastBtn')}
              </button>
            </div>
          )}

          {activeTab === 'telegram' && (
            <div className="space-y-3">
              <pre className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-700 dark:text-slate-200 whitespace-pre-wrap font-sans leading-relaxed max-h-60 overflow-y-auto">
                {telegramText}
              </pre>
              <button
                type="button"
                onClick={() => copyText(telegramText, 'tg', t('toastCopiedTgPost'))}
                className="w-full py-3 px-4 bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold rounded-xl flex items-center justify-center gap-2"
              >
                {copiedKey === 'tg' ? (
                  <Check className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <Send className="w-4 h-4" aria-hidden="true" />
                )}
                {copiedKey === 'tg' ? t('telegramCopiedBtn') : t('copyTelegramPostBtn')}
              </button>
            </div>
          )}

          {activeTab === 'creator' && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                {[
                  { label: 'TikTok', value: store.social_links.tiktok || t('notLinkedText') },
                  { label: 'Lemon8 / XHS', value: store.social_links.xhs || t('notLinkedText') },
                  { label: 'Instagram', value: store.social_links.instagram || t('notLinkedText') },
                  { label: 'Telegram', value: store.social_links.telegram || t('notLinkedText') },
                ].map((handle) => (
                  <div
                    key={handle.label}
                    className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                  >
                    <div className="text-[10px] font-bold uppercase text-slate-400">
                      {handle.label}
                    </div>
                    <div className="font-semibold text-slate-900 dark:text-white truncate mt-0.5">
                      {handle.value}
                    </div>
                  </div>
                ))}
              </div>
              <pre className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-700 dark:text-slate-200 whitespace-pre-wrap font-sans leading-relaxed">
                {creatorCaption}
              </pre>
              <button
                type="button"
                onClick={() => copyText(creatorCaption, 'creator', t('toastCopiedSocialCaption'))}
                className="w-full py-3 px-4 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl flex items-center justify-center gap-2"
              >
                <Copy className="w-4 h-4" aria-hidden="true" />
                {copiedKey === 'creator' ? t('socialCaptionCopiedBtn') : t('copySocialCaptionBtn')}
              </button>
            </div>
          )}

          {activeTab === 'tent' && (
            <div className="space-y-4">
              <div className="bg-gradient-to-br from-emerald-950 via-emerald-900 to-slate-900 text-white rounded-3xl p-6 shadow-lg border border-emerald-700/60">
                <div className="flex items-center justify-between gap-2 mb-4">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400 text-slate-950 text-[11px] font-extrabold">
                    <Sparkles className="w-3 h-3" aria-hidden="true" />
                    {t('tentCardBannerText')}
                  </span>
                  <span className="text-xs font-semibold text-emerald-200">{store.campus}</span>
                </div>

                <div className="flex flex-col sm:flex-row items-center gap-5">
                  {store.duitnow_qr_url && (
                    <div className="bg-white p-2.5 rounded-2xl shadow-md shrink-0">
                      <img
                        src={store.duitnow_qr_url}
                        alt={store.store_name}
                        className="w-32 h-36 object-contain"
                      />
                    </div>
                  )}

                  <div className="flex-1 text-center sm:text-left space-y-2">
                    <h3 className="font-display text-xl font-extrabold leading-tight">
                      {store.store_name}
                    </h3>
                    <p className="text-xs text-emerald-100/90">{store.tagline}</p>
                    <div className="space-y-1 text-[11px] text-emerald-200">
                      <div className="flex items-center justify-center sm:justify-start gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-amber-300 shrink-0" aria-hidden="true" />
                        <span>
                          {t('tentCardBasePrepPrefix')}
                          {store.base_prep_time_minutes} {t('tentCardLiveEtaSuffix')}
                        </span>
                      </div>
                      <div className="flex items-center justify-center sm:justify-start gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-amber-300 shrink-0" aria-hidden="true" />
                        <a
                          href={buildGoogleMapsSearchUrl(
                            store.pickup_locations[0] ?? store.campus,
                            store.campus
                          )}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 hover:underline"
                        >
                          <span>{store.pickup_locations[0] ?? t('selfPickupLabel')}</span>
                          <ExternalLink className="w-3 h-3 shrink-0 opacity-80" aria-hidden="true" />
                        </a>
                      </div>
                    </div>
                    <div className="pt-1">
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/15 font-mono text-[11px] text-amber-200">
                        <QrCode className="w-3 h-3" aria-hidden="true" />
                        {shortLink}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => window.print()}
                className="w-full py-3 px-4 bg-slate-900 dark:bg-white text-white dark:text-slate-950 hover:opacity-90 text-xs font-bold rounded-xl flex items-center justify-center gap-2"
              >
                <Printer className="w-4 h-4" aria-hidden="true" />
                {t('printTentCardBtn')}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
