import { Component, Input, inject } from '@angular/core';
import { CartService } from '../core/cart.service';
import { fallbackImage } from '../core/image.util';
import { Product } from '../core/models';
import { ToastService } from '../core/toast.service';
import { CopPipe } from '../shared/cop.pipe';

@Component({
  selector: 'app-product-card',
  imports: [CopPipe],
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
            (click)="add()"
            [attr.aria-label]="'Agregar ' + product.name + ' al carrito'"
          >
            <span class="plus">+</span> Agregar
          </button>
        </div>
      </div>
    </article>
  `,
})
export class ProductCardComponent {
  @Input({ required: true }) product!: Product;

  private readonly cart = inject(CartService);
  private readonly toast = inject(ToastService);

  onImgError(event: Event): void {
    (event.target as HTMLImageElement).src = fallbackImage(this.product.emoji);
  }

  add(): void {
    this.cart.add(this.product);
    this.toast.show(`${this.product.name} se agregó al carrito`, 'success');
  }
}
