export interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  category: string;
  image: string;
  stock: number;
  initialStock: number;
  isAccessory?: boolean;
  compatibleWith?: string[];
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface TransactionItem {
  productId: string;
  name: string;
  price: number;
  quantity: number;
}

export interface Transaction {
  id: string;
  date: string;
  items: TransactionItem[];
  total: number;
  customerName: string;
  customerEmail: string;
  customerPhone?: string;
  paymentMethod: string;
  paymentStatus: 'Aprobada' | 'Declinada' | 'Falsa' | 'Preaprobada';
  fulfillmentStatus?: 'Pendiente' | 'Empacado' | 'Enviado' | 'Entregado';
  cardBrand?: string;
  cardLast4?: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
}

export interface SavedPaymentMethod {
  id: string;
  type: 'card' | 'paypal' | 'wallet';
  nameOnCard?: string;
  last4?: string;
  brand?: string;
  email?: string;
}

export interface User {
  id: string;
  email: string;
  password?: string;
  name: string;
  role: 'cliente' | 'vendedor' | 'administrador';
  avatar: string;
  color: string;
  address?: string;
  city?: string;
  country?: string;
  paymentMethods?: SavedPaymentMethod[];
  cartItems?: CartItem[];
}

