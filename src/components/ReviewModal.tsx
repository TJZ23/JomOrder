import { AlertCircle, Camera, Sparkles, Star, Upload, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { getTranslation } from '../data/i18n';
import type { Language, Order, Review } from '../types/jomorder';

interface ReviewModalProps {
  isOpen: boolean;
  order: Order | null;
  existingReview?: Review | null;
  language: Language;
  prefillPhoto?: boolean;
  onClose: () => void;
  onSubmitReview: (input: {
    store_id: number;
    order_id: number;
    buyer_name: string;
    rating: number;
    comment: string;
    photo_url?: string;
  }) => void;
  onUpdateReview?: (
    reviewId: number,
    patch: { rating: number; comment: string; photo_url?: string }
  ) => void;
  onDeleteReview?: (reviewId: number) => void;
}

const SAMPLE_PROOF_PHOTOS: Record<number, string> = {
  1: '/src/assets/images/product_nasi_lemak_1796141202746.jpg',
  2: '/src/assets/images/product_karipap_pusing_1796141201413.jpg',
  3: '/src/assets/images/product_desk_lamp_tech_1796141203361.jpg',
};

export function ReviewModal({
  isOpen,
  order,
  existingReview = null,
  language,
  prefillPhoto = false,
  onClose,
  onSubmitReview,
  onUpdateReview,
  onDeleteReview,
}: ReviewModalProps) {
  const t = (key: Parameters<typeof getTranslation>[1]) => getTranslation(language, key);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  // Reset form when opening; prefill from an existing review in edit mode
  useEffect(() => {
    if (!isOpen) return;
    if (existingReview) {
      setRating(existingReview.rating);
      setComment(existingReview.comment);
      setPhotoUrl(existingReview.photo_url ?? '');
    } else {
      setRating(5);
      setComment('');
      setPhotoUrl('');
    }
    setError('');
  }, [isOpen, existingReview]);

  // Photo-first mode: arriving from "Snap a Photo" auto-attaches the sample proof photo
  useEffect(() => {
    if (!isOpen || !order || !prefillPhoto || existingReview) return;
    setPhotoUrl(
      SAMPLE_PROOF_PHOTOS[order.store_id] ??
        '/src/assets/images/product_kuih_serimuka_1796141200813.jpg'
    );
  }, [isOpen, order, prefillPhoto, existingReview]);

  if (!isOpen || !order) return null;

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPhotoUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleUseSamplePhoto = () => {
    setPhotoUrl(
      SAMPLE_PROOF_PHOTOS[order.store_id] ??
        '/src/assets/images/product_kuih_serimuka_1796141200813.jpg'
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (existingReview && onUpdateReview) {
      onUpdateReview(existingReview.id, {
        rating,
        comment: comment.trim(),
        photo_url: photoUrl || undefined,
      });
    } else {
      onSubmitReview({
        store_id: order.store_id,
        order_id: order.id,
        buyer_name: order.buyer_name,
        rating,
        comment: comment.trim(),
        photo_url: photoUrl || undefined,
      });
    }
    setComment('');
    setPhotoUrl('');
    setRating(5);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`${t('reviewModalTitle')} — ${order.store_name}`}
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl max-w-lg w-full max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800 sticky top-0 bg-white dark:bg-slate-900 z-10">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              {existingReview ? t('reviewEditTitle') : t('reviewModalTitle')}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {t('orderLabel')} #{order.id} · {order.store_name}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {existingReview && onDeleteReview && (
              <button
                type="button"
                onClick={() => {
                  onDeleteReview(existingReview.id);
                  onClose();
                }}
                className="px-3 py-2 rounded-lg text-xs font-bold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
              >
                {t('reviewDeleteBtn')}
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label={t('closeBtn')}
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {error && (
            <div className="flex items-start gap-2.5 p-3 rounded-lg bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-xs">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
              {t('yourRatingLabel')}
            </span>
            <div className="flex items-center gap-2">
              {[1, 2, 3, 4, 5].map((starValue) => (
                <button
                  key={starValue}
                  type="button"
                  onClick={() => setRating(starValue)}
                  className={`p-2 rounded-lg border transition-colors ${
                    starValue <= rating
                      ? 'bg-amber-50 dark:bg-amber-500/20 border-amber-300 dark:border-amber-500 text-amber-500'
                      : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-300 hover:text-amber-400'
                  }`}
                  aria-label={`${starValue}/5 ${t('starsSuffix')}`}
                >
                  <Star
                    className={`w-5 h-5 ${starValue <= rating ? 'fill-amber-400' : ''}`}
                    aria-hidden="true"
                  />
                </button>
              ))}
              <span className="ml-2 text-xs font-semibold text-slate-700 dark:text-slate-300 tabular-nums">
                {rating} / 5 {t('starsSuffix')}
              </span>
            </div>
          </div>

          <div>
            <label htmlFor="review-comment" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              {t('shareExpLabel')} <span className="font-normal text-slate-400">({t('reviewOptionalTag')})</span>
            </label>
            <textarea
              id="review-comment"
              rows={3}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder={t('shareExpPlaceholder')}
              className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>

          <div className="space-y-2.5">
            <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              {t('addPhotoOptLabel')}
            </span>
            <div className="flex flex-wrap items-center gap-2.5">
              <label className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 rounded-xl cursor-pointer transition-colors">
                <Upload className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                {t('uploadPhotoBtn')}
                <input
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoUpload}
                  className="sr-only"
                />
              </label>
              <button
                type="button"
                onClick={handleUseSamplePhoto}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-500/20 border border-amber-200 dark:border-amber-500/30 hover:bg-amber-100 rounded-xl transition-colors"
              >
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                {t('useSamplePhotoBtn')}
              </button>
            </div>

            {photoUrl && (
              <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center gap-3">
                <img
                  src={photoUrl}
                  alt={t('photoProofAttached')}
                  className="w-20 h-20 object-cover rounded-lg border border-slate-200 dark:border-slate-700"
                />
                <div className="text-xs text-slate-600 dark:text-slate-300 flex-1">
                  <div className="font-semibold text-emerald-700 dark:text-emerald-400 flex items-center gap-1">
                    <Camera className="w-3.5 h-3.5" aria-hidden="true" />
                    {t('photoProofAttached')}
                  </div>
                  <button
                    type="button"
                    onClick={() => setPhotoUrl('')}
                    className="mt-1 text-[11px] font-medium text-rose-600 dark:text-rose-400 hover:underline"
                  >
                    {t('removePhotoBtn')}
                  </button>
                </div>
              </div>
            )}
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
              className="px-5 py-2.5 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl transition-colors"
            >
              {t('postPhotoReviewBtn')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
