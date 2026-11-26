import { useState, useMemo } from 'react';
import {
  LayoutDashboard,
  ClipboardList,
  UtensilsCrossed,
  Users,
  IndianRupee,
  Clock,
  CheckCircle2,
  Phone,
  MapPin,
  Receipt,
  Plus,
  Pencil,
  Trash2,
  RotateCcw,
  Truck,
  Store,
  TrendingUp,
  Star,
  AlertTriangle,
  Check,
  X,
} from 'lucide-react';
import { AdminTab, Category, MenuItem, Order, OrderStatus } from '../types';
import { CAFE_INFO } from '../data/initialData';
import { FoodImage } from './FoodImage';
import { ThermalBillModal } from './ThermalBillModal';
import { DishFormModal } from './DishFormModal';

interface AdminPanelProps {
  menuItems: MenuItem[];
  orders: Order[];
  shopOpen: boolean;
  activeTab: AdminTab;
  onTabChange: (tab: AdminTab) => void;
  onToggleShopOpen: () => void;
  onUpdateOrderStatus: (orderId: string, newStatus: OrderStatus) => void;
  onToggleStock: (menuItemId: string) => void;
  onSaveDish: (data: {
    id?: string;
    name: string;
    category: Category;
    price: number;
    description: string;
    isBestseller: boolean;
  }) => void;
  onDeleteDish: (menuItemId: string) => void;
  onResetDemoData: () => void;
  onNotify: (msg: string, tone?: 'success' | 'info' | 'warning' | 'error') => void;
}

const ORDER_FILTERS: Array<'All' | OrderStatus> = [
  'All',
  'New',
  'Preparing',
  'Out for Delivery',
  'Delivered',
  'Cancelled',
];

const MENU_CATEGORIES: Array<'All' | Category> = ['All', 'Pizza', 'Fast Food', 'Coffee', 'Tea'];

function getStatusBadgeStyle(status: OrderStatus) {
  switch (status) {
    case 'New':
      return 'bg-[#E23744] text-white';
    case 'Preparing':
      return 'bg-amber-100 text-amber-900 border border-amber-300';
    case 'Out for Delivery':
      return 'bg-sky-100 text-sky-900 border border-sky-300';
    case 'Delivered':
      return 'bg-emerald-100 text-emerald-900 border border-emerald-300';
    case 'Cancelled':
      return 'bg-slate-200 text-slate-600';
  }
}

export function AdminPanel({
  menuItems,
  orders,
  shopOpen,
  activeTab,
  onTabChange,
  onToggleShopOpen,
  onUpdateOrderStatus,
  onToggleStock,
  onSaveDish,
  onDeleteDish,
  onResetDemoData,
  onNotify,
}: AdminPanelProps) {
  const [orderStatusFilter, setOrderStatusFilter] = useState<'All' | OrderStatus>('All');
  const [menuCategoryFilter, setMenuCategoryFilter] = useState<'All' | Category>('All');
  const [billOrder, setBillOrder] = useState<Order | null>(null);
  const [dishModalOpen, setDishModalOpen] = useState(false);
  const [editingDish, setEditingDish] = useState<MenuItem | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  // KPIs & Analytics
  const stats = useMemo(() => {
    const validOrders = orders.filter((o) => o.status !== 'Cancelled');
    const revenue = validOrders.reduce((sum, o) => sum + o.grandTotal, 0);
    const pendingCount = orders.filter(
      (o) => o.status === 'New' || o.status === 'Preparing' || o.status === 'Out for Delivery'
    ).length;
    const newCount = orders.filter((o) => o.status === 'New').length;
    const deliveredCount = orders.filter((o) => o.status === 'Delivered').length;

    const deliveryCount = validOrders.filter((o) => o.orderType === 'Home Delivery').length;
    const dineInCount = validOrders.filter((o) => o.orderType === 'Dine-In').length;
    const pickupCount = validOrders.filter((o) => o.orderType === 'Self Pickup').length;

    const upiRevenue = validOrders
      .filter((o) => o.paymentMethod.includes('UPI'))
      .reduce((sum, o) => sum + o.grandTotal, 0);
    const cashRevenue = revenue - upiRevenue;

    // Top Selling Item
    const itemCounts: Record<string, { name: string; qty: number }> = {};
    for (const o of validOrders) {
      for (const it of o.items) {
        if (!itemCounts[it.menuItemId]) {
          itemCounts[it.menuItemId] = { name: it.name, qty: 0 };
        }
        itemCounts[it.menuItemId].qty += it.quantity;
      }
    }
    const topItem = Object.values(itemCounts).sort((a, b) => b.qty - a.qty)[0] ?? null;

    return {
      revenue,
      totalOrders: orders.length,
      pendingCount,
      newCount,
      deliveredCount,
      deliveryCount,
      dineInCount,
      pickupCount,
      upiRevenue,
      cashRevenue,
      topItem,
    };
  }, [orders]);

  // Filtered Orders
  const filteredOrders = useMemo(() => {
    if (orderStatusFilter === 'All') return orders;
    return orders.filter((o) => o.status === orderStatusFilter);
  }, [orders, orderStatusFilter]);

  // Status Counts for Filter Chips
  const statusCounts = useMemo(() => {
    const counts: Record<'All' | OrderStatus, number> = {
      All: orders.length,
      New: 0,
      Preparing: 0,
      'Out for Delivery': 0,
      Delivered: 0,
      Cancelled: 0,
    };
    for (const o of orders) {
      counts[o.status] += 1;
    }
    return counts;
  }, [orders]);

  // Filtered Menu
  const filteredMenu = useMemo(() => {
    if (menuCategoryFilter === 'All') return menuItems;
    return menuItems.filter((m) => m.category === menuCategoryFilter);
  }, [menuItems, menuCategoryFilter]);

  // Auto-generated Customer Directory
  const customers = useMemo(() => {
    const map = new Map<
      string,
      { name: string; phone: string; orderCount: number; totalSpent: number; lastOrderAt: string }
    >();

    for (const ord of orders) {
      const key = ord.customerPhone || ord.customerName;
      const existing = map.get(key);
      const spend = ord.status === 'Cancelled' ? 0 : ord.grandTotal;
      if (existing) {
        existing.orderCount += 1;
        existing.totalSpent += spend;
        if (ord.createdAt > existing.lastOrderAt) {
          existing.lastOrderAt = ord.createdAt;
          existing.name = ord.customerName;
        }
      } else {
        map.set(key, {
          name: ord.customerName,
          phone: ord.customerPhone,
          orderCount: 1,
          totalSpent: spend,
          lastOrderAt: ord.createdAt,
        });
      }
    }

    return Array.from(map.values()).sort((a, b) => b.totalSpent - a.totalSpent);
  }, [orders]);

  return (
    <div className="min-h-[calc(100vh-44px)] bg-slate-100 text-slate-900 flex flex-col relative pb-24">
      {/* ==================== ADMIN EXECUTIVE HEADER ==================== */}
      <header className="sticky top-[44px] z-30 bg-slate-900 text-white px-4 py-3 border-b border-slate-800 shadow-md">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h1 className="font-display font-bold text-[15px] tracking-tight truncate">
              {CAFE_INFO.name} — Admin
            </h1>
            <p className="text-[11px] text-slate-400 truncate">
              {CAFE_INFO.hindiName} • {CAFE_INFO.location} Live POS
            </p>
          </div>

          {/* Master Shop Toggle Switch */}
          <button
            type="button"
            onClick={onToggleShopOpen}
            className={`min-h-[38px] pl-3 pr-2 rounded-xl border flex items-center gap-2 shrink-0 transition-colors ${
              shopOpen
                ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                : 'bg-rose-500/15 border-rose-500/40 text-rose-300'
            }`}
            aria-label="Toggle Cafe Open or Closed Status"
          >
            <span className="text-[11px] font-bold whitespace-nowrap">
              {shopOpen ? 'Cafe Open' : 'Cafe Closed'}
            </span>
            <span
              className={`w-9 h-5 rounded-full p-0.5 flex items-center transition-colors ${
                shopOpen ? 'bg-emerald-500 justify-end' : 'bg-rose-500 justify-start'
              }`}
            >
              <span className="w-4 h-4 rounded-full bg-white shadow-xs block" />
            </span>
          </button>
        </div>
      </header>

      {/* ==================== TAB 1: DASHBOARD ==================== */}
      {activeTab === 'dashboard' && (
        <main className="flex-1 px-4 py-4 space-y-4">
          {/* 2x2 KPI Stat Cards */}
          <section className="grid grid-cols-2 gap-3">
            <div className="bg-white rounded-2xl p-3.5 border border-slate-200/80 shadow-xs">
              <div className="flex items-center justify-between text-slate-500">
                <span className="text-[11px] font-semibold">Today&apos;s Revenue</span>
                <IndianRupee className="w-4 h-4 text-slate-400" />
              </div>
              <div className="font-display font-extrabold text-2xl text-slate-950 mt-1.5 tabular-nums">
                ₹{stats.revenue.toLocaleString('en-IN')}
              </div>
              <div className="text-[11px] text-emerald-700 font-medium mt-0.5">
                0% Commission Saved
              </div>
            </div>

            <div className="bg-white rounded-2xl p-3.5 border border-slate-200/80 shadow-xs">
              <div className="flex items-center justify-between text-slate-500">
                <span className="text-[11px] font-semibold">Total Orders</span>
                <ClipboardList className="w-4 h-4 text-slate-400" />
              </div>
              <div className="font-display font-extrabold text-2xl text-slate-950 mt-1.5 tabular-nums">
                {stats.totalOrders}
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">Today in Bakal</div>
            </div>

            <button
              type="button"
              onClick={() => {
                setOrderStatusFilter(stats.newCount > 0 ? 'New' : 'All');
                onTabChange('orders');
              }}
              className={`text-left rounded-2xl p-3.5 border shadow-xs transition-colors ${
                stats.pendingCount > 0
                  ? 'bg-rose-50 border-rose-200 hover:bg-rose-100/70'
                  : 'bg-white border-slate-200/80'
              }`}
            >
              <div className="flex items-center justify-between">
                <span
                  className={`text-[11px] font-bold ${
                    stats.pendingCount > 0 ? 'text-[#E23744]' : 'text-slate-500'
                  }`}
                >
                  Pending Orders
                </span>
                <Clock
                  className={`w-4 h-4 ${
                    stats.pendingCount > 0 ? 'text-[#E23744]' : 'text-slate-400'
                  }`}
                />
              </div>
              <div
                className={`font-display font-extrabold text-2xl mt-1.5 tabular-nums ${
                  stats.pendingCount > 0 ? 'text-[#E23744]' : 'text-slate-900'
                }`}
              >
                {stats.pendingCount}
              </div>
              <div className="text-[11px] font-semibold text-rose-700 mt-0.5">
                {stats.newCount > 0 ? `${stats.newCount} awaiting accept ›` : 'All caught up'}
              </div>
            </button>

            <div className="bg-emerald-50/80 rounded-2xl p-3.5 border border-emerald-200 shadow-xs">
              <div className="flex items-center justify-between text-emerald-800">
                <span className="text-[11px] font-bold">Delivered</span>
                <CheckCircle2 className="w-4 h-4 text-[#16A34A]" />
              </div>
              <div className="font-display font-extrabold text-2xl text-emerald-900 mt-1.5 tabular-nums">
                {stats.deliveredCount}
              </div>
              <div className="text-[11px] text-emerald-700 font-medium mt-0.5">
                Completed Today
              </div>
            </div>
          </section>

          {/* Quick Breakdown Card */}
          <section className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs space-y-3.5">
            <h2 className="font-display font-bold text-sm text-slate-900 flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-[#E23744]" />
              Business Breakdown
            </h2>

            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="bg-slate-50 rounded-xl p-2.5 border border-slate-100">
                <div className="text-[11px] text-slate-500 font-medium">Delivery</div>
                <div className="font-display font-extrabold text-lg text-slate-900 tabular-nums mt-0.5">
                  {stats.deliveryCount}
                </div>
              </div>
              <div className="bg-slate-50 rounded-xl p-2.5 border border-slate-100">
                <div className="text-[11px] text-slate-500 font-medium">Dine-In</div>
                <div className="font-display font-extrabold text-lg text-slate-900 tabular-nums mt-0.5">
                  {stats.dineInCount}
                </div>
              </div>
              <div className="bg-slate-50 rounded-xl p-2.5 border border-slate-100">
                <div className="text-[11px] text-slate-500 font-medium">Pickup</div>
                <div className="font-display font-extrabold text-lg text-slate-900 tabular-nums mt-0.5">
                  {stats.pickupCount}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <div className="bg-slate-50 rounded-xl p-3 border border-slate-100">
                <div className="text-[11px] text-slate-500 font-medium">Cash Revenue</div>
                <div className="font-bold text-sm text-slate-900 tabular-nums mt-0.5">
                  ₹{stats.cashRevenue.toLocaleString('en-IN')}
                </div>
              </div>
              <div className="bg-slate-50 rounded-xl p-3 border border-slate-100">
                <div className="text-[11px] text-slate-500 font-medium">UPI Revenue</div>
                <div className="font-bold text-sm text-emerald-700 tabular-nums mt-0.5">
                  ₹{stats.upiRevenue.toLocaleString('en-IN')}
                </div>
              </div>
            </div>

            {stats.topItem && (
              <div className="bg-amber-50/80 border border-amber-200/80 rounded-xl p-3 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[11px] font-bold text-amber-800 flex items-center gap-1">
                    <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                    Top Selling Dish Today
                  </div>
                  <div className="text-xs font-bold text-slate-900 truncate mt-0.5">
                    {stats.topItem.name}
                  </div>
                </div>
                <span className="text-xs font-extrabold text-amber-900 bg-white border border-amber-200 px-2.5 py-1 rounded-lg shrink-0 tabular-nums">
                  {stats.topItem.qty} sold
                </span>
              </div>
            )}
          </section>

          {/* Recent Orders Quick Jump */}
          <section className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display font-bold text-sm text-slate-900">Recent Orders</h2>
              <button
                type="button"
                onClick={() => {
                  setOrderStatusFilter('All');
                  onTabChange('orders');
                }}
                className="text-xs font-bold text-[#E23744] hover:underline"
              >
                Manage All ›
              </button>
            </div>

            <div className="divide-y divide-slate-100">
              {orders.slice(0, 4).map((ord) => (
                <button
                  key={ord.id}
                  type="button"
                  onClick={() => {
                    setOrderStatusFilter('All');
                    onTabChange('orders');
                  }}
                  className="w-full py-2.5 flex items-center justify-between gap-2 text-left hover:bg-slate-50 rounded-lg px-1 transition-colors"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-slate-900">{ord.id}</span>
                      <span
                        className={`text-[10px] font-bold px-1.5 py-0.5 rounded-md ${getStatusBadgeStyle(
                          ord.status
                        )}`}
                      >
                        {ord.status === 'New' ? 'NEW ORDER' : ord.status}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 truncate mt-0.5">
                      {ord.customerName} · {ord.items.reduce((s, i) => s + i.quantity, 0)} items
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-sm font-extrabold text-slate-900 tabular-nums">
                      ₹{ord.grandTotal}
                    </div>
                    <div className="text-[10px] text-slate-500">{ord.orderType}</div>
                  </div>
                </button>
              ))}
            </div>
          </section>
        </main>
      )}

      {/* ==================== TAB 2: LIVE ORDERS MANAGEMENT ==================== */}
      {activeTab === 'orders' && (
        <main className="flex-1 px-4 py-3.5 space-y-3.5">
          {/* Status Filter Pills */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
            {ORDER_FILTERS.map((status) => {
              const active = orderStatusFilter === status;
              const count = statusCounts[status];
              return (
                <button
                  key={status}
                  type="button"
                  onClick={() => setOrderStatusFilter(status)}
                  className={`min-h-[38px] px-3 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 border flex items-center gap-1.5 transition-colors ${
                    active
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-700 border-slate-200'
                  }`}
                >
                  <span>{status}</span>
                  <span
                    className={`px-1.5 py-0.5 rounded-md text-[10px] tabular-nums ${
                      active
                        ? 'bg-white/20 text-white'
                        : status === 'New' && count > 0
                          ? 'bg-[#E23744] text-white'
                          : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          {filteredOrders.length === 0 ? (
            <div className="bg-white rounded-2xl p-8 text-center border border-slate-200">
              <p className="font-display font-bold text-slate-800 text-sm">
                No orders in &ldquo;{orderStatusFilter}&rdquo;
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Place a live order from Customer App to see it appear here instantly!
              </p>
            </div>
          ) : (
            <div className="space-y-3.5">
              {filteredOrders.map((ord) => {
                const isNew = ord.status === 'New';
                return (
                  <article
                    key={ord.id}
                    className={`bg-white rounded-2xl p-4 border shadow-xs space-y-3 ${
                      isNew
                        ? 'border-[#E23744] ring-2 ring-[#E23744]/15'
                        : 'border-slate-200/90'
                    }`}
                  >
                    {/* Card Top Header */}
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-mono font-bold text-sm text-slate-950">
                            {ord.id}
                          </span>
                          <span
                            className={`text-[10px] font-extrabold px-2 py-0.5 rounded-md tracking-wide ${getStatusBadgeStyle(
                              ord.status
                            )}`}
                          >
                            {isNew ? 'NEW ORDER' : ord.status.toUpperCase()}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-500 mt-1 flex items-center gap-1.5 flex-wrap">
                          <span className="tabular-nums">
                            {new Date(ord.createdAt).toLocaleTimeString('en-IN', {
                              hour: '2-digit',
                              minute: '2-digit',
                              hour12: true,
                            })}
                          </span>
                          <span>·</span>
                          <span className="font-semibold text-slate-700">{ord.orderType}</span>
                          <span>·</span>
                          <span className="font-semibold text-slate-700">
                            {ord.paymentMethod.includes('UPI') ? 'UPI' : 'COD'}
                          </span>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <div className="font-display font-extrabold text-lg text-slate-950 tabular-nums">
                          ₹{ord.grandTotal}
                        </div>
                      </div>
                    </div>

                    {/* Customer Contact & Address */}
                    <div className="bg-slate-50 rounded-xl p-3 space-y-1.5 border border-slate-100">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-slate-900">{ord.customerName}</span>
                        <a
                          href={`tel:+91${ord.customerPhone}`}
                          className="inline-flex items-center gap-1 text-[11px] font-bold text-[#16A34A] bg-emerald-50 border border-emerald-200 px-2 py-1 rounded-lg tabular-nums"
                        >
                          <Phone className="w-3 h-3" />
                          {ord.customerPhone}
                        </a>
                      </div>
                      <p className="text-xs text-slate-600 flex items-start gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-[#E23744] shrink-0 mt-0.5" />
                        <span>{ord.addressOrTable}</span>
                      </p>
                      {ord.cookingNote && (
                        <div className="text-[11px] font-semibold text-amber-900 bg-amber-50 border border-amber-200 px-2.5 py-1.5 rounded-lg">
                          Cooking Note: {ord.cookingNote}
                        </div>
                      )}
                    </div>

                    {/* Ordered Items */}
                    <div className="space-y-1 border-t border-slate-100 pt-2.5">
                      {ord.items.map((item) => (
                        <div
                          key={item.menuItemId}
                          className="flex items-center justify-between text-xs gap-2"
                        >
                          <span className="text-slate-800 font-semibold">
                            <span className="font-extrabold text-[#E23744] tabular-nums mr-1">
                              {item.quantity}x
                            </span>
                            {item.name}
                          </span>
                          <span className="text-slate-700 font-bold tabular-nums shrink-0">
                            ₹{item.price * item.quantity}
                          </span>
                        </div>
                      ))}
                    </div>

                    {/* 1-Tap Workflow Buttons */}
                    <div className="pt-2 border-t border-slate-100 space-y-2">
                      {ord.status === 'New' && (
                        <div className="grid grid-cols-5 gap-2">
                          <button
                            type="button"
                            onClick={() => onUpdateOrderStatus(ord.id, 'Preparing')}
                            className="col-span-3 min-h-[44px] rounded-xl bg-[#16A34A] hover:bg-emerald-700 text-white text-xs font-extrabold flex items-center justify-center gap-1.5 shadow-sm transition-colors"
                          >
                            <Check className="w-4 h-4 stroke-[2.75]" />
                            Accept Order
                          </button>
                          <button
                            type="button"
                            onClick={() => onUpdateOrderStatus(ord.id, 'Cancelled')}
                            className="col-span-2 min-h-[44px] rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-[#E23744] text-xs font-extrabold flex items-center justify-center gap-1 transition-colors"
                          >
                            <X className="w-4 h-4 stroke-[2.5]" />
                            Reject
                          </button>
                        </div>
                      )}

                      {ord.status === 'Preparing' && (
                        <button
                          type="button"
                          onClick={() => onUpdateOrderStatus(ord.id, 'Out for Delivery')}
                          className="w-full min-h-[44px] rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-extrabold flex items-center justify-center gap-2 shadow-sm transition-colors"
                        >
                          {ord.orderType === 'Home Delivery' ? (
                            <Truck className="w-4 h-4" />
                          ) : (
                            <Store className="w-4 h-4" />
                          )}
                          🛵 Out for Delivery / Ready
                        </button>
                      )}

                      {ord.status === 'Out for Delivery' && (
                        <button
                          type="button"
                          onClick={() => onUpdateOrderStatus(ord.id, 'Delivered')}
                          className="w-full min-h-[44px] rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold flex items-center justify-center gap-1.5 shadow-sm transition-colors"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                          Mark Delivered
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => setBillOrder(ord)}
                        className="w-full min-h-[42px] rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center justify-center gap-2 transition-colors"
                      >
                        <Receipt className="w-4 h-4" />
                        🧾 View / Print Bill
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </main>
      )}

      {/* ==================== TAB 3: FULL MENU MANAGER ==================== */}
      {activeTab === 'menu' && (
        <main className="flex-1 px-4 py-4 space-y-3.5">
          {/* Add New Dish CTA */}
          <button
            type="button"
            onClick={() => {
              setEditingDish(null);
              setDishModalOpen(true);
            }}
            className="w-full min-h-[48px] rounded-2xl bg-[#E23744] hover:bg-[#C81E2B] text-white font-display font-bold text-sm flex items-center justify-center gap-2 shadow-md shadow-[#E23744]/20 transition-colors"
          >
            <Plus className="w-4 h-4 stroke-[2.75]" />
            Add New Dish
          </button>

          {/* Category Filter Pills */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
            {MENU_CATEGORIES.map((cat) => {
              const active = menuCategoryFilter === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setMenuCategoryFilter(cat)}
                  className={`min-h-[38px] px-3.5 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 border transition-colors ${
                    active
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-700 border-slate-200'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          {/* Menu Items Inventory Cards */}
          <div className="space-y-2.5">
            {filteredMenu.map((item) => {
              const awaitingDeleteConfirm = confirmDeleteId === item.id;
              return (
                <div
                  key={item.id}
                  className="bg-white rounded-2xl p-3 border border-slate-200/80 shadow-xs space-y-2.5"
                >
                  <div className="flex items-start gap-3">
                    <div className={!item.inStock ? 'grayscale opacity-60' : ''}>
                      <FoodImage
                        src={item.image}
                        alt={item.name}
                        fallbackEmoji={item.fallbackEmoji}
                        fallbackGradient={item.fallbackGradient}
                        className="w-16 h-16 rounded-xl"
                      />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
                        <span className="font-semibold text-slate-700">{item.category}</span>
                        {item.isBestseller && (
                          <>
                            <span>·</span>
                            <span className="font-bold text-amber-600">Bestseller</span>
                          </>
                        )}
                      </div>
                      <h3 className="font-display font-bold text-sm text-slate-900 leading-snug truncate">
                        {item.name}
                      </h3>
                      <div className="text-sm font-extrabold text-slate-950 tabular-nums mt-0.5">
                        ₹{item.price}
                      </div>
                    </div>
                  </div>

                  {/* Stock Switch + Edit / Delete */}
                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onToggleStock(item.id)}
                      className="min-h-[36px] flex items-center gap-2 text-xs font-bold"
                    >
                      <span
                        className={`w-9 h-5 rounded-full p-0.5 flex items-center transition-colors ${
                          item.inStock
                            ? 'bg-[#16A34A] justify-end'
                            : 'bg-slate-300 justify-start'
                        }`}
                      >
                        <span className="w-4 h-4 rounded-full bg-white shadow-xs block" />
                      </span>
                      <span className={item.inStock ? 'text-[#16A34A]' : 'text-slate-500'}>
                        {item.inStock ? 'In Stock' : 'Out of Stock'}
                      </span>
                    </button>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingDish(item);
                          setDishModalOpen(true);
                        }}
                        className="min-h-[36px] px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold flex items-center gap-1 transition-colors"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        Edit
                      </button>

                      {awaitingDeleteConfirm ? (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteDish(item.id);
                              setConfirmDeleteId(null);
                            }}
                            className="min-h-[36px] px-2.5 rounded-xl bg-[#E23744] text-white text-xs font-bold"
                          >
                            Confirm
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="min-h-[36px] px-2 rounded-xl bg-slate-100 text-slate-600 text-xs font-bold"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(item.id)}
                          className="min-h-[36px] min-w-[36px] rounded-xl bg-rose-50 hover:bg-rose-100 text-[#E23744] flex items-center justify-center transition-colors"
                          aria-label={`Delete ${item.name}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </main>
      )}

      {/* ==================== TAB 4: CUSTOMERS & CAFE SETTINGS ==================== */}
      {activeTab === 'customers' && (
        <main className="flex-1 px-4 py-4 space-y-4">
          {/* Customer Directory */}
          <section className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display font-bold text-sm text-slate-900">
                Customer Directory ({customers.length})
              </h2>
              <span className="text-[11px] text-slate-500">Auto-synced from orders</span>
            </div>

            {customers.length === 0 ? (
              <p className="text-xs text-slate-500 py-4 text-center">
                Customers will appear automatically as orders come in.
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {customers.map((cust) => (
                  <div
                    key={cust.phone || cust.name}
                    className="py-3 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-900 truncate">{cust.name}</p>
                      <a
                        href={`tel:+91${cust.phone}`}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#16A34A] hover:underline tabular-nums mt-0.5"
                      >
                        <Phone className="w-3 h-3" />
                        +91 {cust.phone}
                      </a>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-sm font-extrabold text-slate-950 tabular-nums">
                        ₹{cust.totalSpent.toLocaleString('en-IN')}
                      </div>
                      <div className="text-[11px] text-slate-500 tabular-nums">
                        {cust.orderCount} {cust.orderCount === 1 ? 'order' : 'orders'}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Cafe Profile Settings Card */}
          <section className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs space-y-3">
            <h2 className="font-display font-bold text-sm text-slate-900">Cafe Profile Details</h2>
            <div className="text-xs space-y-2 text-slate-600">
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span>Brand Name</span>
                <span className="font-bold text-slate-900">{CAFE_INFO.name}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span>Hindi Branding</span>
                <span className="font-bold text-slate-900">{CAFE_INFO.hindiName}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span>Location</span>
                <span className="font-bold text-slate-900">
                  {CAFE_INFO.location} ({CAFE_INFO.hindiLocation})
                </span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span>Primary Phone</span>
                <a
                  href={`tel:${CAFE_INFO.phonePrimaryTel}`}
                  className="font-bold text-[#E23744] tabular-nums"
                >
                  {CAFE_INFO.phonePrimary}
                </a>
              </div>
              <div className="flex justify-between py-1">
                <span>Secondary Phone</span>
                <a
                  href={`tel:${CAFE_INFO.phoneSecondaryTel}`}
                  className="font-bold text-[#E23744] tabular-nums"
                >
                  {CAFE_INFO.phoneSecondary}
                </a>
              </div>
            </div>
          </section>

          {/* Reset Demo Data Card */}
          <section className="bg-white rounded-2xl p-4 border border-rose-200 shadow-xs space-y-3">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
              <div>
                <h3 className="text-xs font-bold text-slate-900">Client Presentation Controls</h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Restore the 16 original menu items, 2 sample Bakal orders, and reset shop status
                  to Open before your next live demo.
                </p>
              </div>
            </div>

            {confirmReset ? (
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="min-h-[42px] rounded-xl bg-slate-100 text-slate-700 text-xs font-bold"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onResetDemoData();
                    setConfirmReset(false);
                  }}
                  className="min-h-[42px] rounded-xl bg-[#E23744] text-white text-xs font-bold"
                >
                  Yes, Reset Now
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="w-full min-h-[44px] rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center justify-center gap-2 transition-colors"
              >
                <RotateCcw className="w-4 h-4" />
                Reset Demo Data
              </button>
            )}
          </section>
        </main>
      )}

      {/* ==================== ADMIN BOTTOM NAVIGATION BAR ==================== */}
      <nav
        className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[430px] z-40 bg-slate-900/95 backdrop-blur-md border-t border-slate-800 grid grid-cols-4 h-[62px]"
        aria-label="Admin Navigation"
      >
        {(
          [
            { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
            { id: 'orders', label: 'Orders', icon: ClipboardList },
            { id: 'menu', label: 'Menu', icon: UtensilsCrossed },
            { id: 'customers', label: 'Customers', icon: Users },
          ] as const
        ).map((tab) => {
          const active = activeTab === tab.id;
          const IconComp = tab.icon;
          const showPendingBadge = tab.id === 'orders' && stats.pendingCount > 0;

          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onTabChange(tab.id)}
              className={`relative flex flex-col items-center justify-center gap-1 transition-colors ${
                active ? 'text-white' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {active && (
                <span className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-0.5 rounded-full bg-[#E23744]" />
              )}
              <span className="relative">
                <IconComp className="w-5 h-5" />
                {showPendingBadge && (
                  <span className="absolute -top-1.5 -right-2.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#E23744] text-white text-[10px] font-extrabold flex items-center justify-center tabular-nums">
                    {stats.pendingCount}
                  </span>
                )}
              </span>
              <span className="text-[11px] font-semibold leading-none">{tab.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Thermal Receipt / KOT Modal */}
      <ThermalBillModal
        order={billOrder}
        onClose={() => setBillOrder(null)}
        onNotify={onNotify}
      />

      {/* Add / Edit Dish Modal */}
      <DishFormModal
        open={dishModalOpen}
        editingItem={editingDish}
        onClose={() => setDishModalOpen(false)}
        onSave={onSaveDish}
      />
    </div>
  );
}
