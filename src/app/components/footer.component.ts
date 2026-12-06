import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { RESTAURANT } from '../core/restaurant';

@Component({
  selector: 'app-footer',
  imports: [RouterLink],
  template: `
    <footer class="site-footer">
      <div class="container footer-grid">
        <div class="footer-brand">
          <a class="brand" href="#inicio">
            <img
              class="brand-logo"
              src="ambrosia-logo.jpg"
              alt="Ambrosia Club Coffee"
              width="52"
              height="52"
            />
            <span class="brand-text"
              ><strong>Ambrosia</strong><small>Sabor que te enamora</small></span
            >
          </a>
          <p>Comida rápida hecha con amor, ingredientes frescos y ese sabor que te hace volver.</p>
          <div class="socials">
            <a
              [href]="restaurant.social.instagram"
              target="_blank"
              rel="noopener"
              aria-label="Instagram"
              >IG</a
            >
            <a
              [href]="restaurant.social.facebook"
              target="_blank"
              rel="noopener"
              aria-label="Facebook"
              >FB</a
            >
            <a [href]="restaurant.social.tiktok" target="_blank" rel="noopener" aria-label="TikTok"
              >TT</a
            >
            <a
              [href]="restaurant.googleBusinessProfile"
              target="_blank"
              rel="noopener"
              aria-label="Google Business"
              >G</a
            >
          </div>
        </div>

        <div class="footer-col">
          <h4>Explora</h4>
          <a href="#inicio">Inicio</a>
          <a href="#menu">Menú</a>
          <a href="#nosotros">Nosotros</a>
          <a href="#opiniones">Opiniones</a>
          <a href="#reservas">Reservas</a>
          <a href="#contacto">Contacto</a>
        </div>

        <div class="footer-col">
          <h4>Contacto</h4>
          <a [href]="'tel:' + restaurant.phoneE164">{{ restaurant.phoneDisplay }}</a>
          <a [href]="'https://wa.me/' + restaurant.whatsappNumber" target="_blank" rel="noopener">
            WhatsApp
          </a>
          <a [href]="restaurant.googleBusinessProfile" target="_blank" rel="noopener">
            {{ restaurant.address }}
          </a>
          <a [href]="'mailto:' + restaurant.email">{{ restaurant.email }}</a>
        </div>

        <div class="footer-col">
          <h4>Horarios</h4>
          @for (item of restaurant.hours; track item.day) {
            <span class="footer-hour"
              ><strong>{{ item.day }}</strong
              >{{ item.time }}</span
            >
          }
          <a routerLink="/privacidad">Privacidad</a>
          <a routerLink="/cookies">Cookies</a>
        </div>
      </div>

      <div class="container footer-bottom">
        <span>© {{ year }} {{ restaurant.name }}. Todos los derechos reservados.</span>
        <span>Hecho con sabor en Bogotá.</span>
      </div>
    </footer>
  `,
})
export class FooterComponent {
  readonly restaurant = RESTAURANT;
  readonly year = new Date().getFullYear();
}
