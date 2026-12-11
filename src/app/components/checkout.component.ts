import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthService } from '../core/auth.service';
import { CartService } from '../core/cart.service';
import { customizationSummary } from '../core/customization';
import { DeliveryService } from '../core/delivery.service';
import { getApiError } from '../core/error.util';
import {
  CustomerOrder,
  DeliveryConfig,
  DeliveryType,
  DeliveryZone,
  ItemCustomization,
  PaymentMethod,
} from '../core/models';
import { OrderService } from '../core/order.service';
import { RESTAURANT } from '../core/restaurant';
import { ToastService } from '../core/toast.service';
import { UiService } from '../core/ui.service';
import { buildWhatsAppLink, buildWhatsAppMessage } from '../core/whatsapp';
import { CopPipe } from '../shared/cop.pipe';

const CUSTOMER_STORAGE_KEY = 'ambrosia-customer-data';
const OTHER_ZONE_ID = 'other';

interface SavedCustomer {
  name: string;
  phone: string;
  identification: string;
  address: string;
  neighborhoodId: string;
  otherNeighborhood: string;
  references: string;
}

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
          <button class="icon-btn" type="button" (click)="close()" aria-label="Cerrar">×</button>
        </header>

        @if (configLoading()) {
          <div class="checkout-state">Cargando zonas, horarios y costos de entrega...</div>
        } @else if (configError()) {
          <div class="checkout-state checkout-state--error">
            <p>{{ configError() }}</p>
            <button class="btn btn-primary" type="button" (click)="loadConfig()">Reintentar</button>
          </div>
        } @else {
          @if (serviceStatus(); as service) {
            @if (!service.isOpen) {
              <div class="delivery-alert" [class.delivery-alert--paused]="service.reason === 'paused'">
                <strong>{{ service.reason === 'paused' ? 'Pedidos pausados' : 'Estamos cerrados' }}</strong>
                <span>{{ service.message }}</span>
                @if (canSchedule()) {
                  <span class="delivery-alert__hint">
                    Puedes programar tu pedido para una hora dentro del horario.
                  </span>
                }
              </div>
            }
          }

          <div class="checkout-grid">
            <form class="checkout-form" (ngSubmit)="submit()" novalidate>
              <div class="delivery-mode">
                <span class="field-label">¿Cómo quieres recibir tu pedido?</span>
                <div class="delivery-mode__options">
                  <button
                    type="button"
                    class="delivery-mode__card"
                    [class.is-active]="form.deliveryType === 'domicilio'"
                    (click)="setDeliveryType('domicilio')"
                  >
                    <strong>Domicilio</strong>
                    <small>Llevamos a tu barrio</small>
                  </button>
                  <button
                    type="button"
                    class="delivery-mode__card"
                    [class.is-active]="form.deliveryType === 'recoger'"
                    (click)="setDeliveryType('recoger')"
                  >
                    <strong>Recoger en el local</strong>
                    <small>Sin costo de envío</small>
                  </button>
                </div>
              </div>

              @if (form.deliveryType === 'recoger') {
                <div class="pickup-info">
                  <strong>{{ config()?.restaurant?.name || restaurant.name }}</strong>
                  <span>{{ config()?.restaurant?.address || restaurant.address }}</span>
                  @if (pickupScheduleLabel()) {
                    <span>{{ pickupScheduleLabel() }}</span>
                  }
                  <span>Tiempo estimado de preparación: {{ estimatedLabel() }}</span>
                </div>
              }

              <div class="field-row">
                <label class="field">
                  <span>Nombre completo *</span>
                  <input
                    name="name"
                    [(ngModel)]="form.name"
                    (blur)="touch('name')"
                    maxlength="120"
                    autocomplete="name"
                    placeholder="Tu nombre"
                  />
                  @if (fieldError('name')) {
                    <small class="field-error">{{ fieldError('name') }}</small>
                  }
                </label>

                <label class="field">
                  <span>Celular / WhatsApp *</span>
                  <input
                    name="phone"
                    [(ngModel)]="form.phone"
                    (input)="onPhoneInput($event)"
                    (blur)="touch('phone')"
                    inputmode="numeric"
                    maxlength="10"
                    autocomplete="tel"
                    placeholder="3000000000"
                  />
                  @if (fieldError('phone')) {
                    <small class="field-error">{{ fieldError('phone') }}</small>
                  }
                </label>
              </div>

              <label class="field">
                <span>Documento o NIT para el recibo</span>
                <input
                  name="identification"
                  [(ngModel)]="form.identification"
                  maxlength="40"
                  autocomplete="off"
                  placeholder="Opcional"
                />
              </label>

              @if (form.deliveryType === 'domicilio') {
                <label class="field">
                  <span>Barrio *</span>
                  <select
                    name="neighborhoodId"
                    [(ngModel)]="form.neighborhoodId"
                    (ngModelChange)="touch('neighborhoodId')"
                    (blur)="touch('neighborhoodId')"
                  >
                    <option value="">Selecciona tu barrio</option>
                    @for (zone of zones(); track zone.id) {
                      <option [value]="zone.id">
                        {{ zone.name }} — envío {{ zone.fee | cop }}
                      </option>
                    }
                    @if (otherZone(); as other) {
                      <option [value]="otherZoneId">
                        {{ other.name }} — envío {{ other.fee | cop }}
                      </option>
                    }
                  </select>
                  @if (fieldError('neighborhoodId')) {
                    <small class="field-error">{{ fieldError('neighborhoodId') }}</small>
                  }
                  <small class="form-hint">
                    Todos los barrios tienen cobertura. Si no aparece, elige “Otro barrio” y escríbelo.
                  </small>
                </label>

                @if (isOtherNeighborhood) {
                  <label class="field">
                    <span>Escribe tu barrio *</span>
                    <input
                      name="otherNeighborhood"
                      [(ngModel)]="form.otherNeighborhood"
                      (blur)="touch('otherNeighborhood')"
                      maxlength="60"
                      autocomplete="address-level3"
                      placeholder="Ej. Villa Nueva"
                    />
                    @if (fieldError('otherNeighborhood')) {
                      <small class="field-error">{{ fieldError('otherNeighborhood') }}</small>
                    }
                  </label>
                }

                <label class="field">
                  <span>Dirección *</span>
                  <input
                    name="address"
                    [(ngModel)]="form.address"
                    (blur)="touch('address')"
                    maxlength="200"
                    autocomplete="street-address"
                    placeholder="Calle, carrera, número, torre, apartamento"
                  />
                  @if (fieldError('address')) {
                    <small class="field-error">{{ fieldError('address') }}</small>
                  }
                </label>

                <label class="field">
                  <span>Referencias de la dirección *</span>
                  <textarea
                    name="references"
                    [(ngModel)]="form.references"
                    (blur)="touch('references')"
                    rows="2"
                    maxlength="240"
                    placeholder="Ej. casa blanca, portón negro, frente al parque"
                  ></textarea>
                  @if (fieldError('references')) {
                    <small class="field-error">{{ fieldError('references') }}</small>
                  }
                </label>
              }

              @if (canSchedule()) {
                <section class="schedule-box">
                  <label class="check">
                    <input
                      type="checkbox"
                      name="scheduledEnabled"
                      [(ngModel)]="form.scheduledEnabled"
                    />
                    <span>Programar este pedido para después</span>
                  </label>
                  @if (form.scheduledEnabled) {
                    <label class="field">
                      <span>Fecha y hora *</span>
                      <input
                        type="datetime-local"
                        name="scheduledFor"
                        [(ngModel)]="form.scheduledFor"
                        [min]="minSchedule"
                        (blur)="touch('scheduledFor')"
                      />
                      @if (fieldError('scheduledFor')) {
                        <small class="field-error">{{ fieldError('scheduledFor') }}</small>
                      }
                    </label>
                  }
                </section>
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
                  rows="2"
                  maxlength="500"
                  placeholder="Indicaciones para toda la orden..."
                ></textarea>
              </label>

              <div class="customer-memory">
                <label class="check">
                  <input type="checkbox" name="remember" [(ngModel)]="form.remember" />
                  <span>Recordar mis datos en este dispositivo</span>
                </label>
                <button class="link-button" type="button" (click)="clearSavedData()">
                  Borrar datos guardados
                </button>
              </div>

              <label class="check privacy-check">
                <input
                  type="checkbox"
                  name="privacyAccepted"
                  [(ngModel)]="form.privacyAccepted"
                  (ngModelChange)="touch('privacyAccepted')"
                />
                <span>
                  Acepto la
                  <a href="/privacidad" target="_blank" rel="noopener">política de privacidad</a>
                  y el uso de mis datos únicamente para gestionar este pedido. *
                </span>
              </label>
              @if (fieldError('privacyAccepted')) {
                <small class="field-error">{{ fieldError('privacyAccepted') }}</small>
              }

              @if (error()) {
                <p class="form-error">{{ error() }}</p>
              }

              <button
                class="btn btn-primary btn-block"
                type="submit"
                [disabled]="sending() || !canSubmit()"
              >
                @if (sending()) {
                  Enviando pedido...
                } @else if (form.deliveryType === 'domicilio') {
                  Confirmar pedido a domicilio
                } @else {
                  Confirmar pedido para recoger
                }
              </button>

              @if (missing() > 0) {
                <p class="form-hint form-hint--warning">
                  Te faltan <strong>{{ missing() | cop }}</strong> para el pedido mínimo.
                </p>
              } @else if (!serviceStatus()?.isOpen && !canSchedule()) {
                <p class="form-hint form-hint--warning">
                  El pedido está deshabilitado fuera del horario de atención.
                </p>
              }
            </form>

            <aside class="checkout-summary">
              <h3>Resumen del pedido</h3>

              <div class="summary-delivery">
                <span>Tipo de pedido</span>
                <strong>{{ deliveryLabel }}</strong>
              </div>

              @if (form.deliveryType === 'domicilio') {
                <div class="summary-delivery">
                  <span>Barrio</span>
                  <strong>{{ neighborhoodLabel || 'Sin seleccionar' }}</strong>
                </div>
              }

              <ul>
                @for (item of cart.items(); track item.id) {
                  <li>
                    <span>
                      {{ item.qty }}× {{ item.product.name }}
                      @if (item.customizations.length) {
                        <small class="item-note">{{ summary(item.customizations) }}</small>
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
                <span>Domicilio</span>
                <strong>
                  @if (form.deliveryType === 'recoger') {
                    No aplica
                  } @else if (freeDeliveryApplied()) {
                    Gratis
                  } @else {
                    {{ deliveryFee() | cop }}
                  }
                </strong>
              </div>
              <div class="row total">
                <span>Total</span><strong>{{ total() | cop }}</strong>
              </div>

              @if (form.deliveryType === 'domicilio' && freeDeliveryRemaining() > 0) {
                <p class="summary-hint">
                  Agrega {{ freeDeliveryRemaining() | cop }} más y tu domicilio es gratis.
                </p>
              }

              <div class="summary-estimate">
                <span>Tiempo estimado</span>
                <strong>{{ estimatedLabel() }}</strong>
              </div>

              @if (form.scheduledEnabled && form.scheduledFor) {
                <div class="summary-estimate">
                  <span>Programado para</span>
                  <strong>{{ formatScheduled(form.scheduledFor) }}</strong>
                </div>
              }

              <div class="summary-customer">
                <span>Cliente</span>
                <strong>{{ form.name || 'Sin nombre' }}</strong>
                <small>{{ form.phone || 'Sin celular' }}</small>
                @if (form.deliveryType === 'domicilio') {
                  <small>{{ form.address || 'Sin dirección' }}</small>
                }
              </div>
            </aside>
          </div>
        }
      </div>
    }
  `,
})
export class CheckoutComponent implements OnInit {
  readonly ui = inject(UiService);
  readonly cart = inject(CartService);
  private readonly auth = inject(AuthService);
  private readonly orders = inject(OrderService);
  private readonly delivery = inject(DeliveryService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);

  protected readonly restaurant = RESTAURANT;
  protected readonly config = signal<DeliveryConfig | null>(null);
  protected readonly configLoading = signal(true);
  protected readonly configError = signal('');
  protected readonly error = signal('');
  protected readonly sending = signal(false);
  protected readonly submitted = signal(false);
  protected readonly touched = signal<Record<string, boolean>>({});
  protected readonly zones = computed(() => this.config()?.zones ?? []);
  protected readonly otherZone = computed(() => this.config()?.otherZone ?? null);
  protected readonly settings = computed(() => this.config()?.settings ?? null);
  protected readonly serviceStatus = computed(() => this.config()?.service ?? null);
  protected readonly otherZoneId = OTHER_ZONE_ID;
  protected get selectedZone(): DeliveryZone | null {
    return this.zones().find((zone) => zone.id === this.form.neighborhoodId) ?? null;
  }
  protected get isOtherNeighborhood(): boolean {
    return this.form.neighborhoodId === OTHER_ZONE_ID;
  }
  protected get coverageZone(): DeliveryZone | null {
    if (this.isOtherNeighborhood) {
      return this.form.otherNeighborhood.trim().length >= 2 ? this.otherZone() : null;
    }

    return this.selectedZone;
  }
  protected get neighborhoodLabel(): string {
    if (this.isOtherNeighborhood) {
      return this.form.otherNeighborhood.trim() || 'Otro barrio';
    }

    return this.selectedZone?.name || '';
  }
  protected readonly canSchedule = computed(() => {
    const service = this.serviceStatus();
    const settings = this.settings();
    return Boolean(
      settings?.allowScheduledOrders &&
        service &&
        !service.isOpen &&
        service.reason !== 'paused',
    );
  });
  protected readonly minSchedule = this.toLocalInput(
    new Date(Date.now() + 30 * 60 * 1000),
  );

  form = {
    name: this.auth.user()?.name || '',
    identification: '',
    phone: this.auth.user()?.phone || '',
    address: this.auth.user()?.address || '',
    neighborhoodId: '',
    otherNeighborhood: '',
    references: '',
    deliveryType: 'domicilio' as DeliveryType,
    paymentMethod: 'Efectivo' as PaymentMethod,
    notes: '',
    privacyAccepted: false,
    remember: true,
    scheduledEnabled: false,
    scheduledFor: '',
  };

  ngOnInit(): void {
    this.applySavedCustomer();
    this.loadConfig();
  }

  protected loadConfig(): void {
    this.configLoading.set(true);
    this.configError.set('');

    this.delivery
      .config()
      .pipe(finalize(() => this.configLoading.set(false)))
      .subscribe({
        next: (config) => {
          this.config.set(config);
          const validKnownZone = config.zones.some(
            (zone) => zone.id === this.form.neighborhoodId,
          );
          const validOtherZone =
            Boolean(config.otherZone) && this.form.neighborhoodId === OTHER_ZONE_ID;

          if (this.form.neighborhoodId && !validKnownZone && !validOtherZone) {
            this.form.neighborhoodId = '';
          }
        },
        error: (error) => {
          this.configError.set(getApiError(error));
        },
      });
  }

  protected get deliveryLabel(): string {
    return this.form.deliveryType === 'domicilio' ? 'Domicilio' : 'Recoger en el local';
  }

  protected get minimum(): number {
    const settings = this.settings();
    if (!settings) return 0;
    return this.form.deliveryType === 'domicilio'
      ? settings.minOrderDelivery
      : settings.minOrderPickup;
  }

  protected missing(): number {
    return Math.max(0, this.minimum - this.cart.subtotal());
  }

  protected deliveryFee(): number {
    if (this.form.deliveryType === 'recoger') return 0;
    const zone = this.coverageZone;
    if (!zone) return 0;
    return this.freeDeliveryApplied() ? 0 : zone.fee;
  }

  protected freeDeliveryApplied(): boolean {
    const settings = this.settings();
    return Boolean(
      this.form.deliveryType === 'domicilio' &&
        settings &&
        settings.freeDeliveryFrom > 0 &&
        this.cart.subtotal() >= settings.freeDeliveryFrom,
    );
  }

  protected freeDeliveryRemaining(): number {
    const settings = this.settings();
    if (!settings || this.form.deliveryType !== 'domicilio') return 0;
    if (settings.freeDeliveryFrom <= 0) return 0;
    return Math.max(0, settings.freeDeliveryFrom - this.cart.subtotal());
  }

  protected total(): number {
    return this.cart.subtotal() + this.deliveryFee();
  }

  protected estimatedLabel(): string {
    const settings = this.settings();
    if (!settings) return '-';

    const extra = Math.max(0, Number(settings.extraDelayMinutes) || 0);
    const prepMin = Math.max(0, Number(settings.prepMinMinutes) || 0) + extra;
    const prepMax = Math.max(prepMin, Number(settings.prepMaxMinutes) || prepMin) + extra;

    if (this.form.deliveryType === 'recoger') {
      return `${prepMin}-${prepMax} min`;
    }

    const zone = this.coverageZone;
    if (!zone) return `${prepMin}-${prepMax} min`;

    return `${prepMin + zone.minMinutes}-${prepMax + zone.maxMinutes} min`;
  }

  protected pickupScheduleLabel(): string {
    const settings = this.settings();
    if (!settings?.schedule?.length) return '';

    const weekday = new Intl.DateTimeFormat('en-US', {
      weekday: 'short',
      timeZone: settings.timezone || 'America/Bogota',
    }).format(new Date());
    const dayIndex: Record<string, number> = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
    const today = settings.schedule.find((item) => item.day === dayIndex[weekday]);

    if (!today?.ranges?.length) return 'Horario: hoy cerrado.';

    const ranges = today.ranges.map((range) => `${range.open} - ${range.close}`).join(', ');
    return `Horario: hoy ${ranges}.`;
  }

  protected canSubmit(): boolean {
    if (!this.config() || this.cart.items().length === 0) return false;
    if (this.missing() > 0 || !this.form.privacyAccepted) return false;
    if (!this.serviceStatus()?.isOpen && !this.form.scheduledEnabled) return false;
    if (this.form.deliveryType === 'domicilio' && !this.coverageZone) return false;
    return this.validFields();
  }

  protected setDeliveryType(type: DeliveryType): void {
    this.form.deliveryType = type;
    if (type === 'recoger') {
      this.form.scheduledEnabled = Boolean(this.form.scheduledEnabled);
    }
  }

  protected touch(field: string): void {
    this.touched.set({ ...this.touched(), [field]: true });
  }

  protected fieldError(field: string): string {
    if (!this.submitted() && !this.touched()[field]) return '';

    if (field === 'name' && this.form.name.trim().length < 2) {
      return 'Escribe tu nombre completo.';
    }
    if (field === 'phone' && !this.validPhone()) {
      return 'Ingresa un celular de 10 dígitos que empiece por 3.';
    }
    if (field === 'address' && this.form.deliveryType === 'domicilio' && this.form.address.trim().length < 5) {
      return 'Escribe la dirección completa.';
    }
    if (
      field === 'neighborhoodId' &&
      this.form.deliveryType === 'domicilio' &&
      !this.selectedZone &&
      !this.isOtherNeighborhood
    ) {
      return 'Selecciona tu barrio.';
    }
    if (
      field === 'otherNeighborhood' &&
      this.form.deliveryType === 'domicilio' &&
      this.isOtherNeighborhood &&
      this.form.otherNeighborhood.trim().length < 2
    ) {
      return 'Escribe el nombre de tu barrio.';
    }
    if (
      field === 'references' &&
      this.form.deliveryType === 'domicilio' &&
      this.form.references.trim().length < 3
    ) {
      return 'Agrega una referencia para ubicar tu dirección.';
    }
    if (field === 'privacyAccepted' && !this.form.privacyAccepted) {
      return 'Debes aceptar la política de privacidad.';
    }
    if (
      field === 'scheduledFor' &&
      this.form.scheduledEnabled &&
      !this.form.scheduledFor
    ) {
      return 'Elige la fecha y hora del pedido.';
    }

    return '';
  }

  protected onPhoneInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    const value = input.value.replace(/\D/g, '').slice(0, 10);
    this.form.phone = value;
    input.value = value;
  }

  protected clearSavedData(): void {
    try {
      localStorage.removeItem(CUSTOMER_STORAGE_KEY);
      this.toast.show('Datos guardados eliminados de este dispositivo.', 'info');
    } catch {
      this.toast.show('No se pudieron borrar los datos guardados.', 'error');
    }
  }

  protected formatScheduled(value: string): string {
    if (!value) return '';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return value;
    return new Intl.DateTimeFormat('es-CO', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(date);
  }

  protected summary(customizations: ItemCustomization[]): string {
    return customizationSummary(customizations);
  }

  protected close(): void {
    this.ui.closeCheckout();
  }

  protected submit(): void {
    if (this.sending()) return;

    this.submitted.set(true);
    this.error.set('');

    if (!this.validFields()) {
      this.error.set('Revisa los campos marcados para continuar.');
      return;
    }

    if (this.cart.items().length === 0) {
      this.error.set('Tu carrito está vacío.');
      return;
    }

    if (this.missing() > 0) {
      this.error.set(`Te faltan ${this.formatMoney(this.missing())} para el pedido mínimo.`);
      return;
    }

    const service = this.serviceStatus();

    if (!service?.isOpen && !this.form.scheduledEnabled) {
      this.error.set(service?.message || 'No estamos recibiendo pedidos en este momento.');
      return;
    }

    if (!service?.isOpen && this.form.scheduledEnabled && !this.form.scheduledFor) {
      this.error.set('Elige la fecha y hora para programar el pedido.');
      return;
    }

    if (this.form.deliveryType === 'domicilio' && !this.coverageZone) {
      this.error.set(
        this.isOtherNeighborhood
          ? 'Escribe el nombre de tu barrio.'
          : 'Selecciona tu barrio.',
      );
      return;
    }

    const zone = this.selectedZone;
    const useSchedule = !service?.isOpen && this.form.scheduledEnabled;
    const order: CustomerOrder = {
      customerName: this.form.name.trim(),
      identification: this.form.identification.trim(),
      phone: this.form.phone.trim(),
      address: this.form.deliveryType === 'domicilio' ? this.form.address.trim() : '',
      neighborhood:
        this.form.deliveryType === 'domicilio'
          ? this.isOtherNeighborhood
            ? this.form.otherNeighborhood.trim()
            : zone?.name || ''
          : '',
      zoneId:
        this.form.deliveryType === 'domicilio' && !this.isOtherNeighborhood
          ? zone?.id
          : undefined,
      references: this.form.deliveryType === 'domicilio' ? this.form.references.trim() : '',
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
      deliveryFee: this.deliveryFee(),
      total: this.total(),
      paymentMethod: this.form.paymentMethod,
      scheduledFor: useSchedule ? this.form.scheduledFor : undefined,
      privacyAccepted: true,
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

          if (this.form.remember) {
            this.saveCustomerData();
          }

          this.cart.clear();
          this.ui.closeCheckout();

          if (response.receipt?.pickupCode) {
            this.toast.show(
              `Pedido para recoger. Código: ${response.receipt.pickupCode}`,
              'success',
            );
          }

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

  private validFields(): boolean {
    if (this.form.name.trim().length < 2) return false;
    if (!this.validPhone()) return false;
    if (!this.form.privacyAccepted) return false;
    if (this.form.deliveryType === 'domicilio') {
      if (!this.coverageZone) return false;
      if (this.form.address.trim().length < 5) return false;
      if (this.form.references.trim().length < 3) return false;
    }
    if (!this.serviceStatus()?.isOpen && this.form.scheduledEnabled && !this.form.scheduledFor) {
      return false;
    }
    return true;
  }

  private validPhone(): boolean {
    return /^3\d{9}$/.test(this.form.phone.replace(/\D/g, ''));
  }

  private applySavedCustomer(): void {
    try {
      const raw = localStorage.getItem(CUSTOMER_STORAGE_KEY);
      if (!raw) return;
      const saved = JSON.parse(raw) as Partial<SavedCustomer>;
      this.form.name = String(saved.name || this.form.name).slice(0, 120);
      this.form.phone = String(saved.phone || this.form.phone).replace(/\D/g, '').slice(0, 10);
      this.form.identification = String(saved.identification || '').slice(0, 40);
      this.form.address = String(saved.address || this.form.address).slice(0, 200);
      this.form.neighborhoodId = String(saved.neighborhoodId || '');
      this.form.otherNeighborhood = String(saved.otherNeighborhood || '').slice(0, 60);
      this.form.references = String(saved.references || '').slice(0, 240);
    } catch {
      return;
    }
  }

  private saveCustomerData(): void {
    try {
      const data: SavedCustomer = {
        name: this.form.name.trim(),
        phone: this.form.phone.trim(),
        identification: this.form.identification.trim(),
        address: this.form.address.trim(),
        neighborhoodId: this.form.neighborhoodId,
        otherNeighborhood: this.form.otherNeighborhood.trim(),
        references: this.form.references.trim(),
      };
      localStorage.setItem(CUSTOMER_STORAGE_KEY, JSON.stringify(data));
    } catch {
      return;
    }
  }

  private toLocalInput(date: Date): string {
    const pad = (value: number) => String(value).padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
      date.getHours(),
    )}:${pad(date.getMinutes())}`;
  }

  private formatMoney(value: number): string {
    return new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
      maximumFractionDigits: 0,
    }).format(value);
  }
}
