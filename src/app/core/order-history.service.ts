import { Injectable, computed, signal } from '@angular/core';
import {
  OrderStatus,
  Receipt,
  ReceiptStatus,
  ReceiptSummary,
} from './models';

const STORAGE_KEY = 'ambrosia-order-history';
const MAX_ITEMS = 50;

@Injectable({ providedIn: 'root' })
export class OrderHistoryService {
  private readonly itemsSignal = signal<ReceiptSummary[]>(this.load());
  readonly items = this.itemsSignal.asReadonly();
  readonly count = computed(() => this.itemsSignal().length);

  rememberReceipt(receipt: Receipt): void {
    this.remember({
      _id: receipt._id,
      number: receipt.number,
      accessToken: receipt.accessToken,
      issuedAt: receipt.issuedAt,
      total: receipt.total,
      paymentStatus: receipt.payment.status,
      orderStatus: receipt.order?.status ?? 'nuevo',
    });
  }

  syncReceipt(receipt: Receipt): void {
    const index = this.itemsSignal().findIndex(
      (item) => item.accessToken === receipt.accessToken,
    );
    if (index === -1) return;

    const next = [...this.itemsSignal()];
    next[index] = {
      ...next[index],
      total: receipt.total,
      paymentStatus: receipt.payment.status,
      orderStatus: receipt.order?.status ?? next[index].orderStatus,
    };
    this.commit(next);
  }

  remember(receipt: ReceiptSummary): void {
    if (!receipt.accessToken || !receipt.number) return;

    const next = [
      receipt,
      ...this.itemsSignal().filter((item) => item.accessToken !== receipt.accessToken),
    ].slice(0, MAX_ITEMS);

    this.commit(next);
  }

  clear(): void {
    this.commit([]);
  }

  private commit(items: ReceiptSummary[]): void {
    this.itemsSignal.set(items);

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      return;
    }
  }

  private load(): ReceiptSummary[] {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];

      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];

      return parsed
        .filter(
          (item) =>
            item &&
            typeof item.accessToken === 'string' &&
            typeof item.number === 'string',
        )
        .map((item) => ({
          _id: String(item._id || item.accessToken),
          number: String(item.number),
          accessToken: String(item.accessToken),
          issuedAt: String(item.issuedAt || new Date().toISOString()),
          total: Math.max(0, Math.round(Number(item.total) || 0)),
          paymentStatus: this.normalizeStatus(item.paymentStatus),
          orderStatus: this.normalizeOrderStatus(item.orderStatus),
        }))
        .slice(0, MAX_ITEMS);
    } catch {
      return [];
    }
  }

  private normalizeStatus(value: unknown): ReceiptStatus {
    if (value === 'PAGADO' || value === 'CANCELADO') return value;
    return 'PENDIENTE';
  }

  private normalizeOrderStatus(value: unknown): OrderStatus {
    if (
      value === 'en_preparacion' ||
      value === 'listo' ||
      value === 'entregado' ||
      value === 'cancelado'
    ) {
      return value;
    }
    return 'nuevo';
  }
}
