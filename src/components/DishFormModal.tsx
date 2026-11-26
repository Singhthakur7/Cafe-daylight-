import { useState, useEffect } from 'react';
import { X, Star } from 'lucide-react';
import { Category, MenuItem } from '../types';
import { CATEGORY_IMAGES } from '../data/initialData';

interface DishFormModalProps {
  open: boolean;
  editingItem: MenuItem | null;
  onClose: () => void;
  onSave: (itemData: {
    id?: string;
    name: string;
    category: Category;
    price: number;
    description: string;
    isBestseller: boolean;
  }) => void;
}

const CATEGORIES: Category[] = ['Pizza', 'Fast Food', 'Coffee', 'Tea'];

export function DishFormModal({ open, editingItem, onClose, onSave }: DishFormModalProps) {
  const [name, setName] = useState('');
  const [category, setCategory] = useState<Category>('Pizza');
  const [price, setPrice] = useState('');
  const [description, setDescription] = useState('');
  const [isBestseller, setIsBestseller] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      if (editingItem) {
        setName(editingItem.name);
        setCategory(editingItem.category);
        setPrice(String(editingItem.price));
        setDescription(editingItem.description);
        setIsBestseller(editingItem.isBestseller);
      } else {
        setName('');
        setCategory('Pizza');
        setPrice('');
        setDescription('');
        setIsBestseller(false);
      }
      setError('');
    }
  }, [open, editingItem]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    const numericPrice = Number(price);

    if (!trimmedName) {
      setError('Please enter a dish name.');
      return;
    }
    if (!Number.isFinite(numericPrice) || numericPrice <= 0) {
      setError('Please enter a valid price in ₹.');
      return;
    }

    onSave({
      id: editingItem?.id,
      name: trimmedName,
      category,
      price: Math.round(numericPrice),
      description:
        description.trim() ||
        `Freshly prepared ${category.toLowerCase()} specialty from Cafe Crazy Delight, Bakal.`,
      isBestseller,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[430px] bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              {editingItem ? 'Edit Dish Details' : 'Add New Menu Dish'}
            </h3>
            <p className="text-xs text-slate-500">
              Updates live on Customer App instantly
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center text-slate-500 hover:bg-slate-100 transition-colors"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4 overflow-y-auto">
          {error && (
            <div className="text-xs font-medium text-rose-700 bg-rose-50 border border-rose-200 px-3 py-2 rounded-xl">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Dish Name *
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Tandoori Paneer Sandwich"
              className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-[#E23744] focus:ring-2 focus:ring-[#E23744]/15"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Category *
            </label>
            <div className="grid grid-cols-2 gap-2">
              {CATEGORIES.map((cat) => {
                const active = category === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`min-h-[42px] px-3 rounded-xl text-xs font-semibold border flex items-center justify-center gap-1.5 transition-colors ${
                      active
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    <span aria-hidden="true">{CATEGORY_IMAGES[cat].emoji}</span>
                    <span>{cat}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Price (₹) *
            </label>
            <input
              type="number"
              min="1"
              step="1"
              inputMode="numeric"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              placeholder="e.g., 149"
              className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 text-sm font-semibold tabular-nums text-slate-900 focus:outline-none focus:border-[#E23744] focus:ring-2 focus:ring-[#E23744]/15"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Short Appetizing Description
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe ingredients, taste, or portion size..."
              className="w-full p-3.5 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-[#E23744] focus:ring-2 focus:ring-[#E23744]/15 resize-none"
            />
          </div>

          <button
            type="button"
            onClick={() => setIsBestseller((prev) => !prev)}
            className={`w-full min-h-[48px] px-3.5 rounded-xl border flex items-center justify-between transition-colors ${
              isBestseller
                ? 'bg-amber-50 border-amber-300 text-amber-950'
                : 'bg-slate-50 border-slate-200 text-slate-700'
            }`}
          >
            <span className="flex items-center gap-2 text-xs font-semibold">
              <Star
                className={`w-4 h-4 ${
                  isBestseller ? 'text-amber-500 fill-amber-500' : 'text-slate-400'
                }`}
              />
              Mark as Bestseller Dish
            </span>
            <span
              className={`w-10 h-6 rounded-full p-0.5 transition-colors flex items-center ${
                isBestseller ? 'bg-amber-500 justify-end' : 'bg-slate-300 justify-start'
              }`}
            >
              <span className="w-5 h-5 rounded-full bg-white shadow-xs block" />
            </span>
          </button>

          <div className="pt-1 flex gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 min-h-[46px] rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-semibold transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex-1 min-h-[46px] rounded-xl bg-[#E23744] hover:bg-[#C81E2B] text-white text-sm font-semibold shadow-sm transition-colors"
            >
              {editingItem ? 'Save Changes' : 'Add Dish to Menu'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
