import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, finalize, map, of, shareReplay, tap } from 'rxjs';
import { environment } from '../../environments/environment';
import { Category, Product, ProductCustomizationGroup } from './models';

export interface ProductPayload {
  name: string;
  category: Category;
  description: string;
  price: number;
  oldPrice?: number | null;
  image?: string;
  emoji?: string;
  featured?: boolean;
  offer?: boolean;
  promoTag?: string;
  rating?: number;
  allergens?: string[];
  dietary?: string[];
  customizationGroups?: ProductCustomizationGroup[];
}

interface ApiProduct extends Omit<Product, 'id'> {
  _id: string;
  id?: string;
}

interface ProductListResponse {
  count: number;
  items: ApiProduct[];
}

interface ProductResponse {
  product: ApiProduct;
  message: string;
}

interface MenuCache {
  savedAt: number;
  products: Product[];
}

const MENU_CACHE_KEY = 'ambrosia-menu-cache-v1';
const MEMORY_TTL_MS = 60 * 1000;
const STORAGE_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const MAX_STORAGE_CHARS = 2_500_000;

function readMenuCache(): MenuCache | null {
  try {
    const raw = localStorage.getItem(MENU_CACHE_KEY);
    if (!raw) return null;

    const parsed = JSON.parse(raw) as Partial<MenuCache>;
    if (!parsed.savedAt || !Array.isArray(parsed.products)) return null;
    if (Date.now() - Number(parsed.savedAt) > STORAGE_TTL_MS) {
      localStorage.removeItem(MENU_CACHE_KEY);
      return null;
    }

    return { savedAt: Number(parsed.savedAt), products: parsed.products };
  } catch {
    return null;
  }
}

function toProduct(item: ApiProduct): Product {
  const { _id, ...rest } = item;

  return { ...rest, id: item.id ?? _id };
}

@Injectable({ providedIn: 'root' })
export class ProductService {
  private readonly http = inject(HttpClient);
  private cache = readMenuCache();
  private pending: Observable<Product[]> | null = null;
  private revision = 0;

  cachedProducts(): Product[] {
    return this.cache?.products ?? [];
  }

  list({ force = false }: { force?: boolean } = {}): Observable<Product[]> {
    const cache = this.cache;

    if (!force && cache && Date.now() - cache.savedAt < MEMORY_TTL_MS) {
      return of(cache.products);
    }

    if (!force && this.pending) {
      return this.pending;
    }

    const revision = this.revision;
    const url = force
      ? `${environment.apiUrl}/products?refresh=${Date.now()}`
      : `${environment.apiUrl}/products`;

    let request$: Observable<Product[]>;
    request$ = this.http.get<ProductListResponse>(url).pipe(
      map((response) => response.items.map(toProduct)),
      tap((products) => {
        if (this.revision === revision) {
          this.writeCache(products);
        }
      }),
      finalize(() => {
        if (this.pending === request$) {
          this.pending = null;
        }
      }),
      shareReplay({ bufferSize: 1, refCount: false }),
    );

    this.pending = request$;
    return request$;
  }

  create(payload: ProductPayload) {
    return this.http
      .post<ProductResponse>(`${environment.apiUrl}/products`, payload)
      .pipe(tap(() => this.invalidate()));
  }

  update(id: string, payload: ProductPayload) {
    return this.http
      .put<ProductResponse>(`${environment.apiUrl}/products/${id}`, payload)
      .pipe(tap(() => this.invalidate()));
  }

  delete(id: string) {
    return this.http
      .delete<{ message: string }>(`${environment.apiUrl}/products/${id}`)
      .pipe(tap(() => this.invalidate()));
  }

  invalidate(): void {
    this.revision += 1;
    this.cache = null;
    this.pending = null;

    try {
      localStorage.removeItem(MENU_CACHE_KEY);
    } catch {
      // Sin almacenamiento disponible: seguimos con la memoria.
    }
  }

  private writeCache(products: Product[]): void {
    this.cache = { savedAt: Date.now(), products };

    try {
      const raw = JSON.stringify(this.cache);

      if (raw.length <= MAX_STORAGE_CHARS) {
        localStorage.setItem(MENU_CACHE_KEY, raw);
      } else {
        localStorage.removeItem(MENU_CACHE_KEY);
      }
    } catch {
      try {
        localStorage.removeItem(MENU_CACHE_KEY);
      } catch {
        // Sin almacenamiento disponible.
      }
    }
  }
}
