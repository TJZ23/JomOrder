import { AlertCircle, Upload, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { getTranslation, translateProductTag } from '../data/i18n';
import type { Language, Product } from '../types/jomorder';
import { ProductImage } from './ProductImage';

interface ProductEditorModalProps {
  isOpen: boolean;
  editingProduct: Product | null;
  language: Language;
  onClose: () => void;
  onSaveProduct: (input: {
    name: string;
    description: string;
    price: number;
    stock: number;
    prep_time_minutes: number;
    image_url: string;
    tags: string[];
  }) => void;
}

const QUICK_TAG_OPTIONS = [
  'Best Seller',
  'Fresh Batch',
  'Halal',
  'Hot Batch',
  '1-of-1 Thrift',
  'Exam Ready',
  'Cottage Recipe',
  'Iced',
];

export function ProductEditorModal({
  isOpen,
  editingProduct,
  language,
  onClose,
  onSaveProduct,
}: ProductEditorModalProps) {
  const t = (key: Parameters<typeof getTranslation>[1]) => getTranslation(language, key);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [stock, setStock] = useState('0');
  const [prepTime, setPrepTime] = useState('4');
  const [imageUrl, setImageUrl] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    if (editingProduct) {
      setName(editingProduct.name);
      setDescription(editingProduct.description);
      setPrice(editingProduct.price.toFixed(2));
      setStock(String(editingProduct.stock));
      setPrepTime(String(editingProduct.prep_time_minutes));
      setImageUrl(editingProduct.image_url);
      setTags(editingProduct.tags);
    } else {
      setName('');
      setDescription('');
      setPrice('');
      setStock('0');
      setPrepTime('4');
      setImageUrl('');
      setTags([]);
    }
    setError('');
  }, [isOpen, editingProduct]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImageUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const toggleTag = (tag: string) => {
    setTags((prev) =>
      prev.includes(tag) ? prev.filter((item) => item !== tag) : [...prev, tag]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const parsedPrice = Number.parseFloat(price);
    const parsedStock = Number.parseInt(stock, 10);
    const parsedPrep = Number.parseInt(prepTime, 10);

    if (!name.trim()) {
      setError(t('prodErrTitle'));
      return;
    }
    if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
      setError(t('prodErrPrice'));
      return;
    }
    if (!Number.isFinite(parsedStock) || parsedStock < 0) {
      setError(t('prodErrStock'));
      return;
    }

    onSaveProduct({
      name: name.trim(),
      description: description.trim(),
      price: parsedPrice,
      stock: parsedStock,
      prep_time_minutes: Number.isFinite(parsedPrep) && parsedPrep > 0 ? parsedPrep : 4,
      image_url: imageUrl.trim(),
      tags,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-label={editingProduct ? t('editItemTitle') : t('addItemTitle')}
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl max-w-2xl w-full max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between sticky top-0 bg-white dark:bg-slate-900 z-10">
          <div>
            <h2 className="font-display text-base font-extrabold text-slate-900 dark:text-white">
              {editingProduct ? t('editItemTitle') : t('addItemTitle')}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">{t('productModalSub')}</p>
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

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {error && (
            <div className="flex items-start gap-2.5 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-xs">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-start">
            <div className="sm:col-span-4">
              <div className="h-36 rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800">
                <ProductImage
                  src={imageUrl}
                  alt={name || t('itemTitleLabel')}
                  className="w-full h-full object-cover"
                />
              </div>
              <label className="mt-2 w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl cursor-pointer">
                <Upload className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                {t('uploadPhotoBtn')}
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="sr-only"
                />
              </label>
            </div>

            <div className="sm:col-span-8 space-y-3.5">
              <div>
                <label htmlFor="prod-name" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {t('itemTitleLabel')}
                </label>
                <input
                  id="prod-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={t('prodNamePlaceholder')}
                  className="w-full px-3.5 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label htmlFor="prod-price" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {t('priceRmLabel')}
                  </label>
                  <input
                    id="prod-price"
                    type="number"
                    step="0.10"
                    min="0.10"
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    placeholder="7.50"
                    className="w-full px-3 py-2 text-sm font-mono bg-white dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>
                <div>
                  <label htmlFor="prod-stock" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {t('stockLabel')}
                  </label>
                  <input
                    id="prod-stock"
                    type="number"
                    min="0"
                    value={stock}
                    onChange={(e) => setStock(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono bg-white dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>
                <div>
                  <label htmlFor="prod-prep" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {t('prepMinsShortLabel')}
                  </label>
                  <input
                    id="prod-prep"
                    type="number"
                    min="1"
                    max="60"
                    value={prepTime}
                    onChange={(e) => setPrepTime(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono bg-white dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="prod-image-url" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {t('imageUrlLabel')}
                </label>
                <input
                  id="prod-image-url"
                  type="text"
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs font-mono bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>
            </div>
          </div>

          <div>
            <label htmlFor="prod-desc" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              {t('descriptionLabel')}
            </label>
            <textarea
              id="prod-desc"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={t('prodDescPlaceholder')}
              className="w-full px-3.5 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>

          <div>
            <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
              {t('badgeTagLabel')}
            </span>
            <div className="flex flex-wrap gap-1.5">
              {QUICK_TAG_OPTIONS.map((tag) => {
                const active = tags.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => toggleTag(tag)}
                    className={`px-3 py-1 rounded-full text-xs font-semibold border transition-colors ${
                      active
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {translateProductTag(language, tag)}
                  </button>
                );
              })}
            </div>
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
              className="px-5 py-2.5 text-sm font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl transition-all active:scale-95"
            >
              {editingProduct ? t('saveChangesBtn') : t('publishItemBtn')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
