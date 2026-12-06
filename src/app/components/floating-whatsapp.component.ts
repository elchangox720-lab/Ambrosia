import { Component } from '@angular/core';
import { RESTAURANT } from '../core/restaurant';
import { buildWhatsAppLink } from '../core/whatsapp';

@Component({
  selector: 'app-floating-whatsapp',
  template: `
    <div class="floating-actions" aria-label="Acciones rápidas">
      <a
        class="floating-call"
        [href]="'tel:' + restaurant.phoneE164"
        aria-label="Llamar a Ambrosia"
      >
        <svg
          viewBox="0 0 24 24"
          width="24"
          height="24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <path
            d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6A19.79 19.79 0 0 1 2.12 4.18 2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z"
          />
        </svg>
        <span class="wa-tooltip">Llamar ahora</span>
      </a>

      <a
        class="floating-wa"
        [href]="link"
        target="_blank"
        rel="noopener"
        aria-label="Pedir por WhatsApp"
      >
        <svg viewBox="0 0 24 24" width="28" height="28" fill="currentColor" aria-hidden="true">
          <path
            d="M12.04 2c-5.46 0-9.91 4.45-9.91 9.91 0 1.75.46 3.45 1.32 4.95L2 22l5.25-1.38c1.45.79 3.08 1.21 4.79 1.21 5.46 0 9.91-4.45 9.91-9.91S17.5 2 12.04 2zm5.8 14.03c-.24.68-1.4 1.3-1.93 1.35-.53.05-1.03.24-3.47-.72-2.92-1.15-4.77-4.15-4.92-4.34-.14-.19-1.18-1.57-1.18-3 0-1.43.75-2.13 1.02-2.42.27-.29.58-.36.77-.36l.55.01c.18.01.42-.07.66.5.24.58.82 2.01.89 2.16.07.14.12.31.02.5-.1.19-.15.31-.29.48l-.43.5c-.14.14-.29.29-.12.58.17.29.75 1.24 1.62 2.01 1.11.99 2.04 1.3 2.33 1.44.29.14.46.12.63-.07.17-.19.73-.85.93-1.14.19-.29.39-.24.66-.14.27.1 1.7.8 1.99.95.29.14.48.22.55.34.07.12.07.7-.17 1.38z"
          />
        </svg>
        <span class="wa-tooltip">Pide por WhatsApp</span>
      </a>
    </div>
  `,
})
export class FloatingWhatsappComponent {
  readonly restaurant = RESTAURANT;
  readonly link = buildWhatsAppLink(
    RESTAURANT.whatsappNumber,
    'Hola Ambrosia, quiero hacer un pedido.',
  );
}
