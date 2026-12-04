import { Injectable, computed, signal } from '@angular/core';
import { CartItem, ItemCustomization, Product } from './models';

const STORAGE_KEY = 'ambrosia-cart';

function createId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }

  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function normalizeCustomization(value: unknown): ItemCustomization | null {
  if (!value || typeof value !== 'object') return null;

  const item = value as Partial<ItemCustomization>;
  const name = String(item.name || '').trim().slice(0, 120);

  if (!name) return null;

  return {
    groupId: String(item.groupId || '').slice(0, 80),
    groupName: String(item.groupName || '').trim().slice(0, 80),
    optionId: String(item.optionId || '').slice(0, 80),
    name,
    price: Math.max(0, Math.round(Number(item.price) || 0)),
  };
}

function normalizeCustomizations(value: unknown): ItemCustomization[] {
  if (!Array.isArray(value)) return [];
  return value
    .map(normalizeCustomization)
    .filter((item): item is ItemCustomization => Boolean(item))
    .slice(0, 30);
}

function unitPriceFor(product: Product, customizations: ItemCustomization[]): number {
  return customizations.reduce(
    (sum, customization) => sum + customization.price,
    Math.max(0, Math.round(Number(product.price) || 0)),
  );
}

@Injectable({ providedIn: 'root' })
export class CartService {
  private readonly _items = signal<CartItem[]>(this.load());
  readonly items = this._items.asReadonly();

  readonly count = computed(() => this._items().reduce((sum, item) => sum + item.qty, 0));
  readonly subtotal = computed(() =>
    this._items().reduce((sum, item) => sum + item.unitPrice * item.qty, 0),
  );

  add(product: Product, notes = '', customizations: ItemCustomization[] = []): void {
    const cleanCustomizations = normalizeCustomizations(customizations);

    this.commit([
      ...this._items(),
      {
        id: createId(),
        product,
        qty: 1,
        notes: notes.trim().slice(0, 300),
        customizations: cleanCustomizations,
        unitPrice: unitPriceFor(product, cleanCustomizations),
      },
    ]);
  }

  increase(id: string): void {
    this.commit(
      this._items().map((item) => (item.id === id ? { ...item, qty: item.qty + 1 } : item)),
    );
  }

  decrease(id: string): void {
    this.commit(
      this._items()
        .map((item) => (item.id === id ? { ...item, qty: item.qty - 1 } : item))
        .filter((item) => item.qty > 0),
    );
  }

  remove(id: string): void {
    this.commit(this._items().filter((item) => item.id !== id));
  }

  clear(): void {
    this.commit([]);
  }

  private commit(items: CartItem[]): void {
    this._items.set(items);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      return;
    }
  }

  private load(): CartItem[] {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed
        .filter((item) => item && item.product && typeof item.qty === 'number' && item.qty > 0)
        .map((item) => {
          const customizations = normalizeCustomizations(item.customizations);
          const storedUnitPrice = Number(item.unitPrice);
          const unitPrice = Number.isFinite(storedUnitPrice) && storedUnitPrice > 0
            ? Math.round(storedUnitPrice)
            : unitPriceFor(item.product, customizations);

          return {
            id: String(item.id || createId()),
            product: item.product,
            qty: Math.max(1, Number(item.qty) || 1),
            notes: String(item.notes || '').slice(0, 300),
            customizations,
            unitPrice,
          };
        });
    } catch {
      return [];
    }
  }
}
