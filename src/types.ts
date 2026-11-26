export type Category = 'Pizza' | 'Fast Food' | 'Coffee' | 'Tea';

export type OrderType = 'Home Delivery' | 'Dine-In' | 'Self Pickup';

export type PaymentMethod = 'Cash on Delivery / Counter' | 'UPI (Demo)';

export type OrderStatus =
  | 'New'
  | 'Preparing'
  | 'Out for Delivery'
  | 'Delivered'
  | 'Cancelled';

export interface MenuItem {
  id: string;
  name: string;
  category: Category;
  price: number;
  rating: number;
  ratingCount: number;
  description: string;
  image: string;
  fallbackEmoji: string;
  fallbackGradient: string;
  isBestseller: boolean;
  inStock: boolean;
}

export interface CartItem {
  menuItemId: string;
  quantity: number;
}

export interface OrderItem {
  menuItemId: string;
  name: string;
  price: number;
  quantity: number;
  category: Category;
}

export interface Order {
  id: string;
  createdAt: string; // ISO string
  status: OrderStatus;
  orderType: OrderType;
  paymentMethod: PaymentMethod;
  customerName: string;
  customerPhone: string;
  addressOrTable: string;
  cookingNote: string;
  items: OrderItem[];
  itemTotal: number;
  deliveryFee: number;
  platformFee: number;
  grandTotal: number;
  etaMinutes: number;
}

export interface ToastMessage {
  id: string;
  text: string;
  tone?: 'success' | 'info' | 'warning' | 'error';
}

export type AppMode = 'customer' | 'admin';
export type CustomerTab = 'menu' | 'track' | 'cart' | 'info';
export type AdminTab = 'dashboard' | 'orders' | 'menu' | 'customers';
