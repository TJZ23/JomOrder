import { AlertCircle, Sparkles, Upload, Wand2, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  BROWNIE_BAR_ARTWORK,
  MATCHA_LATTE_ARTWORK,
  PASTRY_BOX_ARTWORK,
  TEXTBOOK_ARTWORK,
  VINTAGE_TEE_ARTWORK,
  WIRELESS_MOUSE_ARTWORK,
} from '../data/svgAssets';
import type { Product } from '../types/jomorder';
import { suggestProductDetails } from '../utils/commerce';
import { ProductImage } from './ProductImage';

interface ProductEditorModalProps {
  isOpen: boolean;
  editingProduct: Product | null;
  onClose: () => void;
  onSaveProduct: (input: {
    name: string;
    description: string;
    price: number;
    stock: number;
    image_url: string;
    tags: string[];
  }) => void;
  onNotify: (text: string, type?: 'success' | 'info' | 'warning') => void;
}

interface DropPreset {
  label: string;
  name: string;
  description: string;
  price: string;
  stock: string;
  tags: string[];
  image_url: string;
}

const CAMPUS_DROP_PRESETS: DropPreset[] = [
  {
    label: '🍵 Matcha Latte',
    name: 'Iced Ceremonial Matcha Latte',
    description:
      'Uji ceremonial grade matcha whisked to order with creamy oat milk over crystal ice.',
    price: '7.50',
    stock: '20',
    tags: ['Best Seller 🔥', 'Iced Cold'],
    image_url: MATCHA_LATTE_ARTWORK,
  },
  {
    label: '🍫 Fudgy Brownie',
    name: 'Valrhona Sea Salt Brownie Bar',
    description:
      'Rich 70% dark chocolate brownie topped with Maldon sea salt flakes. Baked fresh in 7th College.',
    price: '6.00',
    stock: '18',
    tags: ['Fresh Batch', 'Halal'],
    image_url: BROWNIE_BAR_ARTWORK,
  },
  {
    label: '👕 Vintage Tee',
    name: '90s Washed Charcoal Vintage Tee',
    description:
      'Curated boxy heavyweight cotton tee in crisp condition. Freshly laundered & steamed.',
    price: '24.00',
    stock: '1',
    tags: ['One-of-a-kind 👕'],
    image_url: VINTAGE_TEE_ARTWORK,
  },
  {
    label: '📚 Exam Notes',
    name: 'Calculus & Linear Algebra Past-Year Bundle',
    description:
      'Neat printed & bound exam revision notes with worked tutorial solutions and sticky tabs.',
    price: '15.00',
    stock: '5',
    tags: ['Exam Ready 📚'],
    image_url: TEXTBOOK_ARTWORK,
  },
  {
    label: '🔌 Tech Accessory',
    name: 'Silent Wireless Study Mouse',
    description:
      'Whisper-quiet clicks for late-night library study sessions. Tested & includes AA battery.',
    price: '29.00',
    stock: '2',
    tags: ['Like-New 🔋'],
    image_url: WIRELESS_MOUSE_ARTWORK,
  },
  {
    label: '🥐 Pastry Box',
    name: 'Artisan Campus Butter Pastry Box (4 pcs)',
    description:
      'Golden flaky croissants & pandan danishes baked fresh at 7:00 AM for morning drops.',
    price: '14.00',
    stock: '12',
    tags: ['Limited Drop ⚡', 'Halal'],
    image_url: PASTRY_BOX_ARTWORK,
  },
];

const QUICK_TAG_OPTIONS = [
  'Best Seller 🔥',
  'Fresh Batch',
  'Halal',
  'Limited Drop ⚡',
  'One-of-a-kind 👕',
  'Exam Ready 📚',
  'Like-New 🔋',
  'Iced Cold',
];

export function ProductEditorModal({
  isOpen,
  editingProduct,
  onClose,
  onSaveProduct,
  onNotify,
}: ProductEditorModalProps) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [stock, setStock] = useState('15');
  const [imageUrl, setImageUrl] = useState(MATCHA_LATTE_ARTWORK);
  const [tags, setTags] = useState<string[]>(['Fresh Batch']);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    if (editingProduct) {
      setName(editingProduct.name);
      setDescription(editingProduct.description);
      setPrice(editingProduct.price.toFixed(2));
      setStock(String(editingProduct.stock));
      setImageUrl(editingProduct.image_url);
      setTags(editingProduct.tags);
    } else {
      setName('');
      setDescription('');
      setPrice('');
      setStock('15');
      setImageUrl(MATCHA_LATTE_ARTWORK);
      setTags(['Fresh Batch']);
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

  const handleApplyPreset = (preset: DropPreset) => {
    setName(preset.name);
    setDescription(preset.description);
    setPrice(preset.price);
    setStock(preset.stock);
    setTags(preset.tags);
    setImageUrl(preset.image_url);
    setError('');
    onNotify(`Applied "${preset.label}" campus drop preset!`, 'info');
  };

  const handleAiAutoFill = () => {
    const suggestion = suggestProductDetails(name || 'Matcha');
    setDescription(suggestion.description);
    if (!price) setPrice(suggestion.price);
    setTags(suggestion.tags);
    onNotify('AI Auto-Filled description, suggested RM price & tags!', 'info');
  };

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
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const parsedPrice = Number.parseFloat(price);
    const parsedStock = Number.parseInt(stock, 10);

    if (!name.trim()) {
      setError('Please enter a product title.');
      return;
    }
    if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
      setError('Please enter a valid price greater than RM 0.00.');
      return;
    }
    if (!Number.isFinite(parsedStock) || parsedStock < 0) {
      setError('Stock quantity must be 0 or higher.');
      return;
    }

    onSaveProduct({
      name: name.trim(),
      description:
        description.trim() || 'Fresh campus drop ready for self-pickup or dorm delivery.',
      price: parsedPrice,
      stock: parsedStock,
      image_url: imageUrl.trim() || MATCHA_LATTE_ARTWORK,
      tags: tags.length > 0 ? tags : ['Fresh Drop'],
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-label={editingProduct ? 'Edit Drop Item' : 'Add New Campus Drop'}
      onClick={onClose}
    >
      <div
        className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-2xl w-full max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between sticky top-0 bg-white z-10">
          <div>
            <h2 className="font-display text-base font-extrabold text-slate-900">
              {editingProduct ? 'Edit Drop Item' : 'Add New Campus Drop'}
            </h2>
            <p className="text-xs text-slate-500">
              Use 1-Tap Campus Drop Presets or customize with AI Auto-Fill.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
            aria-label="Close product editor modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {error && (
            <div className="flex items-start gap-2.5 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          {/* 1-Tap Campus Drop Presets */}
          {!editingProduct && (
            <div className="bg-emerald-50/70 border border-emerald-200 rounded-2xl p-4 space-y-2.5">
              <div className="text-xs font-bold text-emerald-900 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-500" aria-hidden="true" />
                1-Tap Campus Drop Presets (Auto-fills title, description, price &amp; artwork)
              </div>
              <div className="flex flex-wrap gap-2">
                {CAMPUS_DROP_PRESETS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => handleApplyPreset(preset)}
                    className="px-3 py-1.5 rounded-xl bg-white hover:bg-emerald-600 hover:text-white border border-emerald-200 text-xs font-semibold text-slate-800 transition-colors shadow-2xs"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-start">
            <div className="sm:col-span-4">
              <div className="h-36 rounded-2xl overflow-hidden border border-slate-200 bg-slate-100">
                <ProductImage
                  src={imageUrl}
                  alt={name || 'Drop item preview'}
                  className="w-full h-full object-cover"
                />
              </div>
              <label className="mt-2 w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-xl cursor-pointer">
                <Upload className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                Upload Photo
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
                <div className="flex items-center justify-between mb-1">
                  <label htmlFor="prod-name" className="text-xs font-semibold text-slate-700">
                    Drop Title
                  </label>
                  <button
                    type="button"
                    onClick={handleAiAutoFill}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 hover:text-emerald-800"
                  >
                    <Wand2 className="w-3 h-3" aria-hidden="true" />
                    AI Auto-Fill Copy
                  </button>
                </div>
                <input
                  id="prod-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Iced Ceremonial Matcha Latte"
                  className="w-full px-3.5 py-2 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="prod-price" className="block text-xs font-semibold text-slate-700 mb-1">
                    Price (RM)
                  </label>
                  <input
                    id="prod-price"
                    type="number"
                    step="0.10"
                    min="0.10"
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    placeholder="7.50"
                    className="w-full px-3.5 py-2 text-sm font-mono bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>
                <div>
                  <label htmlFor="prod-stock" className="block text-xs font-semibold text-slate-700 mb-1">
                    Batch Stock
                  </label>
                  <input
                    id="prod-stock"
                    type="number"
                    min="0"
                    value={stock}
                    onChange={(e) => setStock(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm font-mono bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="prod-image-url" className="block text-xs font-semibold text-slate-700 mb-1">
                  Image URL or Preset Artwork
                </label>
                <input
                  id="prod-image-url"
                  type="text"
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  placeholder="https://... or preset SVG data URI"
                  className="w-full px-3 py-1.5 text-xs font-mono bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>
            </div>
          </div>

          <div>
            <label htmlFor="prod-desc" className="block text-xs font-semibold text-slate-700 mb-1">
              Description
            </label>
            <textarea
              id="prod-desc"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Ingredients, condition, size, or pickup instructions..."
              className="w-full px-3.5 py-2 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>

          <div>
            <span className="block text-xs font-semibold text-slate-700 mb-2">
              Drop Badges &amp; Tags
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
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {tag}
                  </button>
                );
              })}
            </div>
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
              className="px-5 py-2.5 text-sm font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl transition-all active:scale-95"
            >
              {editingProduct ? 'Save Changes' : 'Publish Drop Item'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
