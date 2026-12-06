import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AnalyticsService } from '../core/analytics.service';

const CONSENT_KEY = 'ambrosia-cookie-consent';

@Component({
  selector: 'app-cookie-banner',
  imports: [RouterLink],
  template: `
    @if (visible()) {
      <section class="cookie-banner" role="region" aria-label="Aviso de cookies">
        <div class="cookie-copy">
          <strong>Tu privacidad importa</strong>
          <p>
            Usamos cookies esenciales para que la web funcione y cookies de analítica para mejorar
            el menú y la experiencia. Puedes aceptarlas o continuar solo con las esenciales.
          </p>
          <div class="cookie-links">
            <a routerLink="/privacidad">Política de privacidad</a>
            <a routerLink="/cookies">Política de cookies</a>
          </div>
        </div>
        <div class="cookie-actions">
          <button class="btn btn-ghost" type="button" (click)="essential()">Solo esenciales</button>
          <button class="btn btn-primary" type="button" (click)="accept()">Aceptar todo</button>
        </div>
      </section>
    }
  `,
})
export class CookieBannerComponent {
  private readonly analytics = inject(AnalyticsService);
  readonly visible = signal(!this.hasChoice());

  accept(): void {
    this.analytics.acceptAll();
    this.visible.set(false);
  }

  essential(): void {
    this.analytics.acceptEssential();
    this.visible.set(false);
  }

  private hasChoice(): boolean {
    try {
      return Boolean(localStorage.getItem(CONSENT_KEY));
    } catch {
      return false;
    }
  }
}
