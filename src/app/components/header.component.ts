import { Component, HostListener, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { CartService } from '../core/cart.service';
import { RESTAURANT } from '../core/restaurant';
import { UiService } from '../core/ui.service';

@Component({
  selector: 'app-header',
  imports: [RouterLink],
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

        <nav class="nav" [class.open]="menuOpen()" aria-label="Navegación principal">
          <a href="#inicio" (click)="close()">Inicio</a>
          <a href="#menu" (click)="close()">Menú</a>
          <a href="#nosotros" (click)="close()">Nosotros</a>
          <a href="#opiniones" (click)="close()">Opiniones</a>
          <a href="#contacto" (click)="close()">Contacto</a>
        </nav>

        <div class="header-actions">
          <a
            class="account-btn"
            [class.admin-login-btn]="auth.canAccessPanel()"
            [routerLink]="accountLink()"
            [attr.aria-label]="accountAria()"
            (click)="close()"
          >
            @if (auth.canAccessPanel()) {
              <svg
                viewBox="0 0 24 24"
                width="20"
                height="20"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true"
              >
                <rect x="4" y="10" width="16" height="11" rx="2" />
                <path d="M8 10V7a4 4 0 0 1 8 0v3" />
              </svg>
            } @else {
              <svg
                viewBox="0 0 24 24"
                width="20"
                height="20"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true"
              >
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                <circle cx="12" cy="7" r="4" />
              </svg>
            }
            <span class="account-label">{{ accountLabel() }}</span>
          </a>

          <button class="cart-btn" type="button" (click)="openCart()" aria-label="Abrir carrito">
            <svg
              viewBox="0 0 24 24"
              width="20"
              height="20"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            >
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
  readonly auth = inject(AuthService);
  readonly restaurant = RESTAURANT;
  readonly menuOpen = signal(false);
  readonly scrolled = signal(false);

  accountLink(): string {
    if (this.auth.canAccessPanel()) {
      return '/admin';
    }

    return this.auth.isAuthenticated() ? '/cuenta' : '/cuenta/login';
  }

  accountLabel(): string {
    if (this.auth.canAccessPanel()) {
      return 'Panel';
    }

    const user = this.auth.user();

    if (!user || !this.auth.isAuthenticated()) {
      return 'Ingresar a la cuenta';
    }

    return user.name?.trim().split(/\s+/)[0] || 'Mi cuenta';
  }

  accountAria(): string {
    if (this.auth.canAccessPanel()) {
      return 'Abrir panel de administración';
    }

    return this.auth.isAuthenticated()
      ? 'Abrir mi cuenta'
      : 'Ingresar a la cuenta';
  }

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
