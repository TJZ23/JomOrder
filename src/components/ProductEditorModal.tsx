import { AlertCircle, Image as ImageIcon, Upload, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { KUIH_LAPIS_ARTWORK } from '../data/svgAssets';
import type { Product } from '../types/jomorder';

interface ProductEditorModalProps {
  isOpen: boolean;
  editingProduct: Product | null;
  storeId: number;
  onClose: () => void;
  onSaveNew: (input: {
    store_id: number;
    name: string;
    description: string;
    price: number;
    stock: number;
    image_url: string;
  }) => void;
  onSaveEdit: (productId: number, patch: Partial<Product>) => void;
}

export function ProductEditorModal({
  isOpen,
  editingProduct,
  storeId,
  onClose,
  onSaveNew,
  onSaveEdit,
}: ProductEditorModalProps) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('5.00');
  const [stock, setStock] = useState('10');
  const [imageUrl, setImageUrl] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (editingProduct) {
      setName(editingProduct.name);
      setDescription(editingProduct.description);
      setPrice(editingProduct.price.toFixed(2));
      setStock(String(editingProduct.stock));
      setImageUrl(editingProduct.image_url);
    } else {
      setName('');
      setDescription('');
      setPrice('5.00');
      setStock('10');
      setImageUrl('');
    }
    setError('');
  }, [editingProduct, isOpen]);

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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!name.trim()) {
      setError('Please enter a product name.');
      return;
    }

    const parsedPrice = Number.parseFloat(price);
    if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
      setError('Please enter a valid price in RM greater than 0.');
      return;
    }

    const parsedStock = Number.parseInt(stock, 10);
    if (!Number.isFinite(parsedStock) || parsedStock < 0) {
      setError('Stock cannot be negative.');
      return;
    }

    const finalImage = imageUrl.trim() || KUIH_LAPIS_ARTWORK;

    if (editingProduct) {
      onSaveEdit(editingProduct.id, {
        name: name.trim(),
        description: description.trim(),
        price: Math.round(parsedPrice * 100) / 100,
        stock: parsedStock,
        image_url: finalImage,
      });
    } else {
      onSaveNew({
        store_id: storeId,
        name: name.trim(),
        description: description.trim() || 'Freshly listed campus item.',
        price: Math.round(parsedPrice * 100) / 100,
        stock: parsedStock,
        image_url: finalImage,
      });
    }

    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-label={editingProduct ? 'Edit Product' : 'Add New Product'}
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-lg w-full max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 sticky top-0 bg-white z-10">
          <h2 className="text-lg font-bold text-slate-900">
            {editingProduct ? 'Edit Product' : 'Add New Product'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
            aria-label="Close product modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="flex items-start gap-2.5 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label htmlFor="product-name" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Product Name
            </label>
            <input
              id="product-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Pandan Kaya Puff (Box of 4)"
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>

          <div>
            <label htmlFor="product-desc" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Description
            </label>
            <textarea
              id="product-desc"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Short details on portion, condition, or ingredients"
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="product-price" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Price (RM)
              </label>
              <input
                id="product-price"
                type="number"
                min="0.10"
                step="0.10"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm font-mono bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>

            <div>
              <label htmlFor="product-stock" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Initial Stock
              </label>
              <input
                id="product-stock"
                type="number"
                min="0"
                step="1"
                value={stock}
                onChange={(e) => setStock(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm font-mono bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>
          </div>

          <div className="space-y-2.5">
            <label htmlFor="product-image-url" className="block text-xs font-semibold text-slate-700">
              Product Image (Upload File OR Paste Image URL)
            </label>
            <div className="flex items-center gap-2">
              <input
                id="product-image-url"
                type="text"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="/src/assets/images/... or data:image/..."
                className="flex-1 px-3.5 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
              <label className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 rounded-lg cursor-pointer shrink-0">
                <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                Upload
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="sr-only"
                />
              </label>
            </div>

            <div className="h-32 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-center overflow-hidden">
              {imageUrl ? (
                <img
                  src={imageUrl}
                  alt="Product preview"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="text-xs text-slate-400 flex flex-col items-center gap-1">
                  <ImageIcon className="w-6 h-6" aria-hidden="true" />
                  <span>Preview appears here (default illustration used if blank)</span>
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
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
              {editingProduct ? 'Save Changes' : 'Add Product'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
