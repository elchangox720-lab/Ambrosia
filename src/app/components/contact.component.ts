import { Component, inject } from '@angular/core';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { RESTAURANT } from '../core/restaurant';
import { buildWhatsAppLink } from '../core/whatsapp';

@Component({
  selector: 'app-contact',
  template: `
    <section class="section contact" id="contacto">
      <div class="container">
        <div class="section-head center">
          <span class="eyebrow">Contacto</span>
          <h2 class="section-title">Visítanos o pide a domicilio</h2>
          <p class="section-sub">
            Estamos listos para consentirte. Escríbenos por WhatsApp, llámanos o pasa por el local.
          </p>
        </div>

        <div class="contact-grid">
          <div class="contact-info">
            <div class="info-card">
              <span class="info-icon" aria-hidden="true">📞</span>
              <div>
                <h3>Teléfono y WhatsApp</h3>
                <a [href]="'tel:' + restaurant.phoneE164">{{ restaurant.phoneDisplay }}</a>
                <a [href]="waLink" target="_blank" rel="noopener">Escribir por WhatsApp</a>
              </div>
            </div>
            <div class="info-card">
              <span class="info-icon" aria-hidden="true">📍</span>
              <div>
                <h3>Dirección</h3>
                <a [href]="restaurant.googleBusinessProfile" target="_blank" rel="noopener">
                  {{ restaurant.address }}
                </a>
              </div>
            </div>
            <div class="info-card">
              <span class="info-icon" aria-hidden="true">🕒</span>
              <div>
                <h3>Horarios</h3>
                @for (item of restaurant.hours; track item.day) {
                  <span class="hours-line">{{ item.day }}: {{ item.time }}</span>
                }
              </div>
            </div>
            <div class="info-card">
              <span class="info-icon" aria-hidden="true">🔗</span>
              <div>
                <h3>Redes sociales</h3>
                <div class="socials">
                  <a [href]="restaurant.social.instagram" target="_blank" rel="noopener"
                    >Instagram</a
                  >
                  <a [href]="restaurant.social.facebook" target="_blank" rel="noopener">Facebook</a>
                  <a [href]="restaurant.social.tiktok" target="_blank" rel="noopener">TikTok</a>
                  <a [href]="restaurant.googleBusinessProfile" target="_blank" rel="noopener">
                    Google Business
                  </a>
                </div>
              </div>
            </div>

            <div class="contact-actions">
              <a class="btn btn-whatsapp" [href]="waLink" target="_blank" rel="noopener">
                Pedir por WhatsApp
              </a>
              <a class="btn btn-ghost" href="#reservas">Reservar mesa</a>
            </div>
          </div>

          <div class="map-card">
            <iframe
              [src]="safeMapUrl"
              title="Ubicación de Ambrosia"
              loading="lazy"
              referrerpolicy="no-referrer-when-downgrade"
            ></iframe>
            <a class="btn btn-ghost" [href]="restaurant.mapLink" target="_blank" rel="noopener">
              Abrir en Google Maps
            </a>
          </div>
        </div>
      </div>
    </section>
  `,
})
export class ContactComponent {
  readonly restaurant = RESTAURANT;
  readonly waLink = buildWhatsAppLink(
    RESTAURANT.whatsappNumber,
    'Hola Ambrosia, quiero hacer un pedido.',
  );
  readonly safeMapUrl: SafeResourceUrl;

  private readonly sanitizer = inject(DomSanitizer);

  constructor() {
    this.safeMapUrl = this.sanitizer.bypassSecurityTrustResourceUrl(RESTAURANT.mapEmbed);
  }
}
