import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AnalyticsService } from '../core/analytics.service';
import { RESTAURANT } from '../core/restaurant';
import { buildWhatsAppLink } from '../core/whatsapp';

@Component({
  selector: 'app-reservation',
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <section class="section reservation" id="reservas">
      <div class="container reservation-grid">
        <div class="reservation-copy">
          <span class="eyebrow">Reservas</span>
          <h2 class="section-title">Reserva tu mesa</h2>
          <p class="section-sub">
            Déjanos tus datos y enviaremos la solicitud por WhatsApp. Te confirmaremos
            disponibilidad lo antes posible.
          </p>
          <div class="reservation-points">
            <span>✓ Atención para grupos y celebraciones</span>
            <span>✓ Confirmación por WhatsApp</span>
            <span>✓ Horario: {{ restaurant.hours[0].time }}</span>
          </div>
          <a class="btn btn-ghost" [href]="'tel:' + restaurant.phoneE164">
            Llamar al {{ restaurant.phoneDisplay }}
          </a>
        </div>

        <form class="reservation-form" [formGroup]="form" (ngSubmit)="submit()" novalidate>
          <div class="field-row">
            <label class="field">
              <span>Nombre completo *</span>
              <input formControlName="name" autocomplete="name" placeholder="Tu nombre" />
              @if (showError('name')) {
                <small class="form-error">Escribe tu nombre.</small>
              }
            </label>
            <label class="field">
              <span>Teléfono / WhatsApp *</span>
              <input
                formControlName="phone"
                type="tel"
                autocomplete="tel"
                placeholder="300 000 0000"
              />
              @if (showError('phone')) {
                <small class="form-error">Escribe un teléfono de contacto.</small>
              }
            </label>
          </div>

          <div class="field-row">
            <label class="field">
              <span>Fecha *</span>
              <input formControlName="date" type="date" [min]="today" />
              @if (showError('date')) {
                <small class="form-error">Selecciona una fecha válida.</small>
              }
            </label>
            <label class="field">
              <span>Hora *</span>
              <select formControlName="time">
                <option value="">Selecciona una hora</option>
                @for (time of times; track time) {
                  <option [value]="time">{{ time }}</option>
                }
              </select>
              @if (showError('time')) {
                <small class="form-error">Selecciona una hora.</small>
              }
            </label>
          </div>

          <div class="field-row">
            <label class="field">
              <span>Personas *</span>
              <input formControlName="guests" type="number" min="1" max="20" />
              @if (showError('guests')) {
                <small class="form-error">Indica entre 1 y 20 personas.</small>
              }
            </label>
            <label class="field">
              <span>Ocasión (opcional)</span>
              <input formControlName="occasion" placeholder="Cumpleaños, cena, reunión..." />
            </label>
          </div>

          <label class="field">
            <span>Comentarios</span>
            <textarea
              formControlName="notes"
              rows="3"
              placeholder="Alergias, silla para bebé, preferencia de mesa..."
            ></textarea>
          </label>

          <label class="hp-field" aria-hidden="true">
            <span>No completar</span>
            <input formControlName="website" tabindex="-1" autocomplete="off" />
          </label>

          @if (status()) {
            <p class="form-hint" role="status" aria-live="polite">{{ status() }}</p>
          }

          <button class="btn btn-primary btn-block" type="submit">
            Enviar reserva por WhatsApp
          </button>
          <p class="form-hint">
            Al enviar aceptas nuestra
            <a routerLink="/privacidad">política de privacidad</a>.
          </p>
        </form>
      </div>
    </section>
  `,
})
export class ReservationComponent {
  readonly restaurant = RESTAURANT;
  readonly today = new Date().toISOString().slice(0, 10);
  readonly times = [
    '12:00',
    '12:30',
    '13:00',
    '13:30',
    '14:00',
    '15:00',
    '16:00',
    '17:00',
    '18:00',
    '18:30',
    '19:00',
    '19:30',
    '20:00',
    '20:30',
  ];
  readonly status = signal('');
  readonly form;

  private readonly fb = inject(FormBuilder);
  private readonly analytics = inject(AnalyticsService);

  constructor() {
    this.form = this.fb.nonNullable.group({
      name: ['', [Validators.required, Validators.minLength(2)]],
      phone: ['', [Validators.required, Validators.minLength(7)]],
      date: ['', [Validators.required]],
      time: ['', [Validators.required]],
      guests: [2, [Validators.required, Validators.min(1), Validators.max(20)]],
      occasion: [''],
      notes: [''],
      website: [''],
    });
  }

  showError(controlName: keyof typeof this.form.controls): boolean {
    const control = this.form.controls[controlName];
    return control.invalid && (control.touched || control.dirty);
  }

  submit(): void {
    this.status.set('');

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.status.set('Revisa los campos marcados antes de enviar.');
      return;
    }

    const value = this.form.getRawValue();

    if (value.website.trim()) {
      this.form.reset();
      return;
    }

    const message = [
      `*SOLICITUD DE RESERVA - ${this.restaurant.shortName.toUpperCase()}*`,
      '',
      `*Nombre:* ${value.name.trim()}`,
      `*Teléfono:* ${value.phone.trim()}`,
      `*Fecha:* ${value.date}`,
      `*Hora:* ${value.time}`,
      `*Personas:* ${value.guests}`,
      value.occasion.trim() ? `*Ocasión:* ${value.occasion.trim()}` : '',
      value.notes.trim() ? `*Comentarios:* ${value.notes.trim()}` : '',
      '',
      '_Solicitud enviada desde la página web. Pendiente de confirmación._',
    ]
      .filter((line) => line !== '')
      .join('\n');

    this.analytics.trackReservation();
    const link = buildWhatsAppLink(this.restaurant.whatsappNumber, message);
    const opened = window.open(link, '_blank', 'noopener');

    if (!opened) {
      window.location.href = link;
      return;
    }

    this.status.set('Abrimos WhatsApp con tu solicitud. Envíala para completar la reserva.');
    this.form.reset({ guests: 2 });
  }
}
