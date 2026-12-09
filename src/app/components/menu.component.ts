import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CATEGORIES } from '../core/catalog';
import { Category, Product } from '../core/models';
import { ProductService } from '../core/product.service';
import { ProductCardComponent } from './product-card.component';

@Component({
  selector: 'app-menu',
  imports: [ProductCardComponent],
  template: `
    <section class="section menu" id="menu">
      <div class="container">
        @if (loading()) {
          <div class="menu-skeleton" aria-busy="true" aria-label="Cargando menú">
            <div class="skeleton-heading">
              <span class="skeleton skeleton-eyebrow"></span>
              <span class="skeleton skeleton-title"></span>
              <span class="skeleton skeleton-sub"></span>
            </div>
            <div class="product-grid">
              @for (item of [1, 2, 3, 4]; track item) {
                <article class="product-card product-card--skeleton" aria-hidden="true">
                  <div class="skeleton skeleton-media"></div>
                  <div class="skeleton-body">
                    <span class="skeleton skeleton-line skeleton-line--wide"></span>
                    <span class="skeleton skeleton-line"></span>
                    <span class="skeleton skeleton-line skeleton-line--short"></span>
                    <div class="skeleton-foot">
                      <span class="skeleton skeleton-price"></span>
                      <span class="skeleton skeleton-button"></span>
                    </div>
                  </div>
                </article>
              }
            </div>
          </div>
        } @else if (error()) {
          <div class="empty-state">
            <span>⚠️</span>
            <h3>No pudimos cargar el menú</h3>
            <p>{{ error() }}</p>
            <button class="btn btn-primary" type="button" (click)="load()">
              Reintentar
            </button>
          </div>
        } @else if (hasProducts()) {
          <div class="section-head center">
            <span class="eyebrow">Nuestro menú</span>
            <h2 class="section-title">Elige tu antojo favorito</h2>
            <p class="section-sub">
              Hamburguesas, perros, salchipapas, alitas y mucho más. Todo preparado al momento.
            </p>
          </div>

          @if (featured().length) {
            <div class="featured-block">
              <div class="featured-head">
                <h3>⭐ Los más pedidos</h3>
                <span class="featured-note">Favoritos de la casa</span>
              </div>
              <div class="product-grid featured-grid">
                  @for (product of featured(); track product.id; let index = $index) {
                    <app-product-card [product]="product" [priority]="index < 2" />
                  }
              </div>
            </div>
          }

          <div class="menu-toolbar">
            <label class="search-box">
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
                <circle cx="11" cy="11" r="7" />
                <path d="m21 21-4.3-4.3" />
              </svg>
              <input
                type="search"
                placeholder="Busca tu producto..."
                [value]="search()"
                (input)="updateSearch($any($event.target).value)"
              />
            </label>

            <div class="chips">
              @for (cat of categories; track cat.id) {
                <button
                  type="button"
                  class="chip"
                  [class.active]="activeCategory() === cat.id"
                  (click)="setCategory(cat.id)"
                >
                  <span>{{ cat.emoji }}</span> {{ cat.label }}
                </button>
              }
            </div>
          </div>

          <div class="menu-meta">
            <span>{{ filtered().length }} producto(s)</span>
            @if (search() || activeCategory() !== 'todos') {
              <button type="button" class="link-btn" (click)="clearFilters()">Limpiar filtros</button>
            }
          </div>

          <div class="product-grid">
            @for (product of filtered(); track product.id; let index = $index) {
              <app-product-card [product]="product" [priority]="index < 2" />
            } @empty {
              <div class="empty-state">
                <span>🔎</span>
                <h3>No encontramos productos</h3>
                <p>Prueba con otra búsqueda o categoría.</p>
                <button class="btn btn-primary" type="button" (click)="clearFilters()">
                  Ver todo el menú
                </button>
              </div>
            }
          </div>
        } @else {
          <div class="empty-state">
            <span>☕</span>
            <h3>Nuevo menú en preparación</h3>
            <p>Muy pronto encontrarás aquí nuestros productos.</p>
          </div>
        }
      </div>
    </section>
  `,
})
export class MenuComponent implements OnInit {
  private readonly productService = inject(ProductService);

  readonly categories = CATEGORIES;
  readonly products = signal<Product[]>([]);
  readonly loading = signal(true);
  readonly error = signal('');
  readonly hasProducts = computed(() => this.products().length > 0);
  readonly featured = computed(() =>
    this.products().filter((product) => product.featured),
  );
  readonly search = signal('');
  readonly activeCategory = signal<Category | 'todos'>('todos');

  readonly filtered = computed(() => {
    const query = this.search().trim().toLowerCase();
    const category = this.activeCategory();

    return this.products().filter((product) => {
      const matchCategory = category === 'todos' || product.category === category;
      const matchSearch =
        !query ||
        product.name.toLowerCase().includes(query) ||
        product.description.toLowerCase().includes(query);
      return matchCategory && matchSearch;
    });
  });

  ngOnInit(): void {
    const cached = this.productService.cachedProducts();

    if (cached.length > 0) {
      this.products.set(cached);
      this.loading.set(false);
    }

    this.load({ silent: cached.length > 0 });
  }

  load({ silent = false }: { silent?: boolean } = {}): void {
    if (!silent) {
      this.loading.set(true);
    }

    this.error.set('');

    this.productService.list().subscribe({
      next: (products) => {
        this.products.set(products);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);

        if (this.products().length === 0) {
          this.error.set(
            'No se pudo conectar con el menú. Revisa tu conexión e intenta de nuevo.',
          );
        }
      },
    });
  }

  setCategory(category: Category | 'todos'): void {
    this.activeCategory.set(category);
  }

  updateSearch(value: string): void {
    this.search.set(value);
  }

  clearFilters(): void {
    this.search.set('');
    this.activeCategory.set('todos');
  }
}
