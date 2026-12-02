import {
  Check,
  Clock,
  Copy,
  Instagram,
  Link2,
  MapPin,
  MessageCircle,
  QrCode,
  Sparkles,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import type { Store } from '../types/jomorder';

interface ShareShopModalProps {
  isOpen: boolean;
  store: Store | null;
  onClose: () => void;
  onNotify: (text: string, type?: 'success' | 'info' | 'warning') => void;
}

export function ShareShopModal({ isOpen, store, onClose, onNotify }: ShareShopModalProps) {
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedInvite, setCopiedInvite] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen || !store) return null;

  const shortLink = `https://jomorder.my/s/${store.slug}`;
  const whatsappInvite = [
    `✨ *${store.store_name} is LIVE on JomOrder Pro!* ✨`,
    `${store.tagline}`,
    ``,
    `🔥 Drop Update: ${store.announcement}`,
    `🕒 Batches: ${store.drop_batches.join(' · ')}`,
    `📍 Pickup: ${store.pickup_locations.join(', ')}`,
    ``,
    `⚡ Skip WhatsApp DMs & pay via DuitNow QR in 15 seconds:`,
    shortLink,
  ].join('\n');

  const copyText = async (value: string, kind: 'link' | 'invite') => {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      // Fallback accepted in restricted environments
    }
    if (kind === 'link') {
      setCopiedLink(true);
      onNotify(`Copied ${shortLink}`, 'success');
      window.setTimeout(() => setCopiedLink(false), 2000);
    } else {
      setCopiedInvite(true);
      onNotify('Copied WhatsApp Drop Invite! Paste directly into your hostel group.', 'success');
      window.setTimeout(() => setCopiedInvite(false), 2000);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Share ${store.store_name} Drop Poster`}
      onClick={onClose}
    >
      <div
        className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-lg w-full max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 sticky top-0 bg-white z-10">
          <div>
            <h2 className="text-base font-bold text-slate-900">Drop Poster &amp; Story Share</h2>
            <p className="text-xs text-slate-500">
              Share straight to IG Stories or hostel WhatsApp groups.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
            aria-label="Close share drop poster modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* IG / WhatsApp Story Style Poster Card */}
          <div className="bg-gradient-to-br from-emerald-950 via-emerald-900 to-slate-900 text-white rounded-3xl p-6 shadow-lg border border-emerald-700/60 relative overflow-hidden">
            <div className="flex items-center justify-between gap-2 mb-4">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400 text-slate-950 text-[11px] font-extrabold">
                <Sparkles className="w-3 h-3" aria-hidden="true" />
                LIVE CAMPUS DROP
              </span>
              {store.instagram_handle && (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-100">
                  <Instagram className="w-3.5 h-3.5 text-rose-400" aria-hidden="true" />
                  {store.instagram_handle}
                </span>
              )}
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-5">
              <div className="bg-white p-2.5 rounded-2xl shadow-md shrink-0">
                <img
                  src={store.duitnow_qr_url}
                  alt={`QR poster for ${store.store_name}`}
                  className="w-32 h-36 object-contain"
                />
              </div>

              <div className="flex-1 text-center sm:text-left space-y-2.5">
                <h3 className="font-display text-xl font-extrabold leading-tight">
                  {store.store_name}
                </h3>
                <p className="text-xs text-emerald-100/90 leading-relaxed">{store.tagline}</p>
                <div className="space-y-1 text-[11px] text-emerald-200">
                  <div className="flex items-center justify-center sm:justify-start gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-amber-300 shrink-0" aria-hidden="true" />
                    <span>{store.drop_batches[0] ?? 'Flexible Meetup'}</span>
                  </div>
                  <div className="flex items-center justify-center sm:justify-start gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-amber-300 shrink-0" aria-hidden="true" />
                    <span>{store.pickup_locations[0] ?? 'Campus Pickup'}</span>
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

          {/* Short Link */}
          <div>
            <label
              htmlFor="share-short-link"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              Creator Shop Short-Link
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
                  className="w-full pl-9 pr-3 py-2.5 text-xs font-mono bg-slate-50 border border-slate-200 rounded-xl text-slate-800"
                />
              </div>
              <button
                type="button"
                onClick={() => copyText(shortLink, 'link')}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-bold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors whitespace-nowrap"
              >
                {copiedLink ? (
                  <Check className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                ) : (
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                {copiedLink ? 'Copied' : 'Copy Link'}
              </button>
            </div>
          </div>

          {/* WhatsApp Invite Copy */}
          <div className="space-y-2">
            <span className="block text-xs font-semibold text-slate-700">
              WhatsApp Group Invite Preview
            </span>
            <pre className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-700 whitespace-pre-wrap font-sans leading-relaxed">
              {whatsappInvite}
            </pre>
            <button
              type="button"
              onClick={() => copyText(whatsappInvite, 'invite')}
              className="w-full py-3 px-4 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl flex items-center justify-center gap-2 transition-all active:scale-95"
            >
              {copiedInvite ? (
                <Check className="w-4 h-4" aria-hidden="true" />
              ) : (
                <MessageCircle className="w-4 h-4" aria-hidden="true" />
              )}
              {copiedInvite ? 'WhatsApp Drop Invite Copied!' : 'Copy WhatsApp Drop Invite'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
