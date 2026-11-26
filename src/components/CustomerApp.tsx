import { useState, useMemo } from 'react';
import {
  Search,
  Phone,
  Star,
  Clock,
  UtensilsCrossed,
  ShoppingBag,
  MapPin,
  Info,
  Plus,
  Minus,
  ChevronRight,
  X,
  Truck,
  Store,
  ChefHat,
  CheckCircle2,
  MessageCircle,
  Sparkles,
  Flame,
  Coffee,
  Pizza,
  Sandwich,
  CupSoda,
  ShieldCheck,
  AlertCircle,
  Wallet,
  Smartphone,
  Ban,
} from 'lucide-react';
import {
  Category,
  CartItem,
  CustomerTab,
  MenuItem,
  Order,
  OrderType,
  PaymentMethod,
} from '../types';
import { CAFE_INFO } from '../data/initialData';
import { FoodImage } from './FoodImage';

interface CustomerAppProps {
  menuItems: MenuItem[];
  cart: CartItem[];
  orders: Order[];
  shopOpen: boolean;
  activeTab: CustomerTab;
  selectedOrderId: string | null;
  onTabChange: (tab: CustomerTab) => void;
  onSelectOrder: (orderId: string) => void;
  onAddToCart: (item: MenuItem) => void;
  onUpdateCartQty: (menuItemId: string, delta: number) => void;
  onPlaceOrder: (payload: {
    orderType: OrderType;
    paymentMethod: PaymentMethod;
    customerName: string;
    customerPhone: string;
    addressOrTable: string;
    cookingNote: string;
  }) => void;
}

const CATEGORY_TABS: Array<{ id: 'All' | Category; label: string }> = [
  { id: 'All', label: 'All' },
  { id: 'Pizza', label: 'Pizza' },
  { id: 'Fast Food', label: 'Fast Food' },
  { id: 'Coffee', label: 'Coffee' },
  { id: 'Tea', label: 'Tea' },
];

const QUICK_NOTES = ['Extra Spicy', 'Less Sugar', 'Extra Crispy', 'No Onion'];

function PureVegMark({ className = '' }: { className?: string }) {
  return (
    <span
      className={`inline-flex items-center justify-center w-4 h-4 rounded-[4px] border-[1.5px] border-[#16A34A] bg-white shrink-0 ${className}`}
      title="100% Pure Veg"
      aria-label="Pure Vegetarian"
    >
      <span className="w-2 h-2 rounded-full bg-[#16A34A]" />
    </span>
  );
}

function getCategoryIcon(cat: 'All' | Category) {
  switch (cat) {
    case 'Pizza':
      return <Pizza className="w-3.5 h-3.5" />;
    case 'Fast Food':
      return <Sandwich className="w-3.5 h-3.5" />;
    case 'Coffee':
      return <Coffee className="w-3.5 h-3.5" />;
    case 'Tea':
      return <CupSoda className="w-3.5 h-3.5" />;
    default:
      return <Flame className="w-3.5 h-3.5" />;
  }
}

export function CustomerApp({
  menuItems,
  cart,
  orders,
  shopOpen,
  activeTab,
  selectedOrderId,
  onTabChange,
  onSelectOrder,
  onAddToCart,
  onUpdateCartQty,
  onPlaceOrder,
}: CustomerAppProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<'All' | Category>('All');

  // Checkout Form State
  const [orderType, setOrderType] = useState<OrderType>('Home Delivery');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Cash on Delivery / Counter');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [addressOrTable, setAddressOrTable] = useState('');
  const [cookingNote, setCookingNote] = useState('');
  const [formError, setFormError] = useState('');

  // Cart derived metrics
  const cartEntries = useMemo(() => {
    return cart
      .map((entry) => {
        const item = menuItems.find((m) => m.id === entry.menuItemId);
        if (!item) return null;
        return { item, quantity: entry.quantity };
      })
      .filter((x): x is { item: MenuItem; quantity: number } => x !== null);
  }, [cart, menuItems]);

  const totalCartItems = useMemo(
    () => cartEntries.reduce((sum, entry) => sum + entry.quantity, 0),
    [cartEntries]
  );

  const itemTotal = useMemo(
    () => cartEntries.reduce((sum, entry) => sum + entry.item.price * entry.quantity, 0),
    [cartEntries]
  );

  const deliveryFee =
    orderType === 'Home Delivery' && itemTotal > 0 && itemTotal < CAFE_INFO.freeDeliveryThreshold
      ? CAFE_INFO.standardDeliveryFee
      : 0;

  const grandTotal = itemTotal + deliveryFee;

  const qtyByMenuId = useMemo(() => {
    const map: Record<string, number> = {};
    for (const c of cart) {
      map[c.menuItemId] = c.quantity;
    }
    return map;
  }, [cart]);

  // Filtered Menu
  const filteredMenu = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return menuItems.filter((item) => {
      const matchesCat = activeCategory === 'All' || item.category === activeCategory;
      const matchesQuery =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q);
      return matchesCat && matchesQuery;
    });
  }, [menuItems, activeCategory, searchQuery]);

  // Grouped Menu for "All" browsing
  const groupedMenu = useMemo(() => {
    const cats: Category[] = ['Pizza', 'Fast Food', 'Coffee', 'Tea'];
    return cats
      .map((cat) => ({
        category: cat,
        items: filteredMenu.filter((m) => m.category === cat),
      }))
      .filter((g) => g.items.length > 0);
  }, [filteredMenu]);

  // Active live orders count
  const activeOrders = useMemo(
    () => orders.filter((o) => o.status !== 'Delivered' && o.status !== 'Cancelled'),
    [orders]
  );

  const trackedOrder = useMemo(() => {
    if (orders.length === 0) return null;
    if (selectedOrderId) {
      const found = orders.find((o) => o.id === selectedOrderId);
      if (found) return found;
    }
    return activeOrders[0] ?? orders[0];
  }, [orders, selectedOrderId, activeOrders]);

  const handleCheckoutSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!shopOpen) {
      setFormError('Cafe Crazy Delight is currently closed. Please check back soon.');
      return;
    }
    if (cartEntries.length === 0) {
      setFormError('Your cart is empty. Add items from the menu first.');
      return;
    }
    const unavailableItem = cartEntries.find((e) => !e.item.inStock);
    if (unavailableItem) {
      setFormError(`"${unavailableItem.item.name}" is currently out of stock. Please remove it.`);
      return;
    }

    const cleanName = customerName.trim();
    const cleanPhone = customerPhone.replace(/\D/g, '');
    const cleanAddr = addressOrTable.trim();

    if (cleanName.length < 2) {
      setFormError('Please enter your name so we can confirm your order.');
      return;
    }
    if (cleanPhone.length < 10) {
      setFormError('Please enter a valid 10-digit mobile number.');
      return;
    }
    if (orderType === 'Home Delivery' && cleanAddr.length < 4) {
      setFormError('Please enter your delivery address or landmark in Bakal.');
      return;
    }
    if (orderType === 'Dine-In' && cleanAddr.length < 1) {
      setFormError('Please enter your Table Number (e.g., Table 3).');
      return;
    }

    onPlaceOrder({
      orderType,
      paymentMethod,
      customerName: cleanName,
      customerPhone: cleanPhone.slice(-10),
      addressOrTable:
        orderType === 'Self Pickup'
          ? cleanAddr || 'Self Pickup at Cafe Counter, Bakal'
          : orderType === 'Dine-In' && !cleanAddr.toLowerCase().includes('table')
            ? `Table ${cleanAddr}`
            : cleanAddr,
      cookingNote: cookingNote.trim(),
    });
    setCookingNote('');
  };

  const buildWhatsAppUrl = (order: Order) => {
    const itemsText = order.items
      .map((i) => `• ${i.quantity}x ${i.name} (₹${i.price * i.quantity})`)
      .join('\n');
    const msg = `Hello Cafe Crazy Delight Bakal! 🍕\nOrder ID: ${order.id}\nName: ${order.customerName}\nType: ${order.orderType}\nAddress/Table: ${order.addressOrTable}\n\nItems:\n${itemsText}\n\nGrand Total: ₹${order.grandTotal} (${order.paymentMethod})`;
    return `https://wa.me/91${CAFE_INFO.phonePrimaryRaw}?text=${encodeURIComponent(msg)}`;
  };

  const renderMenuItemCard = (item: MenuItem) => {
    const qty = qtyByMenuId[item.id] ?? 0;
    const isAvailable = item.inStock;

    return (
      <article
        key={item.id}
        className={`bg-white rounded-2xl p-3.5 border border-slate-100 shadow-[0_2px_10px_rgba(15,23,42,0.04)] flex items-start justify-between gap-3 transition-opacity ${
          !isAvailable ? 'opacity-60' : ''
        }`}
      >
        <div className="flex-1 min-w-0 pr-1">
          <div className="flex items-center gap-2 mb-1">
            <PureVegMark />
            {item.isBestseller && (
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-700 bg-amber-50 border border-amber-200/80 px-1.5 py-0.5 rounded-md">
                <Sparkles className="w-3 h-3 text-amber-500" />
                Bestseller
              </span>
            )}
          </div>

          <h4 className="font-display font-bold text-[15px] leading-snug text-slate-900">
            {item.name}
          </h4>

          <div className="flex items-center gap-2 mt-1">
            <span className="font-bold text-[15px] text-slate-950 tabular-nums">
              ₹{item.price}
            </span>
            <span className="text-slate-300" aria-hidden="true">
              ·
            </span>
            <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-amber-600 tabular-nums">
              <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
              {item.rating.toFixed(1)}
              <span className="text-slate-400 font-normal ml-0.5">({item.ratingCount})</span>
            </span>
          </div>

          <p className="text-xs text-slate-500 leading-relaxed mt-1.5 line-clamp-2">
            {item.description}
          </p>
        </div>

        {/* Right Food Photo + Zomato Floating Add/Stepper Button */}
        <div className="relative flex flex-col items-center shrink-0 pb-3">
          <div className={!isAvailable ? 'grayscale' : ''}>
            <FoodImage
              src={item.image}
              alt={item.name}
              fallbackEmoji={item.fallbackEmoji}
              fallbackGradient={item.fallbackGradient}
              className="w-[104px] h-[104px] rounded-2xl shadow-xs"
            />
          </div>

          <div className="absolute -bottom-0.5 left-1/2 -translate-x-1/2 w-[92px]">
            {!isAvailable ? (
              <div className="h-9 rounded-xl bg-slate-100 border border-slate-200 text-slate-500 text-[11px] font-bold flex items-center justify-center shadow-xs select-none">
                Unavailable
              </div>
            ) : qty === 0 ? (
              <button
                type="button"
                onClick={() => onAddToCart(item)}
                disabled={!shopOpen}
                className={`w-full h-9 rounded-xl font-extrabold text-xs tracking-wide flex items-center justify-center gap-1 shadow-sm border transition-all active:scale-95 ${
                  shopOpen
                    ? 'bg-rose-50 hover:bg-[#E23744] text-[#E23744] hover:text-white border-[#E23744]/35'
                    : 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed'
                }`}
              >
                <Plus className="w-3.5 h-3.5 stroke-[2.75]" />
                ADD
              </button>
            ) : (
              <div className="w-full h-9 rounded-xl bg-[#E23744] text-white font-bold text-xs flex items-center justify-between px-1 shadow-md">
                <button
                  type="button"
                  onClick={() => onUpdateCartQty(item.id, -1)}
                  className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-black/15 active:scale-90 transition-transform"
                  aria-label={`Decrease quantity of ${item.name}`}
                >
                  <Minus className="w-3.5 h-3.5 stroke-[2.75]" />
                </button>
                <span className="tabular-nums text-[13px] font-extrabold">{qty}</span>
                <button
                  type="button"
                  onClick={() => onUpdateCartQty(item.id, 1)}
                  className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-black/15 active:scale-90 transition-transform"
                  aria-label={`Increase quantity of ${item.name}`}
                >
                  <Plus className="w-3.5 h-3.5 stroke-[2.75]" />
                </button>
              </div>
            )}
          </div>
        </div>
      </article>
    );
  };

  return (
    <div className="min-h-[calc(100vh-44px)] bg-[#F8F9FB] text-slate-900 flex flex-col relative pb-32">
      {/* ==================== CUSTOMER TOP HEADER ==================== */}
      <header className="sticky top-[44px] z-30 bg-white/95 backdrop-blur-md border-b border-slate-100 px-4 py-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="font-display font-extrabold text-[17px] text-slate-950 tracking-tight truncate">
                {CAFE_INFO.name}
              </h1>
              <span
                className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-bold tracking-wide shrink-0 ${
                  shopOpen
                    ? 'bg-emerald-50 text-[#16A34A] border border-emerald-200'
                    : 'bg-rose-50 text-[#E23744] border border-rose-200'
                }`}
              >
                {shopOpen ? 'OPEN NOW' : 'CLOSED'}
              </span>
            </div>
            <div className="flex items-center gap-1.5 text-[11px] text-slate-500 mt-0.5 truncate">
              <span className="font-medium text-slate-700">{CAFE_INFO.hindiName}</span>
              <span aria-hidden="true">•</span>
              <span>{CAFE_INFO.location}</span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-0.5 text-emerald-700 font-bold tabular-nums">
                {CAFE_INFO.rating}
                <Star className="w-2.5 h-2.5 fill-emerald-600 text-emerald-600" />
                <span className="font-normal text-slate-400">({CAFE_INFO.ratingCountLabel})</span>
              </span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums text-slate-600 font-medium">{CAFE_INFO.etaLabel}</span>
            </div>
          </div>

          <a
            href={`tel:${CAFE_INFO.phonePrimaryTel}`}
            className="min-w-[40px] min-h-[40px] rounded-xl bg-rose-50 hover:bg-rose-100 text-[#E23744] border border-rose-100 flex items-center justify-center shrink-0 transition-colors"
            title={`Call ${CAFE_INFO.phonePrimaryRaw}`}
            aria-label={`Call Cafe Crazy Delight on ${CAFE_INFO.phonePrimaryRaw}`}
          >
            <Phone className="w-4 h-4" />
          </a>
        </div>
      </header>

      {/* ==================== SHOP CLOSED BANNER ==================== */}
      {!shopOpen && (
        <div className="mx-4 mt-3 p-3 rounded-2xl bg-rose-50 border border-rose-200 flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 text-[#E23744] shrink-0 mt-0.5" />
          <div className="text-xs">
            <p className="font-bold text-rose-900">Cafe Crazy Delight is currently closed</p>
            <p className="text-rose-700 mt-0.5">
              Admin has paused online ordering. You can still browse the menu or call{' '}
              <a href={`tel:${CAFE_INFO.phonePrimaryTel}`} className="underline font-semibold">
                {CAFE_INFO.phonePrimaryRaw}
              </a>
              .
            </p>
          </div>
        </div>
      )}

      {/* ==================== TAB 1: MENU ==================== */}
      {activeTab === 'menu' && (
        <main className="flex-1">
          {/* Promo Offer Banner Strip */}
          <section className="px-4 pt-3 pb-1">
            <div className="flex gap-2.5 overflow-x-auto no-scrollbar snap-x snap-mandatory pb-1">
              <div className="snap-start shrink-0 w-[85%] bg-gradient-to-r from-[#E23744] to-[#B91C1C] text-white rounded-2xl p-3.5 shadow-sm">
                <div className="text-[11px] font-semibold text-white/85">
                  Bakal Direct Café Express
                </div>
                <p className="text-[13px] font-bold leading-snug mt-0.5">
                  🎉 Direct Order — 0% Extra Commission! Fresh from Bakal&apos;s Favorite Cafe
                </p>
              </div>
              <div className="snap-start shrink-0 w-[85%] bg-gradient-to-r from-amber-500 to-orange-500 text-white rounded-2xl p-3.5 shadow-sm">
                <div className="text-[11px] font-semibold text-white/90">
                  Zero Delivery Charge Offer
                </div>
                <p className="text-[13px] font-bold leading-snug mt-0.5">
                  🍕 Free Home Delivery in Bakal on Orders Above ₹199
                </p>
              </div>
            </div>
          </section>

          {/* Sticky Search & Category Tabs */}
          <div className="sticky top-[101px] z-20 bg-[#F8F9FB]/95 backdrop-blur-md px-4 pt-2 pb-2.5 border-b border-slate-200/70">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search Pizza, Burger, Cold Coffee, Tea..."
                className="w-full h-11 pl-10 pr-9 rounded-2xl bg-white border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#E23744] focus:ring-2 focus:ring-[#E23744]/15 shadow-2xs"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-700 absolute right-1.5 top-1/2 -translate-y-1/2"
                  aria-label="Clear search"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pt-2.5">
              {CATEGORY_TABS.map((cat) => {
                const active = activeCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setActiveCategory(cat.id)}
                    className={`min-h-[38px] px-3.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 flex items-center gap-1.5 border transition-colors ${
                      active
                        ? 'bg-[#E23744] text-white border-[#E23744] shadow-xs'
                        : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    {getCategoryIcon(cat.id)}
                    <span>{cat.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Pure Veg Strip */}
          <div className="px-4 pt-3 pb-1 flex items-center justify-between text-xs text-slate-500">
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#16A34A]">
              <PureVegMark />
              100% Pure Veg Kitchen • Freshly Prepared
            </span>
            <span className="tabular-nums font-medium">{filteredMenu.length} dishes</span>
          </div>

          {/* Menu Items List */}
          <div className="px-4 py-2 space-y-5">
            {filteredMenu.length === 0 ? (
              <div className="bg-white rounded-2xl p-8 text-center border border-slate-100">
                <p className="font-display font-bold text-slate-800 text-base">
                  No matching dishes found
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  Try searching for Pizza, Burger, Cold Coffee, or Kulhad Tea.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setActiveCategory('All');
                  }}
                  className="mt-4 px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold"
                >
                  Show Full Menu
                </button>
              </div>
            ) : activeCategory === 'All' && !searchQuery.trim() ? (
              groupedMenu.map((group) => (
                <section key={group.category} className="space-y-2.5">
                  <div className="flex items-center justify-between pt-1">
                    <h3 className="font-display font-extrabold text-base text-slate-900 flex items-center gap-2">
                      <span>{group.category}</span>
                      <span className="text-xs font-semibold text-slate-400 tabular-nums">
                        ({group.items.length})
                      </span>
                    </h3>
                  </div>
                  <div className="space-y-3">{group.items.map(renderMenuItemCard)}</div>
                </section>
              ))
            ) : (
              <div className="space-y-3">{filteredMenu.map(renderMenuItemCard)}</div>
            )}
          </div>
        </main>
      )}

      {/* ==================== TAB 2: LIVE ORDER TRACKER ==================== */}
      {activeTab === 'track' && (
        <main className="flex-1 px-4 py-4 space-y-4">
          {orders.length === 0 ? (
            <div className="bg-white rounded-2xl p-8 text-center border border-slate-100 shadow-xs">
              <div className="w-14 h-14 rounded-2xl bg-rose-50 text-[#E23744] mx-auto flex items-center justify-center mb-3">
                <Clock className="w-7 h-7" />
              </div>
              <h2 className="font-display font-bold text-base text-slate-900">
                No Orders Placed Yet
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                Order your favorite Pizza, Burger, or Kulhad Chai to track it live right here.
              </p>
              <button
                type="button"
                onClick={() => onTabChange('menu')}
                className="mt-4 min-h-[44px] px-5 rounded-xl bg-[#E23744] text-white text-xs font-bold"
              >
                Explore Menu
              </button>
            </div>
          ) : (
            <>
              {/* Order Selector Strip if multiple orders */}
              {orders.length > 1 && (
                <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
                  {orders.slice(0, 6).map((ord) => {
                    const isSelected = trackedOrder?.id === ord.id;
                    return (
                      <button
                        key={ord.id}
                        type="button"
                        onClick={() => onSelectOrder(ord.id)}
                        className={`min-h-[38px] px-3 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 border transition-colors flex items-center gap-1.5 ${
                          isSelected
                            ? 'bg-slate-900 text-white border-slate-900'
                            : 'bg-white text-slate-700 border-slate-200'
                        }`}
                      >
                        <span className="font-mono">{ord.id}</span>
                        <span className="opacity-70">· {ord.status}</span>
                      </button>
                    );
                  })}
                </div>
              )}

              {trackedOrder && (() => {
                const isCancelled = trackedOrder.status === 'Cancelled';
                const stepIndex =
                  trackedOrder.status === 'New'
                    ? 0
                    : trackedOrder.status === 'Preparing'
                      ? 1
                      : trackedOrder.status === 'Out for Delivery'
                        ? 2
                        : trackedOrder.status === 'Delivered'
                          ? 3
                          : -1;

                const statusHeadline =
                  trackedOrder.status === 'New'
                    ? 'Order Sent to Kitchen'
                    : trackedOrder.status === 'Preparing'
                      ? 'Chef is Preparing Your Food'
                      : trackedOrder.status === 'Out for Delivery'
                        ? trackedOrder.orderType === 'Home Delivery'
                          ? 'Out for Delivery in Bakal'
                          : trackedOrder.orderType === 'Dine-In'
                            ? 'Serving Fresh to Your Table'
                            : 'Ready for Pickup at Counter'
                        : trackedOrder.status === 'Delivered'
                          ? 'Order Delivered — Enjoy!'
                          : 'Order Cancelled by Cafe';

                const statusEta =
                  trackedOrder.status === 'New'
                    ? `Est. ${trackedOrder.etaMinutes || 22} mins`
                    : trackedOrder.status === 'Preparing'
                      ? 'Arriving in ~15 mins'
                      : trackedOrder.status === 'Out for Delivery'
                        ? 'Arriving in ~6 mins'
                        : trackedOrder.status === 'Delivered'
                          ? 'Completed'
                          : 'Cancelled';

                const timelineSteps = [
                  {
                    title: 'Order Placed',
                    subtitle: 'Waiting for Cafe Crazy Delight confirmation',
                    icon: CheckCircle2,
                  },
                  {
                    title: 'Accepted & Preparing',
                    subtitle: 'Chef is freshly preparing your food in our kitchen',
                    icon: ChefHat,
                  },
                  {
                    title:
                      trackedOrder.orderType === 'Home Delivery'
                        ? 'Out for Delivery'
                        : trackedOrder.orderType === 'Dine-In'
                          ? 'Serving to Table'
                          : 'Ready for Pickup',
                    subtitle:
                      trackedOrder.orderType === 'Home Delivery'
                        ? 'Hot & fresh on the way in Bakal'
                        : 'Freshly packed & ready at Cafe Crazy Delight',
                    icon: trackedOrder.orderType === 'Home Delivery' ? Truck : Store,
                  },
                  {
                    title: 'Delivered',
                    subtitle: 'Enjoy your meal from Cafe Crazy Delight!',
                    icon: Sparkles,
                  },
                ];

                return (
                  <>
                    {/* Dynamic Status Hero Card */}
                    <section
                      className={`rounded-2xl p-4 text-white shadow-md ${
                        isCancelled
                          ? 'bg-gradient-to-br from-slate-700 to-slate-900'
                          : trackedOrder.status === 'Delivered'
                            ? 'bg-gradient-to-br from-emerald-600 to-emerald-800'
                            : 'bg-gradient-to-br from-[#E23744] to-[#B91C1C]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2 text-xs text-white/85">
                            <span className="font-mono font-bold text-white">
                              {trackedOrder.id}
                            </span>
                            <span>·</span>
                            <span>{trackedOrder.orderType}</span>
                          </div>
                          <h2 className="font-display font-extrabold text-xl leading-tight mt-1">
                            {statusHeadline}
                          </h2>
                          <p className="text-xs text-white/85 mt-1">
                            {new Date(trackedOrder.createdAt).toLocaleString('en-IN', {
                              day: '2-digit',
                              month: 'short',
                              hour: '2-digit',
                              minute: '2-digit',
                              hour12: true,
                            })}
                          </p>
                        </div>

                        <div className="bg-white/15 backdrop-blur-xs border border-white/20 rounded-xl px-2.5 py-2 text-right shrink-0">
                          <div className="flex items-center justify-end gap-1.5">
                            {!isCancelled && trackedOrder.status !== 'Delivered' && (
                              <span className="w-2 h-2 rounded-full bg-white animate-ping" />
                            )}
                            <span className="text-[11px] font-bold whitespace-nowrap tabular-nums">
                              {statusEta}
                            </span>
                          </div>
                          <div className="text-[10px] text-white/80 mt-0.5">Live Sync</div>
                        </div>
                      </div>
                    </section>

                    {/* 4-Step Visual Progress Timeline */}
                    <section className="bg-white rounded-2xl p-4 border border-slate-100 shadow-xs">
                      <div className="flex items-center justify-between mb-3">
                        <h3 className="font-display font-bold text-sm text-slate-900">
                          Live Order Status
                        </h3>
                        <span className="text-[11px] font-medium text-slate-500">
                          Updates live from Admin
                        </span>
                      </div>

                      {isCancelled ? (
                        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 flex items-center gap-3 text-rose-800">
                          <Ban className="w-5 h-5 shrink-0 text-[#E23744]" />
                          <div className="text-xs">
                            <p className="font-bold">This order was cancelled.</p>
                            <p className="mt-0.5 text-rose-700">
                              Please call {CAFE_INFO.phonePrimaryRaw} for assistance or place a fresh order.
                            </p>
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-0">
                          {timelineSteps.map((step, idx) => {
                            const completed = idx <= stepIndex;
                            const isCurrent = idx === stepIndex && trackedOrder.status !== 'Delivered';
                            const IconComp = step.icon;

                            return (
                              <div key={step.title} className="flex gap-3">
                                <div className="flex flex-col items-center">
                                  <div
                                    className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                                      completed
                                        ? 'bg-[#16A34A] text-white shadow-xs'
                                        : 'bg-slate-100 text-slate-400'
                                    } ${isCurrent ? 'ring-4 ring-emerald-100' : ''}`}
                                  >
                                    <IconComp className="w-4 h-4" />
                                  </div>
                                  {idx < timelineSteps.length - 1 && (
                                    <div
                                      className={`w-0.5 h-8 my-0.5 rounded-full ${
                                        idx < stepIndex ? 'bg-[#16A34A]' : 'bg-slate-200'
                                      }`}
                                    />
                                  )}
                                </div>
                                <div className="pb-4 pt-0.5 min-w-0">
                                  <div className="flex items-center gap-2">
                                    <p
                                      className={`text-sm font-bold leading-none ${
                                        completed ? 'text-slate-900' : 'text-slate-400'
                                      }`}
                                    >
                                      {step.title}
                                    </p>
                                    {isCurrent && (
                                      <span className="text-[10px] font-bold text-[#16A34A] bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded">
                                        LIVE
                                      </span>
                                    )}
                                  </div>
                                  <p
                                    className={`text-xs mt-1 ${
                                      completed ? 'text-slate-600' : 'text-slate-400'
                                    }`}
                                  >
                                    {step.subtitle}
                                  </p>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </section>

                    {/* Ordered Items & Bill Breakdown */}
                    <section className="bg-white rounded-2xl p-4 border border-slate-100 shadow-xs space-y-3">
                      <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                        <h3 className="font-display font-bold text-sm text-slate-900">
                          Order Summary
                        </h3>
                        <span className="text-xs font-semibold text-slate-600">
                          {trackedOrder.paymentMethod.includes('UPI') ? 'UPI (Demo)' : 'Cash / COD'}
                        </span>
                      </div>

                      <div className="text-xs text-slate-600 space-y-1 bg-slate-50 p-3 rounded-xl">
                        <p className="font-bold text-slate-900">
                          {trackedOrder.customerName} · +91 {trackedOrder.customerPhone}
                        </p>
                        <p className="flex items-start gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-[#E23744] shrink-0 mt-0.5" />
                          <span>{trackedOrder.addressOrTable}</span>
                        </p>
                        {trackedOrder.cookingNote && (
                          <p className="text-amber-800 bg-amber-50 border border-amber-200/80 px-2 py-1 rounded-lg mt-1.5">
                            Note: {trackedOrder.cookingNote}
                          </p>
                        )}
                      </div>

                      <div className="divide-y divide-slate-100">
                        {trackedOrder.items.map((item) => (
                          <div
                            key={item.menuItemId}
                            className="py-2 flex items-center justify-between gap-2 text-xs"
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <PureVegMark />
                              <span className="font-semibold text-slate-800 truncate">
                                {item.quantity}x {item.name}
                              </span>
                            </div>
                            <span className="font-bold text-slate-900 tabular-nums shrink-0">
                              ₹{item.price * item.quantity}
                            </span>
                          </div>
                        ))}
                      </div>

                      <div className="border-t border-dashed border-slate-200 pt-2.5 space-y-1 text-xs">
                        <div className="flex justify-between text-slate-500">
                          <span>Item Total</span>
                          <span className="tabular-nums">₹{trackedOrder.itemTotal}</span>
                        </div>
                        <div className="flex justify-between text-slate-500">
                          <span>Delivery Charge</span>
                          <span className="tabular-nums font-semibold text-[#16A34A]">
                            {trackedOrder.deliveryFee === 0
                              ? 'FREE'
                              : `₹${trackedOrder.deliveryFee}`}
                          </span>
                        </div>
                        <div className="flex justify-between text-slate-500">
                          <span>Platform Fee</span>
                          <span className="tabular-nums font-semibold text-[#16A34A]">₹0</span>
                        </div>
                        <div className="flex justify-between text-sm font-extrabold text-slate-950 pt-1.5 border-t border-slate-100">
                          <span>Grand Total</span>
                          <span className="tabular-nums">₹{trackedOrder.grandTotal}</span>
                        </div>
                      </div>
                    </section>

                    {/* Direct Call & WhatsApp Buttons */}
                    <div className="grid grid-cols-2 gap-2.5">
                      <a
                        href={`tel:${CAFE_INFO.phonePrimaryTel}`}
                        className="min-h-[48px] rounded-2xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center justify-center gap-2 shadow-sm transition-colors"
                      >
                        <Phone className="w-4 h-4" />
                        Call Cafe ({CAFE_INFO.phonePrimaryRaw})
                      </a>
                      <a
                        href={buildWhatsAppUrl(trackedOrder)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="min-h-[48px] rounded-2xl bg-[#16A34A] hover:bg-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-2 shadow-sm transition-colors"
                      >
                        <MessageCircle className="w-4 h-4" />
                        WhatsApp Order
                      </a>
                    </div>
                  </>
                );
              })()}
            </>
          )}
        </main>
      )}

      {/* ==================== TAB 3: CART & CHECKOUT ==================== */}
      {activeTab === 'cart' && (
        <main className="flex-1 px-4 py-4 space-y-4">
          {cartEntries.length === 0 ? (
            <div className="bg-white rounded-2xl p-8 text-center border border-slate-100 shadow-xs">
              <div className="w-14 h-14 rounded-2xl bg-rose-50 text-[#E23744] mx-auto flex items-center justify-center mb-3">
                <ShoppingBag className="w-7 h-7" />
              </div>
              <h2 className="font-display font-bold text-base text-slate-900">
                Your Cart is Empty
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                Add freshly baked Pizza, Burgers, Cold Coffee, or Kulhad Tea from our menu.
              </p>
              <button
                type="button"
                onClick={() => onTabChange('menu')}
                className="mt-4 min-h-[44px] px-5 rounded-xl bg-[#E23744] text-white text-xs font-bold"
              >
                Browse Menu
              </button>
            </div>
          ) : (
            <form onSubmit={handleCheckoutSubmit} className="space-y-4">
              {/* Free Delivery Progress Banner */}
              {orderType === 'Home Delivery' && (
                <div
                  className={`rounded-2xl p-3 text-xs font-semibold border flex items-center gap-2 ${
                    itemTotal >= CAFE_INFO.freeDeliveryThreshold
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                      : 'bg-amber-50 border-amber-200 text-amber-900'
                  }`}
                >
                  <Truck className="w-4 h-4 shrink-0" />
                  {itemTotal >= CAFE_INFO.freeDeliveryThreshold ? (
                    <span>You unlocked FREE Home Delivery in Bakal!</span>
                  ) : (
                    <span>
                      Add ₹{CAFE_INFO.freeDeliveryThreshold - itemTotal} more for FREE Home Delivery
                      in Bakal!
                    </span>
                  )}
                </div>
              )}

              {/* Cart Items List */}
              <section className="bg-white rounded-2xl p-4 border border-slate-100 shadow-xs space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="font-display font-bold text-sm text-slate-900">
                    Your Order ({totalCartItems} {totalCartItems === 1 ? 'Item' : 'Items'})
                  </h2>
                  <button
                    type="button"
                    onClick={() => onTabChange('menu')}
                    className="text-xs font-bold text-[#E23744] hover:underline"
                  >
                    + Add More
                  </button>
                </div>

                <div className="divide-y divide-slate-100">
                  {cartEntries.map(({ item, quantity }) => (
                    <div key={item.id} className="py-3 flex items-center justify-between gap-2.5">
                      <div className="flex items-start gap-2 min-w-0">
                        <PureVegMark className="mt-0.5" />
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-slate-900 leading-snug">
                            {item.name}
                          </p>
                          <p className="text-xs text-slate-500 tabular-nums mt-0.5">
                            ₹{item.price} each
                            {!item.inStock && (
                              <span className="ml-2 text-rose-600 font-bold">Out of Stock</span>
                            )}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-col items-end gap-1 shrink-0">
                        <div className="h-8 w-[84px] rounded-lg bg-rose-50 border border-[#E23744]/30 text-[#E23744] flex items-center justify-between px-1">
                          <button
                            type="button"
                            onClick={() => onUpdateCartQty(item.id, -1)}
                            className="w-6 h-6 flex items-center justify-center rounded hover:bg-[#E23744]/10"
                            aria-label={`Remove one ${item.name}`}
                          >
                            <Minus className="w-3.5 h-3.5 stroke-[2.5]" />
                          </button>
                          <span className="text-xs font-extrabold tabular-nums">{quantity}</span>
                          <button
                            type="button"
                            onClick={() => onUpdateCartQty(item.id, 1)}
                            className="w-6 h-6 flex items-center justify-center rounded hover:bg-[#E23744]/10"
                            aria-label={`Add one ${item.name}`}
                          >
                            <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                          </button>
                        </div>
                        <span className="text-xs font-bold text-slate-900 tabular-nums">
                          ₹{item.price * quantity}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Cooking Instructions */}
                <div className="pt-2 border-t border-slate-100">
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Cooking Instructions (Optional)
                  </label>
                  <input
                    type="text"
                    value={cookingNote}
                    onChange={(e) => setCookingNote(e.target.value)}
                    placeholder="e.g., Extra spicy, less sugar, extra napkins..."
                    className="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-[#E23744] focus:bg-white"
                  />
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {QUICK_NOTES.map((note) => (
                      <button
                        key={note}
                        type="button"
                        onClick={() =>
                          setCookingNote((prev) =>
                            prev.includes(note) ? prev : prev ? `${prev}, ${note}` : note
                          )
                        }
                        className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-[11px] font-medium text-slate-700 transition-colors"
                      >
                        + {note}
                      </button>
                    ))}
                  </div>
                </div>
              </section>

              {/* Order Type Selector */}
              <section className="bg-white rounded-2xl p-4 border border-slate-100 shadow-xs space-y-3">
                <h3 className="font-display font-bold text-sm text-slate-900">Order Type</h3>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'Home Delivery', label: 'Home Delivery', icon: Truck },
                      { id: 'Dine-In', label: 'Dine-In', icon: UtensilsCrossed },
                      { id: 'Self Pickup', label: 'Self Pickup', icon: Store },
                    ] as const
                  ).map((opt) => {
                    const active = orderType === opt.id;
                    const IconComp = opt.icon;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setOrderType(opt.id)}
                        className={`min-h-[48px] px-2 py-2 rounded-xl border text-[11px] font-bold flex flex-col items-center justify-center gap-1 transition-colors ${
                          active
                            ? 'bg-rose-50 border-[#E23744] text-[#E23744]'
                            : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        <IconComp className="w-4 h-4" />
                        <span className="whitespace-nowrap">{opt.label}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Quick Customer Form */}
                <div className="space-y-3 pt-1">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Your Name *
                    </label>
                    <input
                      type="text"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="e.g., Aman Patel"
                      className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-[#E23744]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Mobile Number *
                    </label>
                    <input
                      type="tel"
                      inputMode="numeric"
                      maxLength={10}
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value.replace(/\D/g, ''))}
                      placeholder="10-digit WhatsApp / Mobile No."
                      className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm tabular-nums text-slate-900 focus:outline-none focus:border-[#E23744]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      {orderType === 'Home Delivery'
                        ? 'Delivery Address in Bakal *'
                        : orderType === 'Dine-In'
                          ? 'Table Number *'
                          : 'Pickup Note (Optional)'}
                    </label>
                    <input
                      type="text"
                      value={addressOrTable}
                      onChange={(e) => setAddressOrTable(e.target.value)}
                      placeholder={
                        orderType === 'Home Delivery'
                          ? 'Ward No., Landmark, Street in Bakal...'
                          : orderType === 'Dine-In'
                            ? 'e.g., Table 2'
                            : 'e.g., Will pick up in 15 mins'
                      }
                      className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-[#E23744]"
                    />
                  </div>
                </div>
              </section>

              {/* Payment Method */}
              <section className="bg-white rounded-2xl p-4 border border-slate-100 shadow-xs space-y-2.5">
                <h3 className="font-display font-bold text-sm text-slate-900">Payment Method</h3>
                <div className="grid grid-cols-1 gap-2">
                  {(
                    [
                      {
                        id: 'Cash on Delivery / Counter',
                        title: 'Cash on Delivery / Counter',
                        sub: 'Pay easily in cash when food arrives or at counter',
                        icon: Wallet,
                      },
                      {
                        id: 'UPI (Demo)',
                        title: 'Pay via UPI (Demo)',
                        sub: 'PhonePe / Google Pay / Paytm — Instant Demo Approval',
                        icon: Smartphone,
                      },
                    ] as const
                  ).map((pm) => {
                    const active = paymentMethod === pm.id;
                    const IconComp = pm.icon;
                    return (
                      <button
                        key={pm.id}
                        type="button"
                        onClick={() => setPaymentMethod(pm.id)}
                        className={`p-3 rounded-xl border text-left flex items-center gap-3 transition-colors ${
                          active
                            ? 'bg-rose-50/70 border-[#E23744]'
                            : 'bg-slate-50 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        <div
                          className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                            active ? 'bg-[#E23744] text-white' : 'bg-white text-slate-600'
                          }`}
                        >
                          <IconComp className="w-4 h-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-bold text-slate-900">{pm.title}</div>
                          <div className="text-[11px] text-slate-500">{pm.sub}</div>
                        </div>
                        <span
                          className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 ${
                            active ? 'border-[#E23744]' : 'border-slate-300'
                          }`}
                        >
                          {active && <span className="w-2 h-2 rounded-full bg-[#E23744]" />}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Bill Summary Card */}
              <section className="bg-white rounded-2xl p-4 border border-slate-100 shadow-xs space-y-2 text-xs">
                <h3 className="font-display font-bold text-sm text-slate-900 pb-1">
                  Bill Summary
                </h3>
                <div className="flex justify-between text-slate-600">
                  <span>Item Total</span>
                  <span className="font-semibold tabular-nums text-slate-900">₹{itemTotal}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>
                    Delivery Charge{' '}
                    {orderType === 'Home Delivery' && (
                      <span className="text-[11px] text-slate-400">(Free above ₹199)</span>
                    )}
                  </span>
                  <span
                    className={`font-semibold tabular-nums ${
                      deliveryFee === 0 ? 'text-[#16A34A]' : 'text-slate-900'
                    }`}
                  >
                    {deliveryFee === 0 ? 'FREE' : `₹${deliveryFee}`}
                  </span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Platform Fee (Direct Cafe Order)</span>
                  <span className="font-semibold text-[#16A34A] tabular-nums">₹0</span>
                </div>
                <div className="flex justify-between items-center text-base font-extrabold text-slate-950 pt-2.5 mt-1 border-t border-slate-100">
                  <span>Grand Total</span>
                  <span className="tabular-nums">₹{grandTotal}</span>
                </div>
              </section>

              {formError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={!shopOpen}
                className={`w-full min-h-[54px] rounded-2xl font-display font-extrabold text-[15px] tracking-wide text-white shadow-lg flex items-center justify-center gap-2 transition-all active:scale-[0.98] ${
                  shopOpen
                    ? 'bg-[#E23744] hover:bg-[#C81E2B] shadow-[#E23744]/25'
                    : 'bg-slate-400 cursor-not-allowed'
                }`}
              >
                <span>Place Order • ₹{grandTotal}</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </form>
          )}
        </main>
      )}

      {/* ==================== TAB 4: CAFE INFO ==================== */}
      {activeTab === 'info' && (
        <main className="flex-1 px-4 py-4 space-y-4">
          <section className="bg-gradient-to-br from-slate-900 to-slate-800 text-white rounded-2xl p-5 shadow-md">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-emerald-300">
                <ShieldCheck className="w-4 h-4" />
                100% Pure Veg Cafe
              </span>
              <span
                className={`text-[11px] font-bold px-2 py-0.5 rounded-md ${
                  shopOpen ? 'bg-emerald-500/20 text-emerald-300' : 'bg-rose-500/20 text-rose-300'
                }`}
              >
                {shopOpen ? 'OPEN NOW' : 'CLOSED'}
              </span>
            </div>
            <h2 className="font-display font-extrabold text-2xl mt-2">{CAFE_INFO.name}</h2>
            <p className="text-sm text-amber-300 font-semibold mt-0.5">
              {CAFE_INFO.hindiName} • {CAFE_INFO.hindiLocation}
            </p>
            <p className="text-xs text-slate-300 mt-3 leading-relaxed">
              Bakal&apos;s favorite hangout spot for hot Cheese Burst Pizzas, Crispy Veg Burgers,
              Thick Cold Coffee &amp; authentic Kulhad Masala Tea — delivered direct with 0%
              commission.
            </p>
          </section>

          <section className="bg-white rounded-2xl p-4 border border-slate-100 shadow-xs space-y-3.5">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-rose-50 text-[#E23744] flex items-center justify-center shrink-0">
                <MapPin className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-xs font-bold text-slate-900">Cafe Location</h3>
                <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                  {CAFE_INFO.fullAddress}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 pt-3 border-t border-slate-100">
              <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                <Clock className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-xs font-bold text-slate-900">Opening Hours</h3>
                <p className="text-xs text-slate-600 mt-0.5">{CAFE_INFO.hours}</p>
                <p className="text-[11px] text-emerald-700 font-semibold mt-0.5">
                  Fast Delivery in Bakal: {CAFE_INFO.etaLabel}
                </p>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 space-y-2">
              <h3 className="text-xs font-bold text-slate-900">Direct Order &amp; Inquiry Numbers</h3>
              <div className="grid grid-cols-1 gap-2">
                <a
                  href={`tel:${CAFE_INFO.phonePrimaryTel}`}
                  className="min-h-[46px] px-3.5 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200/80 text-[#E23744] flex items-center justify-between transition-colors"
                >
                  <span className="flex items-center gap-2 text-xs font-bold tabular-nums">
                    <Phone className="w-4 h-4" />
                    {CAFE_INFO.phonePrimary}
                  </span>
                  <span className="text-[11px] font-semibold">Tap to Call</span>
                </a>
                <a
                  href={`tel:${CAFE_INFO.phoneSecondaryTel}`}
                  className="min-h-[46px] px-3.5 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-800 flex items-center justify-between transition-colors"
                >
                  <span className="flex items-center gap-2 text-xs font-bold tabular-nums">
                    <Phone className="w-4 h-4 text-slate-600" />
                    {CAFE_INFO.phoneSecondary}
                  </span>
                  <span className="text-[11px] font-semibold text-slate-500">Tap to Call</span>
                </a>
                <a
                  href={`https://wa.me/91${CAFE_INFO.phonePrimaryRaw}?text=${encodeURIComponent(
                    'Hello Cafe Crazy Delight, Bakal! I would like to place an order.'
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[46px] px-3.5 rounded-xl bg-[#16A34A] hover:bg-emerald-700 text-white flex items-center justify-center gap-2 text-xs font-bold transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                  Chat on WhatsApp ({CAFE_INFO.phonePrimaryRaw})
                </a>
              </div>
            </div>
          </section>
        </main>
      )}

      {/* ==================== ZOMATO-STYLE FLOATING CART BAR ==================== */}
      {totalCartItems > 0 && activeTab !== 'cart' && (
        <div className="fixed bottom-[70px] left-1/2 -translate-x-1/2 w-[calc(100%-24px)] max-w-[406px] z-40">
          <button
            type="button"
            onClick={() => onTabChange('cart')}
            className="w-full min-h-[52px] px-4 rounded-2xl bg-[#E23744] hover:bg-[#C81E2B] text-white shadow-xl shadow-[#E23744]/30 flex items-center justify-between transition-transform active:scale-[0.98]"
          >
            <div className="flex items-center gap-2.5 text-left">
              <span className="font-bold text-sm tabular-nums">
                {totalCartItems} {totalCartItems === 1 ? 'Item' : 'Items'} | ₹{itemTotal}
              </span>
              <span className="text-[11px] text-white/85 hidden xs:inline">
                {itemTotal >= CAFE_INFO.freeDeliveryThreshold ? 'Free Delivery' : 'Direct Price'}
              </span>
            </div>
            <span className="font-display font-extrabold text-sm flex items-center gap-0.5">
              View Cart
              <ChevronRight className="w-4 h-4" />
            </span>
          </button>
        </div>
      )}

      {/* ==================== CUSTOMER BOTTOM NAVIGATION BAR ==================== */}
      <nav
        className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[430px] z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 grid grid-cols-4 h-[62px]"
        aria-label="Customer Navigation"
      >
        {(
          [
            { id: 'menu', label: 'Menu', icon: UtensilsCrossed },
            { id: 'track', label: 'Track', icon: Clock },
            { id: 'cart', label: 'Cart', icon: ShoppingBag },
            { id: 'info', label: 'Info', icon: Info },
          ] as const
        ).map((tab) => {
          const active = activeTab === tab.id;
          const IconComp = tab.icon;
          const showTrackPulse = tab.id === 'track' && activeOrders.length > 0;
          const showCartBadge = tab.id === 'cart' && totalCartItems > 0;

          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onTabChange(tab.id)}
              className={`relative flex flex-col items-center justify-center gap-1 transition-colors ${
                active ? 'text-[#E23744]' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              {active && (
                <span className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-0.5 rounded-full bg-[#E23744]" />
              )}
              <span className="relative">
                <IconComp className="w-5 h-5" />
                {showTrackPulse && (
                  <span className="absolute -top-0.5 -right-1 flex h-2.5 w-2.5">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                    <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#16A34A]" />
                  </span>
                )}
                {showCartBadge && (
                  <span className="absolute -top-1.5 -right-2.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#E23744] text-white text-[10px] font-extrabold flex items-center justify-center tabular-nums">
                    {totalCartItems}
                  </span>
                )}
              </span>
              <span className="text-[11px] font-bold leading-none">{tab.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
