import { Component, HostListener, inject, signal } from '@angular/core';
import { CartService } from '../core/cart.service';
import { RESTAURANT } from '../core/restaurant';
import { UiService } from '../core/ui.service';

@Component({
  selector: 'app-header',
  template: `
    <header class="site-header" [class.scrolled]="scrolled()">
      <div class="container header-inner">
        <a class="brand" href="#inicio" (click)="close()">
          <img
            class="brand-logo"
            src="ambrosia-logo.jpg"
            alt="Ambrosia Club Coffee"
            width="52"
            height="52"
          />
          <span class="brand-text">
            <strong>Ambrosia</strong>
            <small>Sabor que te enamora</small>
          </span>
        </a>

        <nav class="nav" [class.open]="menuOpen()">
          <a href="#inicio" (click)="close()">Inicio</a>
          <a href="#menu" (click)="close()">Menú</a>
          <a href="#nosotros" (click)="close()">Nosotros</a>
          <a href="#opiniones" (click)="close()">Opiniones</a>
          <a href="#contacto" (click)="close()">Contacto</a>
        </nav>

        <div class="header-actions">
          <button class="cart-btn" type="button" (click)="openCart()" aria-label="Abrir carrito">
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <circle cx="9" cy="21" r="1" />
              <circle cx="20" cy="21" r="1" />
              <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
            </svg>
            @if (cart.count() > 0) {
              <span class="cart-count">{{ cart.count() }}</span>
            }
          </button>

          <button
            class="menu-toggle"
            type="button"
            (click)="menuOpen.set(!menuOpen())"
            [attr.aria-expanded]="menuOpen()"
            aria-label="Abrir menú"
          >
            <span></span><span></span><span></span>
          </button>
        </div>
      </div>
    </header>
  `,
})
export class HeaderComponent {
  readonly cart = inject(CartService);
  readonly ui = inject(UiService);
  readonly restaurant = RESTAURANT;
  readonly menuOpen = signal(false);
  readonly scrolled = signal(false);

  @HostListener('window:scroll')
  onScroll(): void {
    this.scrolled.set(window.scrollY > 24);
  }

  close(): void {
    this.menuOpen.set(false);
  }

  openCart(): void {
    this.ui.openCart();
    this.menuOpen.set(false);
  }
}
