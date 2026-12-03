import { Injectable, computed, signal } from '@angular/core';
import { CartItem, Product } from './models';

const STORAGE_KEY = 'ambrosia-cart';

function createId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }

  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

@Injectable({ providedIn: 'root' })
export class CartService {
  private readonly _items = signal<CartItem[]>(this.load());
  readonly items = this._items.asReadonly();

  readonly count = computed(() => this._items().reduce((sum, item) => sum + item.qty, 0));
  readonly subtotal = computed(() =>
    this._items().reduce((sum, item) => sum + item.product.price * item.qty, 0),
  );

  add(product: Product, notes = ''): void {
    this.commit([
      ...this._items(),
      {
        id: createId(),
        product,
        qty: 1,
        notes: notes.trim().slice(0, 300),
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
        .map((item) => ({
          id: String(item.id || createId()),
          product: item.product,
          qty: Math.max(1, Number(item.qty) || 1),
          notes: String(item.notes || '').slice(0, 300),
        }));
    } catch {
      return [];
    }
  }
}
