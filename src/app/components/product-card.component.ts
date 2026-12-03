import { Component, Input, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CartService } from '../core/cart.service';
import { fallbackImage } from '../core/image.util';
import { Product } from '../core/models';
import { ToastService } from '../core/toast.service';
import { CopPipe } from '../shared/cop.pipe';

@Component({
  selector: 'app-product-card',
  imports: [FormsModule, CopPipe],
  template: `
    <article class="product-card">
      <div class="product-media">
        <img
          [src]="product.image"
          [alt]="product.name"
          loading="lazy"
          (error)="onImgError($event)"
        />
        <div class="product-badges">
          @if (product.offer && product.promoTag) {
            <span class="badge badge-offer">{{ product.promoTag }}</span>
          } @else if (product.promoTag) {
            <span class="badge">{{ product.promoTag }}</span>
          }
          @if (product.featured) {
            <span class="badge badge-star">★ Top</span>
          }
        </div>
        <span class="product-emoji">{{ product.emoji }}</span>
      </div>

      <div class="product-body">
        <div class="product-head">
          <h3>{{ product.name }}</h3>
          <span class="rating">★ {{ product.rating }}</span>
        </div>
        <p class="product-desc">{{ product.description }}</p>

        <div class="product-foot">
          <div class="price">
            <span class="price-now">{{ product.price | cop }}</span>
            @if (product.oldPrice) {
              <span class="price-old">{{ product.oldPrice | cop }}</span>
            }
          </div>
          <button
            class="btn btn-add"
            type="button"
            (click)="openCustomize()"
            [attr.aria-label]="'Agregar ' + product.name + ' al carrito'"
          >
            <span class="plus">+</span> Agregar
          </button>
        </div>
      </div>
    </article>

    @if (customizing()) {
      <div class="modal-overlay" (click)="closeCustomize()"></div>
      <div class="product-modal" role="dialog" aria-modal="true" aria-label="Personalizar producto">
        <header class="modal-head">
          <div>
            <span class="eyebrow">Personalizar</span>
            <h2>{{ product.name }}</h2>
          </div>
          <button class="icon-btn" type="button" (click)="closeCustomize()" aria-label="Cerrar">
            ×
          </button>
        </header>

        <div class="product-modal-body">
          <div class="product-modal-summary">
            <img [src]="product.image" [alt]="product.name" (error)="onImgError($event)" />
            <div>
              <strong>{{ product.name }}</strong>
              <span>{{ product.price | cop }}</span>
            </div>
          </div>

          <label class="field">
            <span>Observaciones para este producto</span>
            <textarea
              name="itemNotes"
              [(ngModel)]="notesDraft"
              rows="3"
              maxlength="300"
              placeholder="Sin cebolla, salsa aparte, término bien cocido..."
            ></textarea>
          </label>

          <p class="form-hint">
            Si pides dos iguales con especificaciones distintas, agrégalos por separado.
          </p>

          <button class="btn btn-primary btn-block" type="button" (click)="confirmAdd()">
            Agregar al carrito
          </button>
        </div>
      </div>
    }
  `,
})
export class ProductCardComponent {
  @Input({ required: true }) product!: Product;

  private readonly cart = inject(CartService);
  private readonly toast = inject(ToastService);

  readonly customizing = signal(false);
  notesDraft = '';

  onImgError(event: Event): void {
    (event.target as HTMLImageElement).src = fallbackImage(this.product.emoji);
  }

  openCustomize(): void {
    this.notesDraft = '';
    this.customizing.set(true);
  }

  closeCustomize(): void {
    this.customizing.set(false);
  }

  confirmAdd(): void {
    this.cart.add(this.product, this.notesDraft);
    this.toast.show(`${this.product.name} se agregó al carrito`, 'success');
    this.closeCustomize();
  }
}
