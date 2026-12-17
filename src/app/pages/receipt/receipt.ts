import { Component, ElementRef, OnDestroy, OnInit, inject, signal, viewChild } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { customizationSummary } from '../../core/customization';
import { ItemCustomization, OrderStatus, Receipt, ReceiptStatus } from '../../core/models';
import { OrderHistoryService } from '../../core/order-history.service';
import { ReceiptService } from '../../core/receipt.service';
import { CopPipe } from '../../shared/cop.pipe';

@Component({
  selector: 'app-receipt',
  imports: [RouterLink, CopPipe],
  templateUrl: './receipt.html',
  styleUrl: './receipt.css',
})
export class ReceiptPage implements OnInit, OnDestroy {
  private readonly route = inject(ActivatedRoute);
  private readonly receipts = inject(ReceiptService);
  private readonly orderHistory = inject(OrderHistoryService);
  private readonly receiptSheet = viewChild<ElementRef<HTMLElement>>('receiptSheet');

  protected readonly receipt = signal<Receipt | null>(null);
  protected readonly loading = signal(true);
  protected readonly error = signal('');
  protected readonly qrCode = signal('');
  protected readonly notice = signal('');
  protected readonly whatsappUrl = signal('');
  protected readonly downloading = signal(false);
  protected readonly orderSteps: ReadonlyArray<{ status: OrderStatus; label: string }> = [
    { status: 'nuevo', label: 'Pedido recibido' },
    { status: 'en_preparacion', label: 'En preparación' },
    { status: 'listo', label: 'Listo' },
    { status: 'entregado', label: 'Entregado' },
  ];

  private noticeTimer?: ReturnType<typeof setTimeout>;
  private pollTimer?: ReturnType<typeof setInterval>;
  private token = '';
  private readonly visibilityHandler = (): void => {
    if (document.visibilityState === 'visible' && this.receipt()) {
      this.refresh(true);
    }
  };

  ngOnInit(): void {
    const token = this.route.snapshot.paramMap.get('token') || '';

    if (!token) {
      this.error.set('No encontramos el recibo solicitado.');
      this.loading.set(false);
      return;
    }

    this.token = token;

    const state = window.history.state as { whatsappUrl?: string } | null;
    if (state?.whatsappUrl) {
      this.whatsappUrl.set(state.whatsappUrl);
    }

    this.receipts.getByToken(token).subscribe({
      next: (receipt) => {
        this.applyReceipt(receipt);
        this.loading.set(false);
        void this.renderQr(receipt);
        this.startPolling(receipt);
      },
      error: () => {
        this.error.set('El recibo no existe o el enlace ya no es válido.');
        this.loading.set(false);
      },
    });
  }

  ngOnDestroy(): void {
    this.stopPolling();
    if (this.noticeTimer) clearTimeout(this.noticeTimer);
  }

  protected get shareUrl(): string {
    const receipt = this.receipt();
    if (!receipt || typeof window === 'undefined') return '';
    return `${window.location.origin}/recibo/${receipt.accessToken}`;
  }

  protected formatDate(value: string): string {
    return new Intl.DateTimeFormat('es-CO', {
      dateStyle: 'long',
      timeStyle: 'short',
    }).format(new Date(value));
  }

  protected formatShortDate(value: string): string {
    return new Intl.DateTimeFormat('es-CO', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }).format(new Date(value));
  }

  protected formatScheduled(value: string): string {
    return new Intl.DateTimeFormat('es-CO', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(value));
  }

  protected summary(customizations?: ItemCustomization[]): string {
    return customizationSummary(customizations);
  }

  protected statusLabel(status: ReceiptStatus): string {
    if (status === 'PAGADO') return 'Pagado';
    if (status === 'CANCELADO') return 'Cancelado';
    return 'Pendiente';
  }

  protected statusClass(status: ReceiptStatus): string {
    return status.toLowerCase();
  }

  protected orderStatus(receipt: Receipt): OrderStatus {
    return receipt.order?.status ?? 'nuevo';
  }

  protected orderStatusLabel(status: OrderStatus): string {
    if (status === 'en_preparacion') return 'En preparación';
    if (status === 'listo') return 'Listo para entrega';
    if (status === 'entregado') return 'Entregado';
    if (status === 'cancelado') return 'Pedido cancelado';
    return 'Pedido recibido';
  }

  protected isTerminal(status: OrderStatus): boolean {
    return status === 'entregado' || status === 'cancelado';
  }

  protected stepReached(receipt: Receipt, status: OrderStatus): boolean {
    const history = receipt.order?.statusHistory ?? [];
    if (history.some((entry) => entry.status === status)) return true;

    const currentIndex = this.orderSteps.findIndex(
      (step) => step.status === this.orderStatus(receipt),
    );
    const targetIndex = this.orderSteps.findIndex((step) => step.status === status);
    return currentIndex >= 0 && targetIndex <= currentIndex;
  }

  protected stepAt(receipt: Receipt, status: OrderStatus): string {
    const entry = receipt.order?.statusHistory?.find((item) => item.status === status);
    return entry ? this.formatTrackingDate(entry.at) : '';
  }

  protected print(): void {
    window.print();
  }

  protected async share(): Promise<void> {
    const receipt = this.receipt();
    if (!receipt) return;

    const shareData = {
      title: `Recibo ${receipt.number} - ${receipt.business.name}`,
      text: `Comprobante de compra ${receipt.number} por ${this.formatMoney(receipt.total)}.`,
      url: this.shareUrl,
    };

    if (typeof navigator.share === 'function') {
      try {
        await navigator.share(shareData);
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') return;
      }
    }

    const copied = await this.copyToClipboard(this.shareUrl);

    this.showNotice(
      copied
        ? 'Enlace del recibo copiado al portapapeles.'
        : 'Copia este enlace para compartir tu recibo.',
    );
  }

  protected async downloadPdf(): Promise<void> {
    const sheet = this.receiptSheet()?.nativeElement;
    const receipt = this.receipt();

    if (!sheet || !receipt || this.downloading()) return;

    this.downloading.set(true);

    try {
      const [{ default: html2canvas }, { jsPDF }] = await Promise.all([
        import('html2canvas'),
        import('jspdf'),
      ]);
      const canvas = await html2canvas(sheet, {
        scale: 2,
        useCORS: true,
        backgroundColor: '#ffffff',
        logging: false,
      });
      const image = canvas.toDataURL('image/jpeg', 0.97);
      const pdf = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait' });
      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      const imageHeight = (canvas.height * pageWidth) / canvas.width;
      let heightLeft = imageHeight;
      let position = 0;

      pdf.addImage(image, 'JPEG', 0, position, pageWidth, imageHeight);
      heightLeft -= pageHeight;

      while (heightLeft > 0) {
        position = heightLeft - imageHeight;
        pdf.addPage();
        pdf.addImage(image, 'JPEG', 0, position, pageWidth, imageHeight);
        heightLeft -= pageHeight;
      }

      pdf.save(`recibo-${receipt.number}.pdf`);
      this.showNotice('PDF descargado correctamente.');
    } catch {
      this.showNotice('No se pudo generar el PDF. Usa Imprimir y elige Guardar como PDF.');
    } finally {
      this.downloading.set(false);
    }
  }

  private applyReceipt(receipt: Receipt): void {
    this.orderHistory.rememberReceipt(receipt);
    this.receipt.set(receipt);
  }

  private refresh(silent: boolean): void {
    if (!this.token) return;

    this.receipts.getByToken(this.token).subscribe({
      next: (receipt) => {
        this.applyReceipt(receipt);
        if (this.isTerminal(this.orderStatus(receipt))) {
          this.stopPolling();
        }
      },
      error: () => {
        if (!silent) {
          this.showNotice('No pudimos actualizar el estado. Intenta de nuevo.');
        }
      },
    });
  }

  private startPolling(receipt: Receipt): void {
    this.stopPolling();
    if (this.isTerminal(this.orderStatus(receipt))) return;

    document.addEventListener('visibilitychange', this.visibilityHandler);
    this.pollTimer = setInterval(() => {
      if (document.visibilityState === 'visible') this.refresh(true);
    }, 15000);
  }

  private stopPolling(): void {
    if (this.pollTimer) {
      clearInterval(this.pollTimer);
      this.pollTimer = undefined;
    }
    document.removeEventListener('visibilitychange', this.visibilityHandler);
  }

  private formatTrackingDate(value: string): string {
    return new Intl.DateTimeFormat('es-CO', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(value));
  }

  private async renderQr(receipt: Receipt): Promise<void> {
    try {
      const { toDataURL } = await import('qrcode');
      const url = `${window.location.origin}/recibo/${receipt.accessToken}`;
      const dataUrl = await toDataURL(url, {
        width: 240,
        margin: 1,
        color: { dark: '#111111', light: '#ffffff' },
      });
      this.qrCode.set(dataUrl);
    } catch {
      this.qrCode.set('');
    }
  }

  private formatMoney(value: number): string {
    return new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
      maximumFractionDigits: 0,
    }).format(value);
  }

  private async copyToClipboard(value: string): Promise<boolean> {
    try {
      await navigator.clipboard.writeText(value);
      return true;
    } catch {
      const input = document.createElement('textarea');
      input.value = value;
      input.style.position = 'fixed';
      input.style.opacity = '0';
      document.body.appendChild(input);
      input.select();
      const copied = document.execCommand('copy');
      document.body.removeChild(input);
      return copied;
    }
  }

  private showNotice(message: string): void {
    this.notice.set(message);
    if (this.noticeTimer) clearTimeout(this.noticeTimer);
    this.noticeTimer = setTimeout(() => this.notice.set(''), 4000);
  }
}
