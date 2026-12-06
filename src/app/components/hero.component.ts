import { Component } from '@angular/core';
import { fallbackImage } from '../core/image.util';
import { RESTAURANT } from '../core/restaurant';
import { buildWhatsAppLink } from '../core/whatsapp';

@Component({
  selector: 'app-hero',
  template: `
    <section class="hero" id="inicio">
      <div class="hero-glow glow-a"></div>
      <div class="hero-glow glow-b"></div>

      <div class="container hero-grid">
        <div class="hero-copy">
          <span class="pill">🍔 Comida rápida premium en Bogotá</span>
          <h1>Sabor que <span class="grad-text">te enamora</span></h1>
          <p class="hero-sub">
            Hamburguesas, perros, salchipapas y más, preparados al momento con ingredientes frescos
            y ese toque secreto de la casa.
          </p>
          <div class="hero-actions">
            <button class="btn btn-primary" type="button" (click)="scrollToMenu()">Ver menú</button>
            <a class="btn btn-ghost" href="#reservas">Reservar mesa</a>
            <a class="btn btn-whatsapp" [href]="whatsapp" target="_blank" rel="noopener">
              <svg
                viewBox="0 0 24 24"
                width="18"
                height="18"
                fill="currentColor"
                aria-hidden="true"
              >
                <path
                  d="M12.04 2c-5.46 0-9.91 4.45-9.91 9.91 0 1.75.46 3.45 1.32 4.95L2 22l5.25-1.38c1.45.79 3.08 1.21 4.79 1.21 5.46 0 9.91-4.45 9.91-9.91S17.5 2 12.04 2zm5.8 14.03c-.24.68-1.4 1.3-1.93 1.35-.53.05-1.03.24-3.47-.72-2.92-1.15-4.77-4.15-4.92-4.34-.14-.19-1.18-1.57-1.18-3 0-1.43.75-2.13 1.02-2.42.27-.29.58-.36.77-.36l.55.01c.18.01.42-.07.66.5.24.58.82 2.01.89 2.16.07.14.12.31.02.5-.1.19-.15.31-.29.48l-.43.5c-.14.14-.29.29-.12.58.17.29.75 1.24 1.62 2.01 1.11.99 2.04 1.3 2.33 1.44.29.14.46.12.63-.07.17-.19.73-.85.93-1.14.19-.29.39-.24.66-.14.27.1 1.7.8 1.99.95.29.14.48.22.55.34.07.12.07.7-.17 1.38z"
                />
              </svg>
              WhatsApp
            </a>
          </div>

          <div class="hero-stats">
            <div><strong>+10</strong><span>Años de sabor</span></div>
            <div><strong>4.9★</strong><span>Calificación</span></div>
            <div><strong>30 min</strong><span>Domicilio</span></div>
          </div>
        </div>

        <div class="hero-visual">
          <div class="hero-image-wrap">
            <img
              [src]="heroImage"
              alt="Hamburguesa Ambrosia con papas"
              fetchpriority="high"
              decoding="async"
              (error)="onImgError($event)"
            />
          </div>
          <div class="float-card float-1">🍟 Papas crujientes</div>
          <div class="float-card float-2">★ 4.9 / 5</div>
          <div class="float-card float-3">🛵 Envío rápido</div>
        </div>
      </div>
    </section>
  `,
})
export class HeroComponent {
  readonly restaurant = RESTAURANT;
  readonly heroImage =
    'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=1100&q=85';
  readonly whatsapp = buildWhatsAppLink(
    RESTAURANT.whatsappNumber,
    'Hola Ambrosia, quiero hacer un pedido.',
  );

  scrollToMenu(): void {
    document.getElementById('menu')?.scrollIntoView({ behavior: 'smooth' });
  }

  onImgError(event: Event): void {
    (event.target as HTMLImageElement).src = fallbackImage('🍔');
  }
}
