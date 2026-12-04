import { Component, inject } from '@angular/core';
import { CartService } from '../core/cart.service';
import { fallbackImage } from '../core/image.util';
import { RESTAURANT } from '../core/restaurant';
import { UiService } from '../core/ui.service';
import { CopPipe } from '../shared/cop.pipe';

@Component({
  selector: 'app-cart-drawer',
  imports: [CopPipe],
  template: `
    @if (ui.cartOpen()) {
      <div class="drawer-overlay" (click)="ui.closeCart()"></div>
      <aside class="cart-drawer" role="dialog" aria-label="Carrito de compras">
        <header class="drawer-head">
          <div>
            <span class="eyebrow">Tu pedido</span>
            <h2>Carrito</h2>
          </div>
          <button
            class="icon-btn"
            type="button"
            (click)="ui.closeCart()"
            aria-label="Cerrar carrito"
          >
            ✕
          </button>
        </header>

        @if (cart.items().length === 0) {
          <div class="drawer-empty">
            <span class="empty-emoji">🛒</span>
            <p>Tu carrito está vacío.</p>
            <button class="btn btn-primary" type="button" (click)="ui.closeCart()">Ver menú</button>
          </div>
        } @else {
          <ul class="cart-list">
            @for (item of cart.items(); track item.id) {
              <li class="cart-item">
                <img
                  [src]="item.product.image"
                  [alt]="item.product.name"
                  (error)="onImgError($event, item.product.emoji)"
                />
                <div class="cart-item-info">
                  <strong>{{ item.product.name }}</strong>
                  <span class="cart-item-price">{{ item.unitPrice | cop }} c/u</span>
                  @if (item.customizations.length) {
                    <ul class="cart-item-customizations">
                      @for (customization of item.customizations; track $index) {
                        <li>
                          {{ customization.groupName }}: {{ customization.name }}
                          @if (customization.price > 0) {
                            <b>+ {{ customization.price | cop }}</b>
                          }
                        </li>
                      }
                    </ul>
                  }
                  @if (item.notes) {
                    <span class="cart-item-notes">{{ item.notes }}</span>
                  }
                  <div class="qty">
                    <button type="button" (click)="cart.decrease(item.id)" aria-label="Disminuir">
                      −
                    </button>
                    <span>{{ item.qty }}</span>
                    <button type="button" (click)="cart.increase(item.id)" aria-label="Aumentar">
                      +
                    </button>
                  </div>
                </div>
                <div class="cart-item-end">
                  <strong>{{ item.unitPrice * item.qty | cop }}</strong>
                  <button
                    class="remove-btn"
                    type="button"
                    (click)="cart.remove(item.id)"
                    aria-label="Eliminar producto"
                  >
                    ✕
                  </button>
                </div>
              </li>
            }
          </ul>

          <footer class="drawer-foot">
            <div class="row">
              <span>Subtotal</span><strong>{{ cart.subtotal() | cop }}</strong>
            </div>
            <div class="row">
              <span>Domicilio</span><strong>{{ deliveryFee | cop }}</strong>
            </div>
            <div class="row total">
              <span>Total</span><strong>{{ cart.subtotal() + deliveryFee | cop }}</strong>
            </div>
            <p class="drawer-note">
              Si recoges en el establecimiento, el domicilio se descuenta al finalizar.
            </p>
            <button class="btn btn-primary btn-block" type="button" (click)="ui.openCheckout()">
              Continuar pedido
            </button>
            <button class="btn btn-ghost btn-block" type="button" (click)="cart.clear()">
              Vaciar carrito
            </button>
          </footer>
        }
      </aside>
    }
  `,
})
export class CartDrawerComponent {
  readonly cart = inject(CartService);
  readonly ui = inject(UiService);
  readonly deliveryFee = RESTAURANT.deliveryFee;

  onImgError(event: Event, emoji: string): void {
    (event.target as HTMLImageElement).src = fallbackImage(emoji);
  }
}
