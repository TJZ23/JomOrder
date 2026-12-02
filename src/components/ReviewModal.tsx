import { AlertCircle, Camera, Sparkles, Star, Upload, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { Order } from '../types/jomorder';

interface ReviewModalProps {
  isOpen: boolean;
  order: Order | null;
  onClose: () => void;
  onSubmitReview: (input: {
    store_id: number;
    order_id: number;
    buyer_name: string;
    rating: number;
    comment: string;
    photo_url?: string;
  }) => void;
}

const SAMPLE_PROOF_PHOTOS: Record<number, string> = {
  1: '/src/assets/images/product_nasi_lemak_1796141202746.jpg',
  2: '/src/assets/images/product_desk_lamp_tech_1796141203361.jpg',
  3: '/src/assets/images/product_crochet_capybara_1796141202471.jpg',
};

export function ReviewModal({ isOpen, order, onClose, onSubmitReview }: ReviewModalProps) {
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

    if (!comment.trim()) {
      setError('Please write a short comment about your pickup experience.');
      return;
    }

    onSubmitReview({
      store_id: order.store_id,
      order_id: order.id,
      buyer_name: order.buyer_name,
      rating,
      comment: comment.trim(),
      photo_url: photoUrl || undefined,
    });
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
      aria-label={`Leave Feedback for ${order.store_name}`}
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-lg w-full max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 sticky top-0 bg-white z-10">
          <div>
            <h2 className="text-base font-bold text-slate-900">Leave Feedback & Photo Proof</h2>
            <p className="text-xs text-slate-500">
              Order #{order.id} · {order.store_name}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
            aria-label="Close feedback modal"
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

          {/* Star Rating */}
          <div>
            <span className="block text-xs font-semibold text-slate-700 mb-2">
              Your Rating
            </span>
            <div className="flex items-center gap-2">
              {[1, 2, 3, 4, 5].map((starValue) => (
                <button
                  key={starValue}
                  type="button"
                  onClick={() => setRating(starValue)}
                  className={`p-2 rounded-lg border transition-colors ${
                    starValue <= rating
                      ? 'bg-amber-50 border-amber-300 text-amber-500'
                      : 'bg-slate-50 border-slate-200 text-slate-300 hover:text-amber-400'
                  }`}
                  aria-label={`Rate ${starValue} out of 5 stars`}
                >
                  <Star
                    className={`w-5 h-5 ${starValue <= rating ? 'fill-amber-400' : ''}`}
                    aria-hidden="true"
                  />
                </button>
              ))}
              <span className="ml-2 text-xs font-semibold text-slate-700 tabular-nums">
                {rating} / 5 Stars
              </span>
            </div>
          </div>

          {/* Comment */}
          <div>
            <label htmlFor="review-comment" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Share your experience
            </label>
            <textarea
              id="review-comment"
              rows={3}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="How was the food, item condition, or pickup punctuality?"
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>

          {/* Photo Proof Upload */}
          <div className="space-y-2.5">
            <span className="block text-xs font-semibold text-slate-700">
              Add "Proof of Use" Photo (optional)
            </span>
            <div className="flex flex-wrap items-center gap-2.5">
              <label className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl cursor-pointer transition-colors">
                <Upload className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                Upload Photo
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
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-amber-800 bg-amber-50 border border-amber-200 hover:bg-amber-100 rounded-xl transition-colors"
              >
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                Use Sample Item Photo
              </button>
            </div>

            {photoUrl ? (
              <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center gap-3">
                <img
                  src={photoUrl}
                  alt="Review proof preview"
                  className="w-20 h-20 object-cover rounded-lg border border-slate-200"
                />
                <div className="text-xs text-slate-600 flex-1">
                  <div className="font-semibold text-emerald-700 flex items-center gap-1">
                    <Camera className="w-3.5 h-3.5" aria-hidden="true" />
                    Photo Proof Attached
                  </div>
                  <button
                    type="button"
                    onClick={() => setPhotoUrl('')}
                    className="mt-1 text-[11px] font-medium text-rose-600 hover:underline"
                  >
                    Remove photo
                  </button>
                </div>
              </div>
            ) : null}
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
              className="px-5 py-2.5 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl transition-colors"
            >
              Post Photo Review
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
