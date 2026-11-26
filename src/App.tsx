/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  AdminTab,
  AppMode,
  CartItem,
  Category,
  CustomerTab,
  MenuItem,
  Order,
  OrderStatus,
  OrderType,
  PaymentMethod,
  ToastMessage,
} from './types';
import {
  CAFE_INFO,
  CATEGORY_IMAGES,
  INITIAL_MENU_ITEMS,
  createInitialOrders,
} from './data/initialData';
import { CustomerApp } from './components/CustomerApp';
import { AdminPanel } from './components/AdminPanel';
import { ToastContainer } from './components/ToastContainer';

const STORAGE_KEYS = {
  menu: 'ccd_bakal_menu_v1',
  orders: 'ccd_bakal_orders_v1',
  shopOpen: 'ccd_bakal_shop_open_v1',
  cart: 'ccd_bakal_cart_v1',
} as const;

function readStorage<T>(key: string, fallback: () => T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback();
    return JSON.parse(raw) as T;
  } catch {
    return fallback();
  }
}

export default function App() {
  const [mode, setMode] = useState<AppMode>('customer');
  const [customerTab, setCustomerTab] = useState<CustomerTab>('menu');
  const [adminTab, setAdminTab] = useState<AdminTab>('dashboard');

  const [menuItems, setMenuItems] = useState<MenuItem[]>(() =>
    readStorage(STORAGE_KEYS.menu, () => INITIAL_MENU_ITEMS)
  );
  const [orders, setOrders] = useState<Order[]>(() =>
    readStorage(STORAGE_KEYS.orders, () => createInitialOrders())
  );
  const [shopOpen, setShopOpen] = useState<boolean>(() =>
    readStorage(STORAGE_KEYS.shopOpen, () => true)
  );
  const [cart, setCart] = useState<CartItem[]>(() =>
    readStorage(STORAGE_KEYS.cart, () => [])
  );

  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const notify = useCallback(
    (text: string, tone: ToastMessage['tone'] = 'success') => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-2), { id, text, tone }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 2600);
    },
    []
  );

  // Sync React state -> localStorage immediately
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.menu, JSON.stringify(menuItems));
    } catch {
      // Ignore storage quota errors in restricted environments
    }
  }, [menuItems]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.orders, JSON.stringify(orders));
    } catch {
      // Ignore
    }
  }, [orders]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.shopOpen, JSON.stringify(shopOpen));
    } catch {
      // Ignore
    }
  }, [shopOpen]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.cart, JSON.stringify(cart));
    } catch {
      // Ignore
    }
  }, [cart]);

  // Listen to cross-tab localStorage updates for live multi-window demos
  useEffect(() => {
    const handleStorage = (e: StorageEvent) => {
      if (!e.newValue) return;
      try {
        if (e.key === STORAGE_KEYS.menu) setMenuItems(JSON.parse(e.newValue));
        if (e.key === STORAGE_KEYS.orders) setOrders(JSON.parse(e.newValue));
        if (e.key === STORAGE_KEYS.shopOpen) setShopOpen(JSON.parse(e.newValue));
        if (e.key === STORAGE_KEYS.cart) setCart(JSON.parse(e.newValue));
      } catch {
        // Ignore malformed external storage payloads
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const pendingOrdersCount = useMemo(
    () =>
      orders.filter(
        (o) => o.status === 'New' || o.status === 'Preparing' || o.status === 'Out for Delivery'
      ).length,
    [orders]
  );

  const handleSwitchMode = (nextMode: AppMode) => {
    setMode(nextMode);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  // Cart Actions
  const handleAddToCart = (item: MenuItem) => {
    if (!shopOpen) {
      notify('Cafe is currently closed', 'warning');
      return;
    }
    if (!item.inStock) {
      notify(`${item.name} is currently unavailable`, 'warning');
      return;
    }
    setCart((prev) => {
      const existing = prev.find((c) => c.menuItemId === item.id);
      if (existing) {
        return prev.map((c) =>
          c.menuItemId === item.id ? { ...c, quantity: c.quantity + 1 } : c
        );
      }
      return [...prev, { menuItemId: item.id, quantity: 1 }];
    });
    notify(`Added ${item.name} to Cart`, 'success');
  };

  const handleUpdateCartQty = (menuItemId: string, delta: number) => {
    setCart((prev) => {
      const next = prev
        .map((c) =>
          c.menuItemId === menuItemId ? { ...c, quantity: c.quantity + delta } : c
        )
        .filter((c) => c.quantity > 0);
      return next;
    });
  };

  // Checkout -> Create Live Order -> Sync to Admin -> Redirect to Tracker
  const handlePlaceOrder = (payload: {
    orderType: OrderType;
    paymentMethod: PaymentMethod;
    customerName: string;
    customerPhone: string;
    addressOrTable: string;
    cookingNote: string;
  }) => {
    const items = cart
      .map((entry) => {
        const m = menuItems.find((item) => item.id === entry.menuItemId);
        if (!m) return null;
        return {
          menuItemId: m.id,
          name: m.name,
          price: m.price,
          quantity: entry.quantity,
          category: m.category,
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);

    if (items.length === 0) return;

    const itemTotal = items.reduce((sum, i) => sum + i.price * i.quantity, 0);
    const deliveryFee =
      payload.orderType === 'Home Delivery' && itemTotal < CAFE_INFO.freeDeliveryThreshold
        ? CAFE_INFO.standardDeliveryFee
        : 0;
    const grandTotal = itemTotal + deliveryFee;

    // Sequential Order ID (#CCD-1043, #CCD-1044...)
    const maxNum = orders.reduce((max, ord) => {
      const match = ord.id.match(/(\d+)$/);
      const num = match ? Number(match[1]) : 1040;
      return Math.max(max, num);
    }, 1042);

    const newOrder: Order = {
      id: `#CCD-${maxNum + 1}`,
      createdAt: new Date().toISOString(),
      status: 'New',
      orderType: payload.orderType,
      paymentMethod: payload.paymentMethod,
      customerName: payload.customerName,
      customerPhone: payload.customerPhone,
      addressOrTable: payload.addressOrTable,
      cookingNote: payload.cookingNote,
      items,
      itemTotal,
      deliveryFee,
      platformFee: 0,
      grandTotal,
      etaMinutes: payload.orderType === 'Home Delivery' ? 22 : 15,
    };

    setOrders((prev) => [newOrder, ...prev]);
    setCart([]);
    setSelectedOrderId(newOrder.id);
    setCustomerTab('track');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    notify(`Order ${newOrder.id} Placed! Sent live to Kitchen.`, 'success');
  };

  // Admin Actions
  const handleToggleShopOpen = () => {
    setShopOpen((prev) => {
      const next = !prev;
      notify(
        next ? 'Cafe Crazy Delight is now OPEN for orders' : 'Cafe marked CLOSED on Customer App',
        next ? 'success' : 'warning'
      );
      return next;
    });
  };

  const handleUpdateOrderStatus = (orderId: string, newStatus: OrderStatus) => {
    setOrders((prev) =>
      prev.map((ord) => (ord.id === orderId ? { ...ord, status: newStatus } : ord))
    );

    const toastMap: Record<OrderStatus, { text: string; tone: ToastMessage['tone'] }> = {
      New: { text: `Order ${orderId} marked New`, tone: 'info' },
      Preparing: { text: `Order ${orderId} Accepted! Now Preparing`, tone: 'success' },
      'Out for Delivery': {
        text: `Order ${orderId} marked Out for Delivery / Ready`,
        tone: 'info',
      },
      Delivered: { text: `Order ${orderId} Delivered!`, tone: 'success' },
      Cancelled: { text: `Order ${orderId} Rejected / Cancelled`, tone: 'error' },
    };
    notify(toastMap[newStatus].text, toastMap[newStatus].tone);
  };

  const handleToggleStock = (menuItemId: string) => {
    setMenuItems((prev) =>
      prev.map((item) => {
        if (item.id !== menuItemId) return item;
        const nextStock = !item.inStock;
        notify(
          nextStock ? `${item.name} is back In Stock` : `${item.name} marked Out of Stock`,
          nextStock ? 'success' : 'warning'
        );
        return { ...item, inStock: nextStock };
      })
    );
  };

  const handleSaveDish = (data: {
    id?: string;
    name: string;
    category: Category;
    price: number;
    description: string;
    isBestseller: boolean;
  }) => {
    if (data.id) {
      setMenuItems((prev) =>
        prev.map((item) =>
          item.id === data.id
            ? {
                ...item,
                name: data.name,
                category: data.category,
                price: data.price,
                description: data.description,
                isBestseller: data.isBestseller,
              }
            : item
        )
      );
      notify(`Updated "${data.name}" live on Customer Menu`, 'success');
    } else {
      const catMeta = CATEGORY_IMAGES[data.category];
      const newDish: MenuItem = {
        id: `dish-${Date.now()}`,
        name: data.name,
        category: data.category,
        price: data.price,
        rating: 4.8,
        ratingCount: 12,
        description: data.description,
        image: catMeta.image,
        fallbackEmoji: catMeta.emoji,
        fallbackGradient: catMeta.gradient,
        isBestseller: data.isBestseller,
        inStock: true,
      };
      setMenuItems((prev) => [newDish, ...prev]);
      notify(`Added "${data.name}" to Live Menu!`, 'success');
    }
  };

  const handleDeleteDish = (menuItemId: string) => {
    const target = menuItems.find((m) => m.id === menuItemId);
    setMenuItems((prev) => prev.filter((m) => m.id !== menuItemId));
    setCart((prev) => prev.filter((c) => c.menuItemId !== menuItemId));
    if (target) {
      notify(`Removed "${target.name}" from Menu`, 'info');
    }
  };

  const handleResetDemoData = () => {
    const freshOrders = createInitialOrders();
    setMenuItems(INITIAL_MENU_ITEMS);
    setOrders(freshOrders);
    setShopOpen(true);
    setCart([]);
    setSelectedOrderId(freshOrders[0]?.id ?? null);
    notify('Demo data cleanly reset for next presentation!', 'success');
  };

  return (
    <div className="min-h-screen w-full bg-slate-950 bg-[radial-gradient(ellipse_at_top,_rgba(226,55,68,0.14),_transparent_55%)] flex justify-center">
      {/* Sleek Centered Mobile-First App Shell (max-w-[430px] on desktop) */}
      <div className="w-full max-w-[430px] min-h-screen bg-white shadow-2xl shadow-black/60 relative overflow-x-clip flex flex-col">
        {/* ==================== 1-TAP LIVE DEMO MODE SWITCHER ==================== */}
        <div className="sticky top-0 z-50 h-[44px] bg-slate-950 px-2.5 flex items-center justify-center border-b border-slate-800">
          <div
            className="w-full grid grid-cols-2 gap-1 bg-slate-900 p-1 rounded-xl border border-slate-800"
            role="tablist"
            aria-label="Live Demo Mode Switcher"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'customer'}
              onClick={() => handleSwitchMode('customer')}
              className={`h-[30px] rounded-lg text-[11px] font-bold whitespace-nowrap flex items-center justify-center gap-1.5 transition-all ${
                mode === 'customer'
                  ? 'bg-[#E23744] text-white shadow-sm'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <span aria-hidden="true">🍔</span>
              <span>Customer App</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={mode === 'admin'}
              onClick={() => handleSwitchMode('admin')}
              className={`h-[30px] rounded-lg text-[11px] font-bold whitespace-nowrap flex items-center justify-center gap-1.5 transition-all relative ${
                mode === 'admin'
                  ? 'bg-white text-slate-950 shadow-sm'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <span aria-hidden="true">⚙️</span>
              <span>Admin Panel</span>
              {pendingOrdersCount > 0 && (
                <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-[#E23744] text-white text-[10px] font-extrabold flex items-center justify-center tabular-nums leading-none">
                  {pendingOrdersCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* ==================== ACTIVE APP SURFACE ==================== */}
        {mode === 'customer' ? (
          <CustomerApp
            menuItems={menuItems}
            cart={cart}
            orders={orders}
            shopOpen={shopOpen}
            activeTab={customerTab}
            selectedOrderId={selectedOrderId}
            onTabChange={(tab) => {
              setCustomerTab(tab);
              window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
            }}
            onSelectOrder={setSelectedOrderId}
            onAddToCart={handleAddToCart}
            onUpdateCartQty={handleUpdateCartQty}
            onPlaceOrder={handlePlaceOrder}
          />
        ) : (
          <AdminPanel
            menuItems={menuItems}
            orders={orders}
            shopOpen={shopOpen}
            activeTab={adminTab}
            onTabChange={(tab) => {
              setAdminTab(tab);
              window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
            }}
            onToggleShopOpen={handleToggleShopOpen}
            onUpdateOrderStatus={handleUpdateOrderStatus}
            onToggleStock={handleToggleStock}
            onSaveDish={handleSaveDish}
            onDeleteDish={handleDeleteDish}
            onResetDemoData={handleResetDemoData}
            onNotify={notify}
          />
        )}

        {/* In-App Toast Notifications */}
        <ToastContainer toasts={toasts} />
      </div>
    </div>
  );
}
