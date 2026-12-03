import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { ReceiptSummary } from '../../core/models';
import { ReceiptService } from '../../core/receipt.service';
import { CopPipe } from '../../shared/cop.pipe';

@Component({
  selector: 'app-account',
  imports: [RouterLink, CopPipe],
  templateUrl: './account.html',
  styleUrl: './account.css',
})
export class Account implements OnInit {
  protected readonly auth = inject(AuthService);
  private readonly receiptService = inject(ReceiptService);

  protected readonly receipts = signal<ReceiptSummary[]>([]);
  protected readonly receiptsLoading = signal(true);
  protected readonly receiptsError = signal('');
  protected readonly initial = computed(() => {
    const name = this.auth.user()?.name?.trim();
    return (name?.charAt(0) || 'A').toUpperCase();
  });

  ngOnInit(): void {
    this.receiptService.mine().subscribe({
      next: (receipts) => {
        this.receipts.set(receipts);
        this.receiptsLoading.set(false);
      },
      error: () => {
        this.receiptsError.set('No pudimos cargar tus recibos en este momento.');
        this.receiptsLoading.set(false);
      },
    });
  }

  protected formatReceiptDate(value: string): string {
    return new Intl.DateTimeFormat('es-CO', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }).format(new Date(value));
  }

  protected statusLabel(status: ReceiptSummary['paymentStatus']): string {
    if (status === 'PAGADO') return 'Pagado';
    if (status === 'CANCELADO') return 'Cancelado';
    return 'Pendiente';
  }

  protected logout() {
    this.auth.logout('/');
  }
}
