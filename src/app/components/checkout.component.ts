import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthService } from '../core/auth.service';
import { CartService } from '../core/cart.service';
import { getApiError } from '../core/error.util';
import { CustomerOrder, PaymentMethod } from '../core/models';
import { OrderService } from '../core/order.service';
import { RESTAURANT } from '../core/restaurant';
import { ToastService } from '../core/toast.service';
import { UiService } from '../core/ui.service';
import { buildWhatsAppLink, buildWhatsAppMessage } from '../core/whatsapp';
import { CopPipe } from '../shared/cop.pipe';

@Component({
  selector: 'app-checkout',
  imports: [FormsModule, CopPipe],
  template: `
    @if (ui.checkoutOpen()) {
      <div class="modal-overlay" (click)="close()"></div>
      <div class="checkout-modal" role="dialog" aria-label="Finalizar pedido">
        <header class="modal-head">
          <div>
            <span class="eyebrow">Paso final</span>
            <h2>Finalizar pedido</h2>
          </div>
          <button class="icon-btn" type="button" (click)="close()" aria-label="Cerrar">✕</button>
        </header>

        <div class="checkout-grid">
          <form class="checkout-form" (ngSubmit)="submit()">
            <label class="field">
              <span>Nombre completo *</span>
              <input
                name="name"
                [(ngModel)]="form.name"
                placeholder="Tu nombre"
                autocomplete="name"
              />
            </label>

            <label class="field">
              <span>Teléfono / WhatsApp</span>
              <input
                name="phone"
                [(ngModel)]="form.phone"
                placeholder="300 000 0000"
                autocomplete="tel"
              />
            </label>

            <label class="field">
              <span>Documento o NIT para el recibo</span>
              <input
                name="identification"
                [(ngModel)]="form.identification"
                placeholder="Opcional"
                autocomplete="off"
              />
            </label>

            <div class="field">
              <span>Tipo de entrega</span>
              <div class="segmented">
                <button
                  type="button"
                  [class.active]="form.deliveryType === 'domicilio'"
                  (click)="form.deliveryType = 'domicilio'"
                >
                  🛵 Domicilio
                </button>
                <button
                  type="button"
                  [class.active]="form.deliveryType === 'recoger'"
                  (click)="form.deliveryType = 'recoger'"
                >
                  🏠 Recoger
                </button>
              </div>
            </div>

            @if (form.deliveryType === 'domicilio') {
              <label class="field">
                <span>Dirección *</span>
                <input
                  name="address"
                  [(ngModel)]="form.address"
                  placeholder="Calle, número, barrio"
                  autocomplete="street-address"
                />
              </label>
            }

            <label class="field">
              <span>Forma de pago</span>
              <select name="paymentMethod" [(ngModel)]="form.paymentMethod">
                <option value="Efectivo">Efectivo</option>
                <option value="Nequi">Nequi</option>
                <option value="Daviplata">Daviplata</option>
                <option value="Transferencia">Transferencia bancaria</option>
                <option value="Tarjeta">Tarjeta</option>
              </select>
            </label>

            <label class="field">
              <span>Observaciones generales del pedido</span>
              <textarea
                name="notes"
                [(ngModel)]="form.notes"
                rows="3"
                placeholder="Indicaciones para toda la orden..."
              ></textarea>
            </label>
            <p class="form-hint">
              Para indicaciones de un producto específico, agrégalas al personalizar cada producto.
            </p>

            @if (error()) {
              <p class="form-error">{{ error() }}</p>
            }

            <button class="btn btn-primary btn-block" type="submit" [disabled]="sending()">
              @if (sending()) {
                Enviando pedido...
              } @else {
                Enviar pedido por WhatsApp
              }
            </button>
            <p class="form-hint">
              Guardaremos tu pedido y generaremos tu recibo digital. Si el envío automático no está
              disponible, te mostraremos un botón para enviarlo por WhatsApp.
            </p>
          </form>

          <aside class="checkout-summary">
            <h3>Resumen del pedido</h3>
            <ul>
              @for (item of cart.items(); track item.id) {
                <li>
                  <span>
                    {{ item.qty }}× {{ item.product.name }}
                    @for (customization of item.customizations; track $index) {
                      <small class="item-note">
                        {{ customization.groupName }}: {{ customization.name }}
                        @if (customization.price > 0) {
                          (+ {{ customization.price | cop }})
                        }
                      </small>
                    }
                    @if (item.notes) {
                      <small class="item-note">{{ item.notes }}</small>
                    }
                  </span>
                  <strong>{{ item.unitPrice * item.qty | cop }}</strong>
                </li>
              }
            </ul>
            <div class="row">
              <span>Subtotal</span><strong>{{ cart.subtotal() | cop }}</strong>
            </div>
            <div class="row">
              <span>Domicilio</span><strong>{{ deliveryFee | cop }}</strong>
            </div>
            <div class="row total">
              <span>Total</span><strong>{{ total | cop }}</strong>
            </div>
          </aside>
        </div>
      </div>
    }
  `,
})
export class CheckoutComponent {
  readonly ui = inject(UiService);
  readonly cart = inject(CartService);
  private readonly auth = inject(AuthService);
  private readonly orders = inject(OrderService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);

  readonly error = signal('');
  readonly sending = signal(false);

  form = {
    name: this.auth.user()?.name || '',
    identification: '',
    phone: this.auth.user()?.phone || '',
    address: this.auth.user()?.address || '',
    deliveryType: 'domicilio' as 'domicilio' | 'recoger',
    paymentMethod: 'Efectivo' as PaymentMethod,
    notes: '',
  };

  get deliveryFee(): number {
    return this.form.deliveryType === 'domicilio' ? RESTAURANT.deliveryFee : 0;
  }

  get total(): number {
    return this.cart.subtotal() + this.deliveryFee;
  }

  close(): void {
    this.ui.closeCheckout();
  }

  submit(): void {
    if (this.sending()) return;

    this.error.set('');

    if (!this.form.name.trim()) {
      this.error.set('Escribe tu nombre para continuar.');
      return;
    }
    if (this.cart.items().length === 0) {
      this.error.set('Tu carrito está vacío.');
      return;
    }
    if (this.form.deliveryType === 'domicilio' && !this.form.address.trim()) {
      this.error.set('Escribe tu dirección para el domicilio.');
      return;
    }

    const order: CustomerOrder = {
      customerName: this.form.name.trim(),
      identification: this.form.identification.trim(),
      phone: this.form.phone.trim(),
      address: this.form.address.trim(),
      deliveryType: this.form.deliveryType,
      notes: this.form.notes.trim(),
      items: this.cart.items().map((item) => ({
        productId: item.product.id,
        name: item.product.name,
        description: item.product.description,
        price: item.unitPrice,
        qty: item.qty,
        notes: item.notes,
        customizations: item.customizations,
      })),
      subtotal: this.cart.subtotal(),
      deliveryFee: this.deliveryFee,
      total: this.total,
      paymentMethod: this.form.paymentMethod,
    };

    this.sending.set(true);

    this.orders
      .create(order)
      .pipe(finalize(() => this.sending.set(false)))
      .subscribe({
        next: (response) => {
          const receiptToken = response.receipt?.accessToken;

          if (!response.whatsappSent && !receiptToken) {
            this.error.set('No se pudo guardar el pedido. Intenta de nuevo.');
            return;
          }

          this.cart.clear();
          this.ui.closeCheckout();

          if (!response.whatsappSent) {
            const message =
              response.whatsappMessage || buildWhatsAppMessage(order, RESTAURANT.name);
            const link = buildWhatsAppLink(RESTAURANT.whatsappNumber, message);

            if (receiptToken) {
              this.toast.show('Pedido guardado. Abre WhatsApp para enviarlo.', 'info');
              this.router.navigate(['/recibo', receiptToken], {
                state: { whatsappUrl: link },
              });
              return;
            }

            this.toast.show('Pedido guardado. Abre WhatsApp para enviarlo.', 'info');
            const win = window.open(link, '_blank', 'noopener');
            if (!win) window.location.href = link;
            return;
          }

          if (receiptToken) {
            this.toast.show('Pedido enviado. Tu recibo digital está listo.', 'success');
            this.router.navigate(['/recibo', receiptToken]);
            return;
          }

          this.toast.show('Pedido enviado a WhatsApp. El restaurante lo recibió.', 'success');
        },
        error: (error) => {
          this.error.set(getApiError(error));
        },
      });
  }
}
