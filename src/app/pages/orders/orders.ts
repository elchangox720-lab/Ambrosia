import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ReceiptStatus } from '../../core/models';
import { OrderHistoryService } from '../../core/order-history.service';
import { CopPipe } from '../../shared/cop.pipe';

@Component({
  selector: 'app-orders',
  imports: [RouterLink, CopPipe],
  templateUrl: './orders.html',
  styleUrl: './orders.css',
})
export class OrdersPage {
  private readonly orderHistory = inject(OrderHistoryService);

  protected readonly items = this.orderHistory.items;
  protected readonly count = this.orderHistory.count;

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

  protected statusClass(status: ReceiptStatus): string {
    return status.toLowerCase();
  }

  protected clearHistory(): void {
    if (this.items().length === 0) return;
    if (!window.confirm('¿Borrar el historial de pedidos de este dispositivo?')) return;
    this.orderHistory.clear();
  }
}
