import { Component } from '@angular/core';
import { RESTAURANT } from '../core/restaurant';
import { buildWhatsAppLink } from '../core/whatsapp';

@Component({
  selector: 'app-floating-whatsapp',
  template: `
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
  `,
})
export class FloatingWhatsappComponent {
  readonly link = buildWhatsAppLink(
    RESTAURANT.whatsappNumber,
    'Hola Ambrosia 🍔, quiero hacer un pedido.'
  );
}
