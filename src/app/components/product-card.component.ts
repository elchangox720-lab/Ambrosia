import { Component, Input, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CartService } from '../core/cart.service';
import { fallbackImage } from '../core/image.util';
import {
  ItemCustomization,
  Product,
  ProductCustomizationGroup,
  ProductCustomizationOption,
} from '../core/models';
import { ALLERGENS, DIETARY, attributeLabel } from '../core/product-attributes';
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
          [loading]="priority ? 'eager' : 'lazy'"
          [attr.fetchpriority]="priority ? 'high' : 'auto'"
          decoding="async"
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
          @if (groups().length) {
            <span class="badge">Personalizable</span>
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

        @if (allergenLabels().length || dietaryLabels().length) {
          <div class="product-tags">
            @for (label of dietaryLabels(); track label) {
              <span class="product-tag product-tag--diet">{{ label }}</span>
            }
            @for (label of allergenLabels(); track label) {
              <span class="product-tag product-tag--allergen">Contiene {{ label }}</span>
            }
          </div>
        }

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

          @for (group of groups(); track group.id) {
            <fieldset class="customize-group">
              <legend>
                <span>
                  {{ group.name }}
                  @if (group.required) {
                    <b>*</b>
                  }
                </span>
                <small>{{ groupHint(group) }}</small>
              </legend>
              <div class="customize-options">
                @for (option of group.options; track option.id) {
                  <button
                    class="customize-option"
                    type="button"
                    [class.is-selected]="isSelected(group.id, option.id)"
                    [attr.aria-pressed]="isSelected(group.id, option.id)"
                    (click)="toggleOption(group, option)"
                  >
                    <span class="customize-option-label">{{ option.name }}</span>
                    @if (option.price > 0) {
                      <span class="customize-option-price">+ {{ option.price | cop }}</span>
                    }
                  </button>
                }
              </div>
            </fieldset>
          }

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

          @if (selectionError()) {
            <p class="form-error">{{ selectionError() }}</p>
          }

          <div class="customize-total">
            <span>Total del producto</span>
            <strong>{{ draftUnitPrice() | cop }}</strong>
          </div>

          <p class="form-hint">
            Si pides dos iguales con especificaciones distintas, agrégalos por separado.
          </p>

          <button class="btn btn-primary btn-block" type="button" (click)="confirmAdd()">
            Agregar al carrito · {{ draftUnitPrice() | cop }}
          </button>
        </div>
      </div>
    }
  `,
})
export class ProductCardComponent {
  @Input({ required: true }) product!: Product;
  @Input() priority = false;

  private readonly cart = inject(CartService);
  private readonly toast = inject(ToastService);

  readonly customizing = signal(false);
  readonly selectionError = signal('');
  readonly selections = signal<Record<string, string[]>>({});
  readonly groups = computed(() =>
    (this.product.customizationGroups ?? [])
      .map((group) => ({
        ...group,
        maxSelections: Math.max(0, Number(group.maxSelections) || 0),
        options: (group.options ?? []).filter(
          (option) =>
            option.available !== false &&
            option.extraActive !== false &&
            option.extraSoldOut !== true,
        ),
      }))
      .filter((group) => group.options.length > 0),
  );
  readonly allergenLabels = computed(() =>
    (this.product.allergens ?? []).map((id) => attributeLabel(ALLERGENS, id)),
  );
  readonly dietaryLabels = computed(() =>
    (this.product.dietary ?? []).map((id) => attributeLabel(DIETARY, id)),
  );
  readonly selectedCustomizations = computed<ItemCustomization[]>(() => {
    const selections = this.selections();
    const result: ItemCustomization[] = [];

    for (const group of this.groups()) {
      const selectedIds = selections[group.id] ?? [];

      for (const option of group.options) {
        if (!selectedIds.includes(option.id)) continue;

        result.push({
          groupId: group.id,
          groupName: group.name,
          optionId: option.id,
          name: option.name,
          price: Math.max(0, Math.round(Number(option.price) || 0)),
        });
      }
    }

    return result;
  });
  readonly draftUnitPrice = computed(
    () =>
      Math.max(0, Math.round(Number(this.product.price) || 0)) +
      this.selectedCustomizations().reduce((sum, item) => sum + item.price, 0),
  );

  notesDraft = '';

  onImgError(event: Event): void {
    (event.target as HTMLImageElement).src = fallbackImage(this.product.emoji);
  }

  openCustomize(): void {
    const selections: Record<string, string[]> = {};

    for (const group of this.groups()) {
      selections[group.id] = group.type === 'single' && group.required ? [group.options[0].id] : [];
    }

    this.selections.set(selections);
    this.notesDraft = '';
    this.selectionError.set('');
    this.customizing.set(true);
  }

  closeCustomize(): void {
    this.customizing.set(false);
  }

  isSelected(groupId: string, optionId: string): boolean {
    return (this.selections()[groupId] ?? []).includes(optionId);
  }

  toggleOption(group: ProductCustomizationGroup, option: ProductCustomizationOption): void {
    if (group.type === 'single') {
      this.selections.set({ ...this.selections(), [group.id]: [option.id] });
      this.selectionError.set('');
      return;
    }

    const current = this.selections()[group.id] ?? [];
    const isSelected = current.includes(option.id);
    let next = isSelected ? current.filter((id) => id !== option.id) : [...current, option.id];

    if (!isSelected && group.maxSelections > 0 && next.length > group.maxSelections) {
      this.selectionError.set(
        `Puedes elegir hasta ${group.maxSelections} opción(es) en ${group.name}.`,
      );
      return;
    }

    next = next.slice(0, 30);
    this.selections.set({ ...this.selections(), [group.id]: next });
    this.selectionError.set('');
  }

  groupHint(group: ProductCustomizationGroup): string {
    if (group.type === 'single') {
      return group.required ? 'Elige 1 opción' : 'Opcional';
    }

    if (group.maxSelections > 0) {
      return `${group.required ? 'Obligatorio' : 'Opcional'} · hasta ${group.maxSelections}`;
    }

    return group.required ? 'Elige al menos 1 opción' : 'Opcional';
  }

  confirmAdd(): void {
    for (const group of this.groups()) {
      const selectedCount = (this.selections()[group.id] ?? []).length;

      if (group.required && selectedCount === 0) {
        this.selectionError.set(`Selecciona una opción en ${group.name}.`);
        return;
      }

      if (group.maxSelections > 0 && selectedCount > group.maxSelections) {
        this.selectionError.set(
          `Puedes elegir hasta ${group.maxSelections} opción(es) en ${group.name}.`,
        );
        return;
      }
    }

    this.cart.add(this.product, this.notesDraft, this.selectedCustomizations());
    this.toast.show(`${this.product.name} se agregó al carrito`, 'success');
    this.closeCustomize();
  }
}
