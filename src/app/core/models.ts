export type UserRole = 'admin' | 'customer';

export interface AuthUser {
  _id: string;
  name: string;
  email: string;
  role: UserRole;
  phone?: string;
  address?: string;
}

export type Category =
  'hamburguesas' | 'perros' | 'salchipapas' | 'papas' | 'alitas' | 'combos' | 'bebidas';

export interface Product {
  id: string;
  slug?: string;
  name: string;
  category: Category;
  description: string;
  price: number;
  oldPrice?: number;
  image: string;
  emoji: string;
  featured?: boolean;
  offer?: boolean;
  promoTag?: string;
  rating: number;
}

export interface CartItem {
  id: string;
  product: Product;
  qty: number;
  notes: string;
}

export interface OrderItem {
  productId: string;
  name: string;
  price: number;
  qty: number;
  notes: string;
}

export interface CustomerOrder {
  customerName: string;
  phone: string;
  address: string;
  deliveryType: 'domicilio' | 'recoger';
  notes: string;
  items: OrderItem[];
  subtotal: number;
  deliveryFee: number;
  total: number;
}

export interface OrderPayload extends CustomerOrder {
  whatsappMessage?: string;
}

export interface Testimonial {
  name: string;
  role: string;
  rating: number;
  comment: string;
}
