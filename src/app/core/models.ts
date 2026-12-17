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
  stockEnabled?: boolean;
  stock?: number;
  lowStockThreshold?: number;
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
export type OrderStatus = 'nuevo' | 'en_preparacion' | 'listo' | 'entregado' | 'cancelado';
export type DeliveryType = 'domicilio' | 'recoger';

export interface OrderStatusHistoryEntry {
  status: OrderStatus;
  at: string;
}

export interface DeliveryZone {
  id: string;
  name: string;
  fee: number;
  minMinutes: number;
  maxMinutes: number;
  active?: boolean;
  sortOrder?: number;
}

export interface DeliveryRange {
  open: string;
  close: string;
}

export interface DeliveryDaySchedule {
  day: number;
  ranges: DeliveryRange[];
}

export interface DeliverySettings {
  deliveryMode: 'barrio' | 'distance';
  prepMinMinutes: number;
  prepMaxMinutes: number;
  extraDelayMinutes: number;
  ordersPaused: boolean;
  pauseMessage: string;
  timezone: string;
  allowScheduledOrders: boolean;
  schedule: DeliveryDaySchedule[];
  closedDates?: string[];
  distance?: {
    baseFee: number;
    perKm: number;
    maxKm: number;
    originLat: number | null;
    originLng: number | null;
  };
}

export interface DeliveryServiceStatus {
  isOpen: boolean;
  reason: 'open' | 'closed' | 'paused' | 'holiday';
  message: string;
  localDate: string;
  localTime: string;
  nextOpening: { day: number; time: string; today: boolean; offset: number } | null;
}

export interface DeliveryConfig {
  settings: DeliverySettings;
  zones: DeliveryZone[];
  otherZone?: DeliveryZone;
  service: DeliveryServiceStatus;
  restaurant: {
    name: string;
    address: string;
    phone: string;
    whatsapp: string;
  };
}

export interface CustomerOrder {
  customerName: string;
  identification: string;
  phone: string;
  address: string;
  neighborhood?: string;
  zoneId?: string;
  references?: string;
  deliveryType: DeliveryType;
  notes: string;
  items: OrderItem[];
  subtotal: number;
  deliveryFee: number;
  total: number;
  paymentMethod: PaymentMethod;
  scheduledFor?: string;
}

export interface DeliveryOrderSummary {
  _id: string;
  receiptNumber: string;
  pickupCode: string;
  customerName: string;
  phone: string;
  deliveryType: DeliveryType;
  neighborhood: string;
  address: string;
  references: string;
  status: string;
  estimatedMin: number;
  estimatedMax: number;
  scheduledFor: string | null;
  subtotal: number;
  deliveryFee: number;
  total: number;
  createdAt: string;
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
    neighborhood?: string;
    references?: string;
  };
  deliveryType: DeliveryType;
  estimatedMin?: number;
  estimatedMax?: number;
  scheduledFor?: string | null;
  pickupCode?: string;
  qrUrl?: string;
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
  order?: {
    status: OrderStatus;
    paymentStatus: ReceiptStatus;
    statusHistory?: OrderStatusHistoryEntry[];
    whatsappStatus?: string;
    paymentUpdatedAt?: string | null;
    createdAt?: string;
    updatedAt?: string;
  };
}

export interface ReceiptSummary {
  _id: string;
  number: string;
  accessToken: string;
  issuedAt: string;
  total: number;
  paymentStatus: ReceiptStatus;
  orderStatus: OrderStatus;
}

export interface OrderPayload extends CustomerOrder {
  whatsappMessage?: string;
  clientOrderId?: string;
}

export interface Testimonial {
  name: string;
  role: string;
  rating: number;
  comment: string;
}
