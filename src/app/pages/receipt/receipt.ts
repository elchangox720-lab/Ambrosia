import { Component, ElementRef, OnInit, inject, signal, viewChild } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { Receipt, ReceiptStatus } from '../../core/models';
import { ReceiptService } from '../../core/receipt.service';
import { CopPipe } from '../../shared/cop.pipe';

@Component({
  selector: 'app-receipt',
  imports: [RouterLink, CopPipe],
  templateUrl: './receipt.html',
  styleUrl: './receipt.css',
})
export class ReceiptPage implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly receipts = inject(ReceiptService);
  protected readonly auth = inject(AuthService);
  private readonly receiptSheet = viewChild<ElementRef<HTMLElement>>('receiptSheet');

  protected readonly receipt = signal<Receipt | null>(null);
  protected readonly loading = signal(true);
  protected readonly error = signal('');
  protected readonly qrCode = signal('');
  protected readonly notice = signal('');
  protected readonly whatsappUrl = signal('');
  protected readonly sharing = signal(false);
  protected readonly downloading = signal(false);

  private noticeTimer?: ReturnType<typeof setTimeout>;

  ngOnInit(): void {
    const token = this.route.snapshot.paramMap.get('token') || '';

    if (!token) {
      this.error.set('No encontramos el recibo solicitado.');
      this.loading.set(false);
      return;
    }

    const state = window.history.state as { whatsappUrl?: string } | null;
    if (state?.whatsappUrl) {
      this.whatsappUrl.set(state.whatsappUrl);
    }

    this.receipts.getByToken(token).subscribe({
      next: (receipt) => {
        this.receipt.set(receipt);
        this.loading.set(false);
        void this.renderQr(receipt);
      },
      error: () => {
        this.error.set('El recibo no existe o el enlace ya no es válido.');
        this.loading.set(false);
      },
    });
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

  protected statusLabel(status: ReceiptStatus): string {
    if (status === 'PAGADO') return 'Pagado';
    if (status === 'CANCELADO') return 'Cancelado';
    return 'Pendiente';
  }

  protected statusClass(status: ReceiptStatus): string {
    return status.toLowerCase();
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

  protected async shareReceiptOnWhatsApp(): Promise<void> {
    const sheet = this.receiptSheet()?.nativeElement;
    const receipt = this.receipt();

    if (!sheet || !receipt || this.sharing()) return;

    this.sharing.set(true);

    try {
      const { default: html2canvas } = await import('html2canvas');
      const canvas = await html2canvas(sheet, {
        scale: 2,
        useCORS: true,
        backgroundColor: '#ffffff',
        logging: false,
      });
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));

      if (!blob) {
        throw new Error('No se pudo generar la imagen del recibo');
      }

      const fileName = `recibo-${receipt.number}.png`;
      const file = new File([blob], fileName, { type: 'image/png' });
      const shareData: ShareData = {
        files: [file],
        title: `Recibo ${receipt.number}`,
        text: `Recibo ${receipt.number} - ${receipt.business.name}`,
      };

      if (typeof navigator.share === 'function' && navigator.canShare?.({ files: [file] })) {
        await navigator.share(shareData);
        return;
      }

      const downloadUrl = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = downloadUrl;
      anchor.download = fileName;
      anchor.click();
      URL.revokeObjectURL(downloadUrl);

      if (this.whatsappUrl()) {
        window.open(this.whatsappUrl(), '_blank', 'noopener');
      }

      this.showNotice('Imagen descargada. Adjúntala en WhatsApp.');
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return;
      this.showNotice('No se pudo compartir la imagen. Intenta de nuevo.');
    } finally {
      this.sharing.set(false);
    }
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
