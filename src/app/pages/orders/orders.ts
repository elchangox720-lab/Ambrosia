import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Subscription } from 'rxjs';
import { OrderStatus, ReceiptStatus } from '../../core/models';
import { OrderHistoryService } from '../../core/order-history.service';
import { ReceiptService } from '../../core/receipt.service';
import { CopPipe } from '../../shared/cop.pipe';

@Component({
  selector: 'app-orders',
  imports: [RouterLink, CopPipe],
  templateUrl: './orders.html',
  styleUrl: './orders.css',
})
export class OrdersPage implements OnInit, OnDestroy {
  private readonly orderHistory = inject(OrderHistoryService);
  private readonly receipts = inject(ReceiptService);
  private readonly subscriptions = new Subscription();

  protected readonly items = this.orderHistory.items;
  protected readonly count = this.orderHistory.count;

  ngOnInit(): void {
    for (const item of this.items().slice(0, 12)) {
      this.subscriptions.add(
        this.receipts.getByToken(item.accessToken).subscribe({
          next: (receipt) => this.orderHistory.syncReceipt(receipt),
          error: () => undefined,
        }),
      );
    }
  }

  ngOnDestroy(): void {
    this.subscriptions.unsubscribe();
  }

  protected formatDate(value: string): string {
    return new Intl.DateTimeFormat('es-CO', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(value));
  }

  protected statusLabel(status: ReceiptStatus): string {
    if (status === 'PAGADO') return 'Pagado';
    if (status === 'CANCELADO') return 'Cancelado';
    return 'Pendiente';
  }

  protected orderStatusLabel(status: OrderStatus): string {
    if (status === 'en_preparacion') return 'En preparación';
    if (status === 'listo') return 'Listo';
    if (status === 'entregado') return 'Entregado';
    if (status === 'cancelado') return 'Cancelado';
    return 'Nuevo';
  }

  protected clearHistory(): void {
    if (this.items().length === 0) return;
    if (!window.confirm('¿Borrar el historial de pedidos de este dispositivo?')) return;
    this.orderHistory.clear();
  }
}
