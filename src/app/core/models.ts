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

export type CustomizationType = 'single' | 'multiple';

export interface ProductCustomizationOption {
  id: string;
  name: string;
  price: number;
  available: boolean;
  extraId?: string;
  extraActive?: boolean;
  extraSoldOut?: boolean;
}

export type ExtraKind = 'extra' | 'sauce';

export interface Extra {
  id: string;
  name: string;
  price: number;
  kind: ExtraKind;
  active: boolean;
  soldOut: boolean;
}

export interface ProductCustomizationGroup {
  id: string;
  name: string;
  type: CustomizationType;
  required: boolean;
  maxSelections: number;
  options: ProductCustomizationOption[];
}

export interface ItemCustomization {
  groupId: string;
  groupName: string;
  optionId: string;
  name: string;
  price: number;
}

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
  allergens?: string[];
  dietary?: string[];
  customizationGroups?: ProductCustomizationGroup[];
}

export interface CartItem {
  id: string;
  product: Product;
  qty: number;
  notes: string;
  customizations: ItemCustomization[];
  unitPrice: number;
}

export interface OrderItem {
  productId: string;
  name: string;
  description: string;
  price: number;
  qty: number;
  notes: string;
  customizations?: ItemCustomization[];
}

export type PaymentMethod = 'Efectivo' | 'Nequi' | 'Daviplata' | 'Transferencia' | 'Tarjeta';
export type ReceiptStatus = 'PAGADO' | 'PENDIENTE' | 'CANCELADO';

export interface CustomerOrder {
  customerName: string;
  identification: string;
  phone: string;
  address: string;
  deliveryType: 'domicilio' | 'recoger';
  notes: string;
  items: OrderItem[];
  subtotal: number;
  deliveryFee: number;
  total: number;
  paymentMethod: PaymentMethod;
}

export interface ReceiptItem {
  productId: string;
  name: string;
  description: string;
  qty: number;
  unitPrice: number;
  subtotal: number;
  notes: string;
  customizations?: ItemCustomization[];
}

export interface Receipt {
  _id: string;
  number: string;
  accessToken: string;
  orderId: string;
  issuedAt: string;
  business: {
    name: string;
    nit: string;
    address: string;
    phone: string;
    email: string;
    website: string;
  };
  customer: {
    name: string;
    identification: string;
    phone: string;
    address: string;
  };
  deliveryType: 'domicilio' | 'recoger';
  notes: string;
  items: ReceiptItem[];
  subtotal: number;
  discount: number;
  deliveryFee: number;
  additionalFees: number;
  total: number;
  payment: {
    method: string;
    status: ReceiptStatus;
    amountReceived: number;
    balanceDue: number;
  };
}

export interface ReceiptSummary {
  _id: string;
  number: string;
  accessToken: string;
  issuedAt: string;
  total: number;
  paymentStatus: ReceiptStatus;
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
